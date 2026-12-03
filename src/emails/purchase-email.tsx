import { Button, Link, Section, Text } from "@react-email/components";
import { BrandLayout, emailButtonStyle, emailColors, emailFonts } from "./brand-layout";

export interface PurchaseEmailProps {
  productName: string;
  downloadUrl: string;
  legalName: string;
  postalAddress?: string;
}

// Correo de compra: es transaccional (no lleva enlace de baja).
export function PurchaseEmail({ productName, downloadUrl, legalName, postalAddress }: PurchaseEmailProps) {
  return (
    <BrandLayout
      preview={`Tu compra: ${productName}. Descárgala cuando quieras.`}
      legalName={legalName}
      postalAddress={postalAddress}
      footer={
        <Text style={{ fontSize: 12, color: emailColors.muted, margin: "12px 0 0" }}>
          Recibes este correo porque compraste en tatakoa.co.
        </Text>
      }
    >
      <Section style={{ backgroundColor: emailColors.cream, borderRadius: 20, padding: "28px 24px", textAlign: "center" }}>
        <Text style={{ fontSize: 13, fontWeight: 700, color: emailColors.terracotta, margin: "0 0 8px" }}>
          Compra confirmada
        </Text>
        <Text style={{ fontFamily: emailFonts.serif, fontSize: 28, lineHeight: "36px", margin: "0 0 8px" }}>
          ¡Gracias por tu compra!
        </Text>
        <Text style={{ fontSize: 15, color: emailColors.muted, margin: "0 0 22px" }}>{productName}</Text>
        <Button href={downloadUrl} style={emailButtonStyle}>
          Descargar mi guía →
        </Button>
        <Text style={{ fontSize: 12, color: emailColors.muted, margin: "16px 0 0" }}>
          ¿El botón no abre? Copia este enlace:{" "}
          <Link href={downloadUrl} style={{ color: emailColors.muted, wordBreak: "break-all" }}>{downloadUrl}</Link>
        </Text>
      </Section>

      <Section style={{ padding: "24px 4px 0" }}>
        <Text style={{ fontSize: 15, lineHeight: "24px", margin: "0 0 14px" }}>
          Guarda este correo: el botón sirve para descargar tu guía cuando quieras. También la
          encuentras en “Mis compras” si entras a tatakoa.co con este mismo correo.
        </Text>
        <Text style={{ fontSize: 15, lineHeight: "24px", margin: "0 0 14px" }}>
          Los planes son de terceros y a veces cambian: antes de ir, confirma fecha y hora en el
          enlace oficial de cada plan.
        </Text>
        <Text style={{ fontSize: 15, lineHeight: "24px", margin: 0 }}>
          ¿Algún problema con tu guía? Responde este correo y te ayudamos.
        </Text>
        <Text style={{ fontFamily: emailFonts.serif, fontStyle: "italic", fontSize: 26, color: emailColors.terracotta, margin: "24px 0 0" }}>
          Kevin y Cathe
        </Text>
      </Section>
    </BrandLayout>
  );
}

export default PurchaseEmail;
