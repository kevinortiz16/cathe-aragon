import type { ReactNode } from "react";
import { Body, Column, Container, Head, Html, Img, Link, Preview, Row, Section, Text } from "@react-email/components";

// Marco de marca de todos los correos de TATAKOA.
// Las imágenes viven en el bucket público `images/email` de Supabase: los
// clientes de correo necesitan URLs absolutas y PNG/JPG (Gmail no muestra SVG).
export const EMAIL_ASSETS_URL = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/images/email`;

export const emailColors = {
  charcoal: "#1F1C1A",
  terracotta: "#C65A2E",
  sand: "#D2B48C",
  slate: "#4F6478",
  white: "#F4F0E8",
  cream: "#F3E4D4",
  muted: "#7A7068",
};

export const emailFonts = {
  sans: "Montserrat, 'Helvetica Neue', Helvetica, Arial, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
};

export const emailButtonStyle = {
  backgroundColor: emailColors.terracotta,
  color: "#ffffff",
  borderRadius: 999,
  padding: "16px 32px",
  fontSize: 16,
  fontWeight: 700,
  fontFamily: emailFonts.sans,
};

const ROMBOS = ["sand", "terracotta", "slate"] as const;

// Rombo de la marca (isotipo) en uno de sus tres colores.
export function Rombo({ color = "terracotta", size = 20 }: { color?: (typeof ROMBOS)[number]; size?: number }) {
  return (
    <Img
      src={`${EMAIL_ASSETS_URL}/rombo-${color}.png`}
      width={size}
      height={size}
      alt=""
      style={{ display: "inline-block" }}
    />
  );
}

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
      <Body style={{ backgroundColor: emailColors.white, fontFamily: emailFonts.sans, color: emailColors.charcoal, margin: 0 }}>
        <Container style={{ maxWidth: 560, margin: "0 auto", padding: "24px 12px" }}>
          <Section style={{ backgroundColor: emailColors.charcoal, borderRadius: "20px 20px 0 0", padding: "28px 24px", textAlign: "center" }}>
            <Img
              src={`${EMAIL_ASSETS_URL}/tatakoa-logo.png`}
              width={220}
              height={29}
              alt="TATAKOA"
              style={{ margin: "0 auto" }}
            />
          </Section>
          <Section style={{ backgroundColor: "#ffffff", borderRadius: "0 0 20px 20px", padding: "32px 28px" }}>
            {children}
          </Section>

          <Section style={{ padding: "28px 16px 8px", textAlign: "center" }}>
            <Row style={{ width: 96, margin: "0 auto" }}>
              {ROMBOS.map((c) => (
                <Column key={c} align="center" style={{ width: 32 }}>
                  <Rombo color={c} size={18} />
                </Column>
              ))}
            </Row>
            <Text style={{ fontSize: 12, color: emailColors.muted, margin: "16px 0 4px" }}>
              TATAKOA · Where Every Journey Begins ·{" "}
              <Link href="https://tatakoa.co" style={{ color: emailColors.muted }}>tatakoa.co</Link>
            </Text>
            <Text style={{ fontSize: 12, color: emailColors.muted, margin: 0 }}>
              {postalAddress ? `${legalName} · ${postalAddress}` : legalName}
            </Text>
            {footer}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
