import * as nodemailer from 'nodemailer';

type MailOptions = { to: string; subject: string; html: string };

function getSmtpConfig() {
  const host = process.env.SMTP_HOST;
  const portStr = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || 'no-reply@propertyrent.local';
  const port = portStr ? Number(portStr) : undefined;
  return { host, port, user, pass, from };
}

async function getTransport() {
  const cfg = getSmtpConfig();
  if (cfg.host && cfg.port && cfg.user && cfg.pass) {
    return {
      transporter: nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.port === 465,
        auth: { user: cfg.user, pass: cfg.pass },
      }),
      from: cfg.from,
      previewUrl: undefined as string | undefined,
    };
  }
  const testAccount = await nodemailer.createTestAccount();
  const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: { user: testAccount.user, pass: testAccount.pass },
  });
  return {
    transporter,
    from: 'no-reply@propertyrent.test',
    previewUrl: 'ethereal',
  };
}

export async function sendMail({ to, subject, html }: MailOptions) {
  try {
    const { transporter, from, previewUrl } = await getTransport();
    const info = await transporter.sendMail({ from, to, subject, html });
    if (previewUrl) {
      const url = nodemailer.getTestMessageUrl(info);
      console.log(`[EmailPreview] ${subject} → ${to}: ${url}`);
    }
  } catch (err) {
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    const info = await transporter.sendMail({ from: 'no-reply@propertyrent.test', to, subject, html });
    const url = nodemailer.getTestMessageUrl(info);
    console.log(`[EmailPreview] Fallback ${subject} → ${to}: ${url}`);
  }
}

export async function sendVerificationEmail(to: string, token: string) {
  const verifyLink = `http://localhost:3000/auth/verify?token=${encodeURIComponent(token)}`;
  const html = `
    <h2>Verifikasi Akun</h2>
    <p>Gunakan token berikut untuk verifikasi (berlaku 1 jam):</p>
    <pre style="font-size:16px">${token}</pre>
    <p>Atau klik tautan ini:</p>
    <a href="${verifyLink}">${verifyLink}</a>
  `;
  await sendMail({ to, subject: 'Verifikasi Akun PropertyRent', html });
}

export async function sendPasswordResetEmail(to: string, token: string) {
  const html = `
    <h2>Reset Password</h2>
    <p>Gunakan token berikut untuk reset password (berlaku 1 jam):</p>
    <pre style="font-size:16px">${token}</pre>
    <p>Buka halaman Reset → Konfirmasi dan masukkan token serta password baru.</p>
  `;
  await sendMail({ to, subject: 'Reset Password PropertyRent', html });
}
