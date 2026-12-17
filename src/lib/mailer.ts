import nodemailer, { type Transporter } from "nodemailer";

// Server-only email sender over generic SMTP, so it works with ANY provider
// (Brevo, SendGrid, Mailtrap, Gmail, Yahoo, …) just by changing env vars.
// Created lazily so a missing credential fails a single send, not the whole app.
// Never import into a client component.
let transporter: Transporter | null = null;

export function isMailConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

function getTransporter(): Transporter {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 587);

  if (!host || !user || !pass) {
    throw new Error(
      "Missing SMTP config. Set SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS in .env.local."
    );
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465 (SSL), false for 587 (STARTTLS)
    auth: { user, pass },
  });
  return transporter;
}

export async function sendMail(opts: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}): Promise<void> {
  const t = getTransporter();
  // The visible sender. For Brevo/SendGrid this MUST be a verified sender.
  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER;
  await t.sendMail({
    from: `Marketplace <${fromAddress}>`,
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
    replyTo: opts.replyTo,
  });
}
