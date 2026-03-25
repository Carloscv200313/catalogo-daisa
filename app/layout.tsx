import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Daiza | Catálogo público",
  description:
    "Catálogo público con carrito y pedido por WhatsApp para Daiza.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
