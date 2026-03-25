import { NextResponse } from "next/server";
import { z } from "zod";

import { buildCatalogLookup, getCoverImage, getIdKey } from "@/lib/catalog";
import { getPublicCatalogData } from "@/lib/catalog-data";
import { calculatePricing } from "@/lib/pricing";
import { createServiceSupabaseClient } from "@/lib/supabase/server";
import { buildMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

export const runtime = "nodejs";

const catalogIdSchema = z.union([z.string().trim().min(1), z.number().int()]);

const orderRequestSchema = z.object({
  items: z
    .array(
      z.object({
        product_id: catalogIdSchema,
        variant_id: catalogIdSchema,
        size_code: z.string().trim().min(1).max(40),
        quantity: z.coerce.number().int().positive().max(500),
      }),
    )
    .min(1),
  customer: z
    .object({
      name: z.string().trim().max(120).optional(),
      phone: z.string().trim().max(40).optional(),
    })
    .optional()
    .default({}),
});

type ParsedOrderRequest = z.infer<typeof orderRequestSchema>;

type ResolvedOrderItem = {
  productId: string | number;
  productName: string;
  variantId: string | number;
  variantName: string;
  sizeCode: string;
  quantity: number;
  imageUrl: string;
};

function pickSizeCodeMatch(
  availableSizes: Array<{ code: string; label: string }>,
  requestedCode: string,
) {
  const normalizedCode = requestedCode.trim().toLowerCase();

  return (
    availableSizes.find(
      (size) =>
        size.code.trim().toLowerCase() === normalizedCode ||
        size.label.trim().toLowerCase() === normalizedCode,
    ) ?? null
  );
}

function compactRecord(record: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined),
  );
}

async function insertOrder(
  orderPayloads: Array<Record<string, unknown>>,
): Promise<string | number> {
  const supabase = createServiceSupabaseClient();
  let lastError: string | null = null;

  for (const payload of orderPayloads) {
    const { data, error } = await supabase
      .from("orders")
      .insert(payload)
      .select("id")
      .single();

    if (!error && data && (typeof data.id === "string" || typeof data.id === "number")) {
      return data.id;
    }

    lastError = error?.message ?? "No fue posible insertar la orden.";
  }

  throw new Error(lastError || "No fue posible insertar la orden.");
}

async function insertOrderItems(
  itemPayloadGroups: Array<Array<Record<string, unknown>>>,
) {
  const supabase = createServiceSupabaseClient();
  let lastError: string | null = null;

  for (const payload of itemPayloadGroups) {
    const { error } = await supabase.from("order_items").insert(payload);

    if (!error) {
      return;
    }

    lastError = error.message;
  }

  throw new Error(lastError || "No fue posible insertar los ítems del pedido.");
}

function buildOrderPayloads(
  input: ParsedOrderRequest["customer"],
  totalQty: number,
  unitPriceApplied: number,
  totalAmountEstimate: number,
  whatsappText: string,
  whatsappUrl: string,
) {
  return [
    compactRecord({
      customer_name: input?.name || undefined,
      customer_phone: input?.phone || undefined,
      total_qty: totalQty,
      unit_price_applied: unitPriceApplied,
      total_amount_estimate: totalAmountEstimate,
      whatsapp_text: whatsappText,
      whatsapp_url: whatsappUrl,
      source: "catalog_public",
      status: "pending",
    }),
    compactRecord({
      name: input?.name || undefined,
      phone: input?.phone || undefined,
      total_qty: totalQty,
      unit_price_applied: unitPriceApplied,
      total_amount_estimate: totalAmountEstimate,
      whatsapp_text: whatsappText,
    }),
    compactRecord({
      customer_name: input?.name || undefined,
      customer_phone: input?.phone || undefined,
      total_qty: totalQty,
      total_amount_estimate: totalAmountEstimate,
    }),
    compactRecord({
      name: input?.name || undefined,
      phone: input?.phone || undefined,
      total_qty: totalQty,
      total_amount_estimate: totalAmountEstimate,
    }),
    compactRecord({
      total_qty: totalQty,
      total_amount_estimate: totalAmountEstimate,
    }),
  ];
}

