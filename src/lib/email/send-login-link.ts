// Envío del enlace de acceso ("Entrar con tu correo") con Resend + React Email.
// Mismas variables que send-free-template.ts. Es un correo transaccional: no
// lleva enlace de baja y no depende de COMPANY_POSTAL_ADDRESS.
import { createElement } from "react";
import { Resend } from "resend";
import { render } from "@react-email/components";
import { LoginLinkEmail } from "@/emails/login-link-email";
import { COMPANY_LEGAL_NAME, COMPANY_POSTAL_ADDRESS } from "@/lib/site";

export async function sendLoginLinkEmail(params: { to: string; loginUrl: string }): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const replyTo = process.env.EMAIL_REPLY_TO?.trim();
  if (!apiKey || !from) {
    console.error("[email] Faltan RESEND_API_KEY o EMAIL_FROM: no se envía el enlace de acceso");
    return false;
  }

  const element = createElement(LoginLinkEmail, {
    loginUrl: params.loginUrl,
    legalName: COMPANY_LEGAL_NAME,
    postalAddress: COMPANY_POSTAL_ADDRESS || undefined,
  });

  try {
    const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to: params.to,
      ...(replyTo ? { replyTo } : {}),
      subject: "Tu enlace para entrar a TATAKOA",
      html,
      text,
    });
    if (error) {
      console.error("[email] Resend rechazó el enlace de acceso:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] Error al enviar el enlace de acceso:", err);
    return false;
  }
}
