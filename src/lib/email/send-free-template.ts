// Envío del correo con el enlace de descarga (Resend + React Email).
// Variables: RESEND_API_KEY, EMAIL_FROM (p. ej. "TATAKOA <hola@tatakoa.co>") y,
// opcional, EMAIL_REPLY_TO (a dónde llegan las respuestas; sin ella no se incluye).
import { createElement } from "react";
import { Resend } from "resend";
import { render } from "@react-email/components";
import { FreeTemplateEmail } from "@/emails/free-template-email";
import { COMPANY_LEGAL_NAME, COMPANY_POSTAL_ADDRESS, SITE_URL } from "@/lib/site";

export async function sendFreeTemplateEmail(params: {
  to: string;
  token: string;
  unsubscribeToken: string;
  productName: string;
  cityName: string;
  citySlug: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const replyTo = process.env.EMAIL_REPLY_TO?.trim();
  if (!apiKey || !from) {
    console.error("[email] Faltan RESEND_API_KEY o EMAIL_FROM: no se envía");
    return false;
  }
  if (!COMPANY_POSTAL_ADDRESS) {
    console.error("[email] COMPANY_POSTAL_ADDRESS vacía en src/lib/site.ts: no se envía");
    return false;
  }

  const downloadUrl = `${SITE_URL}/descargar/${params.token}`;
  const unsubscribeUrl = `${SITE_URL}/baja/${params.unsubscribeToken}`;

  const element = createElement(FreeTemplateEmail, {
    productName: params.productName,
    cityName: params.cityName,
    citySlug: params.citySlug,
    downloadUrl,
    unsubscribeUrl,
    legalName: COMPANY_LEGAL_NAME,
    postalAddress: COMPANY_POSTAL_ADDRESS,
  });

  try {
    const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to: params.to,
      ...(replyTo ? { replyTo } : {}),
      subject: `Tu guía de ${params.cityName} ya está aquí`,
      html,
      text,
      headers: { "List-Unsubscribe": `<${unsubscribeUrl}>` },
    });
    if (error) {
      console.error("[email] Resend rechazó el envío:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] Error al enviar:", err);
    return false;
  }
}
