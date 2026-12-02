import { Button, Column, Img, Link, Row, Section, Text } from "@react-email/components";
import { BrandLayout, EMAIL_ASSETS_URL, Rombo, emailButtonStyle, emailColors, emailFonts } from "./brand-layout";

export interface FreeTemplateEmailProps {
  productName: string;
  cityName: string;
  citySlug: string;
  downloadUrl: string;
  unsubscribeUrl: string;
  legalName: string;
  postalAddress: string;
}

const paragraph = { fontSize: 16, lineHeight: "26px", margin: "0 0 18px" };

const INCLUDES = [
  { color: "terracotta", text: "Los mejores planes del mes, ordenados por fecha." },
  { color: "sand", text: "Muchos son gratis: conciertos, mercados, cultura y temporada." },
  { color: "slate", text: "Un índice por categoría para encontrar rápido lo que buscas." },
  { color: "terracotta", text: "Hecha para leerla cómoda desde el celular." },
] as const;

export function FreeTemplateEmail({
  productName,
  cityName,
  citySlug,
  downloadUrl,
  unsubscribeUrl,
  legalName,
  postalAddress,
}: FreeTemplateEmailProps) {
  return (
    <BrandLayout
      preview={`Aquí está tu guía de ${cityName}. No todo es trabajo.`}
      legalName={legalName}
      postalAddress={postalAddress}
      footer={
        <Text style={{ fontSize: 12, color: emailColors.muted, margin: "12px 0 0" }}>
          Recibes este correo porque pediste la guía en tatakoa.co.{" "}
          <Link href={unsubscribeUrl} style={{ color: emailColors.muted, textDecoration: "underline" }}>
            Darme de baja
          </Link>
        </Text>
      }
    >
      {/* Portada: foto de la ciudad + etiqueta + título */}
      <Section style={{ backgroundColor: emailColors.cream, borderRadius: 20, padding: "24px 20px 28px", textAlign: "center" }}>
        <Text
          style={{
            display: "inline-block",
            backgroundColor: emailColors.terracotta,
            color: "#ffffff",
            borderRadius: 999,
            padding: "8px 18px",
            fontSize: 13,
            fontWeight: 700,
            margin: "0 0 20px",
          }}
        >
          Guía del mes · {cityName}
        </Text>
        <Img
          src={`${EMAIL_ASSETS_URL}/ciudad-${citySlug}.jpg`}
          width={440}
          alt={cityName}
          style={{ width: "100%", maxWidth: 440, height: "auto", borderRadius: 16, margin: "0 auto" }}
        />
        <Text style={{ fontFamily: emailFonts.serif, fontSize: 30, lineHeight: "38px", margin: "24px 0 8px" }}>
          Tu guía ya está lista.
        </Text>
        <Text style={{ fontSize: 15, color: emailColors.muted, margin: 0 }}>{productName}</Text>
      </Section>

      {/* Saludo, quiénes somos y gracias (texto de Kevin y Cathe) */}
      <Section style={{ padding: "32px 4px 0" }}>
        <Text style={paragraph}>¡Hola! Somos Kevin y Cathe.</Text>
        <Text style={paragraph}>
          Llegamos a este país como muchos, con ganas de trabajar y salir adelante. Y en el camino
          aprendimos algo: no todo es trabajo.
        </Text>
        <Text style={paragraph}>
          Este país nos ha acogido y nos brinda tantas oportunidades, pero muchas veces también nos
          envuelve en la rutina. Y detrás de esa rutina hay un mundo lleno de lugares hermosos y planes
          que nos hacen disfrutarlo aún más.
        </Text>
        <Text style={paragraph}>
          Por eso hacemos esto: para recordarnos, y recordarte, que vale la pena salir a buscarlo.
        </Text>
        <Text style={paragraph}>
          Gracias por estar aquí. Esta guía es para que salgas, conozcas y disfrutes.
        </Text>
      </Section>

      {/* 4. Qué vas a encontrar */}
      <Text style={{ fontSize: 14, fontWeight: 700, color: emailColors.terracotta, margin: "12px 4px 12px" }}>
        Lo que vas a encontrar en tu guía
      </Text>
      {INCLUDES.map((item) => (
        <Section
          key={item.text}
          style={{ border: `1px solid ${emailColors.cream}`, borderRadius: 14, padding: "14px 18px", marginBottom: 10 }}
        >
          <Row>
            <Column style={{ width: 34, verticalAlign: "middle" }}>
              <Rombo color={item.color} size={22} />
            </Column>
            <Column style={{ verticalAlign: "middle" }}>
              <Text style={{ fontFamily: emailFonts.serif, fontSize: 17, lineHeight: "24px", margin: 0 }}>{item.text}</Text>
            </Column>
          </Row>
        </Section>
      ))}

      {/* Descarga */}
      <Section style={{ backgroundColor: emailColors.cream, borderRadius: 20, padding: "28px 24px", margin: "24px 0", textAlign: "center" }}>
        <Text style={{ fontSize: 15, lineHeight: "24px", margin: "0 0 20px" }}>
          Tu enlace es personal. Descárgala pronto: vence en unos días.
        </Text>
        <Button href={downloadUrl} style={emailButtonStyle}>
          Descargar mi guía →
        </Button>
        <Text style={{ fontSize: 12, color: emailColors.muted, margin: "16px 0 0" }}>
          ¿El botón no abre? Copia este enlace:{" "}
          <Link href={downloadUrl} style={{ color: emailColors.muted, wordBreak: "break-all" }}>{downloadUrl}</Link>
        </Text>
      </Section>

      {/* 5. Frase y firma */}
      <Section style={{ backgroundColor: emailColors.charcoal, borderRadius: 20, padding: "28px 24px", textAlign: "center" }}>
        <Text style={{ fontFamily: emailFonts.serif, fontStyle: "italic", fontSize: 22, lineHeight: "32px", color: emailColors.white, margin: 0 }}>
          La ciudad se disfruta más cuando sabes{" "}
          <span style={{ color: emailColors.sand }}>a dónde ir.</span>
        </Text>
      </Section>

      <Section style={{ padding: "28px 4px 0" }}>
        <Text style={paragraph}>Nos vemos en los planes.</Text>
        <Text style={{ ...paragraph, margin: "0 0 4px" }}>Con cariño,</Text>
        <Text style={{ fontFamily: emailFonts.serif, fontStyle: "italic", fontSize: 34, lineHeight: "40px", color: emailColors.terracotta, margin: "0 0 8px" }}>
          Kevin y Cathe
        </Text>
        <Text style={{ fontSize: 13, color: emailColors.muted, margin: 0 }}>
          <strong style={{ color: emailColors.charcoal, letterSpacing: 2 }}>TATAKOA</strong> · Where Every Journey Begins
        </Text>
      </Section>

      <Section style={{ border: `1px solid ${emailColors.cream}`, borderRadius: 16, padding: "18px 20px", marginTop: 28 }}>
        <Text style={{ fontSize: 14, lineHeight: "22px", margin: 0 }}>
          P.D. Para que no se te escape la guía del próximo mes, mueve este correo a tu bandeja Principal
          o respóndenos con un “hola”. Leemos todo lo que nos escriben.
        </Text>
      </Section>
    </BrandLayout>
  );
}

export default FreeTemplateEmail;
