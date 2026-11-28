import nodemailer, { Transporter } from "nodemailer";
import { env } from "../config/env";

let transporter: Transporter | null = null;

async function getTransporter() {
  if (transporter) return transporter;

  if (env.SMTP_HOST) {
    // Real provider (production)
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  } else {
    // Ethereal fake inbox (development)
    const account = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass },
    });
  }
  return transporter;
}

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  devLink?: string;
}

export async function sendEmail({
  to,
  subject,
  html,
  devLink,
}: SendEmailInput) {
  // Always print the link in non-production so you can test without an inbox.
  if (env.NODE_ENV !== "production" && devLink) {
    console.log(`\n[DEV] Link for ${to}:\n${devLink}\n`);
  }

  const t = await getTransporter();
  const info = await t.sendMail({ from: env.EMAIL_FROM, to, subject, html });

  const preview = nodemailer.getTestMessageUrl(info);
  if (preview) console.log(`[DEV] Email preview: ${preview}`);
}
