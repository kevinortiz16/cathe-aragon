// Correo con el enlace de descarga de una compra (Resend + React Email).
import { createElement } from "react";
import { Resend } from "resend";
import { render } from "@react-email/components";
import { PurchaseEmail } from "@/emails/purchase-email";
import { COMPANY_LEGAL_NAME, COMPANY_POSTAL_ADDRESS, SITE_URL } from "@/lib/site";

export async function sendPurchaseEmail(params: {
  to: string;
  sessionId: string;
  productName: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const replyTo = process.env.EMAIL_REPLY_TO?.trim();
  if (!apiKey || !from) {
    console.error("[email] Faltan RESEND_API_KEY o EMAIL_FROM: no se envía el correo de compra");
    return false;
  }

  // /gracias con el id de la sesión de Stripe: muestra la descarga sin pedir cuenta.
  const downloadUrl = `${SITE_URL}/gracias?session_id=${encodeURIComponent(params.sessionId)}`;
  const element = createElement(PurchaseEmail, {
    productName: params.productName,
    downloadUrl,
    legalName: COMPANY_LEGAL_NAME,
    postalAddress: COMPANY_POSTAL_ADDRESS || undefined,
  });

  try {
    const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to: params.to,
      ...(replyTo ? { replyTo } : {}),
      subject: `Tu compra: ${params.productName}`,
      html,
      text,
    });
    if (error) {
      console.error("[email] Resend rechazó el correo de compra:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] Error al enviar el correo de compra:", err);
    return false;
  }
}
