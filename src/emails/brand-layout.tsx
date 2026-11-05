import type { ReactNode } from "react";
import { Body, Container, Head, Hr, Html, Preview, Text } from "@react-email/components";

// Marco de marca de todos los correos de TATAKOA.
export const emailColors = { charcoal: "#2b2b2b", terracotta: "#c2603d", muted: "#6b6b6b" };

export const emailButtonStyle = {
  backgroundColor: emailColors.terracotta,
  color: "#ffffff",
  borderRadius: 999,
  padding: "12px 24px",
  fontSize: 15,
  fontWeight: 600,
};

export function BrandLayout({
  preview,
  legalName,
  postalAddress,
  children,
  footer,
}: {
  preview: string;
  legalName: string;
  postalAddress?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Html lang="es">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#f7f3ee", fontFamily: "Helvetica, Arial, sans-serif", color: emailColors.charcoal }}>
        <Container style={{ backgroundColor: "#ffffff", borderRadius: 16, padding: 32, margin: "24px auto", maxWidth: 520 }}>
          <Text style={{ fontSize: 13, letterSpacing: 2, fontWeight: 700, color: emailColors.terracotta, margin: 0 }}>
            TATAKOA
          </Text>
          {children}
          <Hr style={{ borderColor: "#eee", margin: "24px 0" }} />
          <Text style={{ fontSize: 12, color: emailColors.muted, margin: 0 }}>
            {postalAddress ? `${legalName} · ${postalAddress}` : legalName}
          </Text>
          {footer}
        </Container>
      </Body>
    </Html>
  );
}