function buildOrderItemPayloadGroups(
  orderId: string | number,
  items: ResolvedOrderItem[],
  unitPriceApplied: number,
) {
  return [
    items.map((item) =>
      compactRecord({
        order_id: orderId,
        product_id: item.productId,
        variant_id: item.variantId,
        size_code: item.sizeCode,
        quantity: item.quantity,
        unit_price_applied: unitPriceApplied,
        line_total_estimate: item.quantity * unitPriceApplied,
        product_name: item.productName,
        variant_name: item.variantName,
      }),
    ),
    items.map((item) =>
      compactRecord({
        order_id: orderId,
        product_id: item.productId,
        variant_id: item.variantId,
        size: item.sizeCode,
        quantity: item.quantity,
        unit_price_applied: unitPriceApplied,
      }),
    ),
    items.map((item) =>
      compactRecord({
        order_id: orderId,
        product_id: item.productId,
        variant_id: item.variantId,
        size_code: item.sizeCode,
        quantity: item.quantity,
      }),
    ),
  ];
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = orderRequestSchema.parse(json);

    const catalogResult = await getPublicCatalogData();

    if (!catalogResult.data || catalogResult.error) {
      return NextResponse.json(
        {
          error:
            catalogResult.error ||
            "No fue posible cargar la configuración del catálogo.",
        },
        { status: 500 },
      );
    }

    if (!catalogResult.data.settings.whatsappNumberE164) {
      return NextResponse.json(
        {
          error:
            "El número de WhatsApp no está configurado en settings.whatsapp_number_e164.",
        },
        { status: 500 },
      );
    }

    const { productMap, variantMap } = buildCatalogLookup(
      catalogResult.data.products,
    );
    const resolvedItems: ResolvedOrderItem[] = [];

    for (const item of parsed.items) {
      const product = productMap.get(getIdKey(item.product_id));
      const variantLookup = variantMap.get(getIdKey(item.variant_id));

      if (!product) {
        return NextResponse.json(
          { error: `Producto inválido: ${item.product_id}` },
          { status: 400 },
        );
      }

      if (
        !variantLookup ||
        getIdKey(variantLookup.product.id) !== getIdKey(product.id)
      ) {
        return NextResponse.json(
          { error: `Variante inválida para el producto ${product.name}.` },
          { status: 400 },
        );
      }

      const matchedSize = pickSizeCodeMatch(
        variantLookup.variant.sizes,
        item.size_code,
      );

      if (!matchedSize) {
        return NextResponse.json(
          {
            error: `La talla ${item.size_code} no está disponible para ${product.name}.`,
          },
          { status: 400 },
        );
      }

      resolvedItems.push({
        productId: product.id,
        productName: product.name,
        variantId: variantLookup.variant.id,
        variantName: variantLookup.variant.name,
        sizeCode: matchedSize.code,
        quantity: item.quantity,
        imageUrl:
          getCoverImage(product, variantLookup.variant)?.url ||
          getCoverImage(product)?.url ||
          "",
      });
    }

    const totalQty = resolvedItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );
    const pricing = calculatePricing(totalQty, catalogResult.data.priceTiers);

    if (!pricing.appliedTier) {
      return NextResponse.json(
        {
          error:
            "No hay un price_tier válido para la cantidad total del carrito.",
        },
        { status: 400 },
      );
    }

    const whatsappText = buildMessage({
      template: catalogResult.data.settings.whatsappMessageTemplate,
      businessName: catalogResult.data.settings.businessName,
      items: resolvedItems.map((item) => ({
        quantity: item.quantity,
        productName: item.productName,
        variantName: item.variantName,
        sizeCode: item.sizeCode,
        imageUrl: item.imageUrl,
      })),
      totalQty,
      totalAmount: pricing.totalAmountEstimate,
    });
    const whatsappUrl = buildWhatsAppUrl(
      catalogResult.data.settings.whatsappNumberE164,
      whatsappText,
    );

    const orderId = await insertOrder(
      buildOrderPayloads(
        parsed.customer,
        totalQty,
        pricing.unitPriceApplied,
        pricing.totalAmountEstimate,
        whatsappText,
        whatsappUrl,
      ),
    );

    await insertOrderItems(
      buildOrderItemPayloadGroups(
        orderId,
        resolvedItems,
        pricing.unitPriceApplied,
      ),
    );

    return NextResponse.json({
      whatsapp_url: whatsappUrl,
    });
  } catch (error) {
    console.error("POST /api/order failed", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: error.issues[0]?.message || "Payload inválido.",
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo procesar el pedido.",
      },
      { status: 500 },
    );
  }
}
