import { Button, Link, Section, Text } from "@react-email/components";
import { BrandLayout, emailButtonStyle, emailColors } from "./brand-layout";

export interface FreeTemplateEmailProps {
  productName: string;
  cityName: string;
  downloadUrl: string;
  unsubscribeUrl: string;
  legalName: string;
  postalAddress: string;
}

export function FreeTemplateEmail({
  productName,
  cityName,
  downloadUrl,
  unsubscribeUrl,
  legalName,
  postalAddress,
}: FreeTemplateEmailProps) {
  return (
    <BrandLayout
      preview={`Tu plantilla gratis de ${cityName} está lista`}
      legalName={legalName}
      postalAddress={postalAddress}
      footer={
        <Text style={{ fontSize: 12, color: emailColors.muted }}>
          Recibes este correo porque pediste una plantilla en tatakoa.co.{" "}
          <Link href={unsubscribeUrl} style={{ color: emailColors.muted, textDecoration: "underline" }}>
            Darme de baja
          </Link>
        </Text>
      }
    >
      <Text style={{ fontSize: 22, fontWeight: 600, margin: "16px 0 8px" }}>
        Tu plantilla de {cityName} está lista
      </Text>
      <Text style={{ fontSize: 15, lineHeight: "24px" }}>
        Aquí tienes <strong>{productName}</strong>. Abre el enlace y toca “Descargar”.
        El enlace es personal y vence en unos días.
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button href={downloadUrl} style={emailButtonStyle}>
          Ir a mi descarga
        </Button>
      </Section>
      <Text style={{ fontSize: 13, color: emailColors.muted }}>
        Si el botón no funciona, copia este enlace: <Link href={downloadUrl}>{downloadUrl}</Link>
      </Text>
      <Text style={{ fontSize: 13, color: emailColors.muted }}>
        ¿No pediste esta plantilla? Ignora este correo.
      </Text>
    </BrandLayout>
  );
}

export default FreeTemplateEmail;
