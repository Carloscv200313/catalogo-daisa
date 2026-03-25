import { formatAmount } from "@/lib/pricing";

export type WhatsAppLineItem = {
  quantity: number;
  productName: string;
  variantName: string;
  sizeCode: string;
  imageUrl?: string;
};

export type WhatsAppMessageInput = {
  template: string;
  businessName: string;
  items: WhatsAppLineItem[];
  totalQty: number;
  totalAmount: number;
};

function buildItemsBlock(items: WhatsAppLineItem[]): string {
  return items
    .map((item) => {
      const variantText = item.variantName ? ` (${item.variantName})` : "";
      const baseLine = `- ${item.quantity}x ${item.productName}${variantText} Talla ${item.sizeCode}`;
      const imageLine = item.imageUrl ? `\n  Foto: ${item.imageUrl}` : "";
      return `${baseLine}${imageLine}`;
    })
    .join("\n");
}

export function buildMessage(input: WhatsAppMessageInput): string {
  const replacements: Record<string, string> = {
    "{{business_name}}": input.businessName,
    "{{items}}": buildItemsBlock(input.items),
    "{{total_qty}}": String(input.totalQty),
    "{{total_amount}}": formatAmount(input.totalAmount),
  };

  return Object.entries(replacements).reduce(
    (message, [token, value]) => message.split(token).join(value),
    input.template,
  );
}

export function buildWhatsAppUrl(
  whatsappNumberE164: string,
  text: string,
): string {
  const phone = whatsappNumberE164.replace(/\D/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
