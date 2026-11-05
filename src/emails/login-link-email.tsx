import { Button, Link, Section, Text } from "@react-email/components";
import { BrandLayout, emailButtonStyle, emailColors } from "./brand-layout";

export interface LoginLinkEmailProps {
  loginUrl: string;
  legalName: string;
  postalAddress?: string;
}

export function LoginLinkEmail({ loginUrl, legalName, postalAddress }: LoginLinkEmailProps) {
  return (
    <BrandLayout
      preview="Tu enlace para entrar a TATAKOA"
      legalName={legalName}
      postalAddress={postalAddress}
      footer={
        <Text style={{ fontSize: 12, color: emailColors.muted }}>
          Recibes este correo porque alguien pidió entrar a tatakoa.co con esta dirección.
        </Text>
      }
    >
      <Text style={{ fontSize: 22, fontWeight: 600, margin: "16px 0 8px" }}>Entra a tu cuenta</Text>
      <Text style={{ fontSize: 15, lineHeight: "24px" }}>
        Toca el botón y luego “Entrar”. El enlace sirve una sola vez y vence pronto.
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button href={loginUrl} style={emailButtonStyle}>
          Entrar a TATAKOA
        </Button>
      </Section>
      <Text style={{ fontSize: 13, color: emailColors.muted }}>
        Si el botón no funciona, copia este enlace: <Link href={loginUrl}>{loginUrl}</Link>
      </Text>
      <Text style={{ fontSize: 13, color: emailColors.muted }}>
        ¿No fuiste tú? Ignora este correo: nadie puede entrar sin este enlace.
      </Text>
    </BrandLayout>
  );
}

export default LoginLinkEmail;
