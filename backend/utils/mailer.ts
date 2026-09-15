import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const sendEmail = async (to: string, subject: string, html: string) => {
  // Read logo file for attachment
  const logoPath = path.join(__dirname, '../../public/logo.jpg');
  let logoAttachment: any = undefined;
  
  if (fs.existsSync(logoPath)) {
    logoAttachment = {
      filename: 'logo.jpg',
      path: logoPath,
      cid: 'jwb-core-logo'
    };
  }

  // If Gmail SMTP credentials are configured, use Nodemailer (highly recommended to prevent spam)
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    console.log(`✉️ Attempting to send email via Gmail SMTP to ${to}...`);
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    try {
      await transporter.sendMail({
        from: `"JWB Core" <${process.env.SMTP_USER}>`,
        to,
        subject,
        html,
        attachments: logoAttachment ? [logoAttachment] : undefined,
      });
      console.log(`✅ Email sent successfully via Gmail SMTP to ${to}`);
      return;
    } catch (error) {
      console.error(`❌ Failed to send email via Gmail SMTP to ${to}:`, error);
      throw error;
    }
  }

  // Fallback to Resend if no Gmail credentials
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.error('❌ No SMTP credentials and no RESEND_API_KEY set. Cannot send email.');
    throw new Error('Email service not configured. Please set SMTP_USER/SMTP_PASS or RESEND_API_KEY in server/.env');
  }
  console.log(`✉️ SMTP credentials not found, falling back to Resend API for ${to}...`);
  const resend = new Resend(resendKey);

  try {
    const { data, error } = await resend.emails.send({
      from: 'JWB Core <onboarding@resend.dev>',
      to: [to],
      subject,
      html,
    });

    if (error) {
      console.error(`❌ Resend API Error when sending email to ${to}:`, error);
      throw error;
    }

    console.log(`✅ Email sent successfully via Resend to ${to} (ID: ${data?.id})`);
  } catch (error) {
    console.error(`❌ Failed to send email via Resend to ${to}:`, error);
    throw error;
  }
};

/**
 * Generates a clean, professional HTML email wrapper
 */
export const getEmailTemplate = (title: string, message: string, buttonText: string, buttonUrl: string) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background-color: #f9fafb;
            color: #1f2937;
            margin: 0;
            padding: 0;
            -webkit-font-smoothing: antialiased;
          }
          .container {
            max-width: 500px;
            margin: 40px auto;
            background: #ffffff;
            border: 1px solid #e5e7eb;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
          }
          .header {
            padding: 32px 32px 20px 32px;
            text-align: center;
            border-bottom: 1px solid #f3f4f6;
          }
          .logo {
            width: 120px;
            height: auto;
            margin: 0 auto;
          }
          .content {
            padding: 32px;
          }
          h1 {
            font-size: 22px;
            font-weight: 600;
            color: #111827;
            margin-top: 0;
            margin-bottom: 16px;
            letter-spacing: -0.025em;
          }
          p {
            font-size: 15px;
            line-height: 1.6;
            color: #4b5563;
            margin-top: 0;
            margin-bottom: 24px;
          }
          .cta-container {
            text-align: center;
            margin: 32px 0;
          }
          .button {
            display: inline-block;
            background-color: #111827;
            color: #ffffff !important;
            text-decoration: none;
            padding: 12px 28px;
            font-size: 14px;
            font-weight: 550;
            border-radius: 6px;
            transition: background-color 0.2s ease;
          }
          .button:hover {
            background-color: #1f2937;
          }
          .footer {
            padding: 24px 32px 32px 32px;
            background-color: #f9fafb;
            border-top: 1px solid #f3f4f6;
            text-align: center;
          }
          .footer-text {
            font-size: 12px;
            color: #9ca3af;
            line-height: 1.5;
            margin: 0;
          }
          .footer-link {
            color: #6b7280;
            text-decoration: underline;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <img src="cid:jwb-core-logo" alt="JWB CORE Logo" class="logo" width="120" />
          </div>
          <div class="content">
            <h1>${title}</h1>
            <p>${message}</p>
            <div class="cta-container">
              <a href="${buttonUrl}" class="button" target="_blank">${buttonText}</a>
            </div>
            <p style="font-size: 13px; color: #6b7280; margin-bottom: 0;">
              If the button doesn't work, copy and paste the following URL into your browser:
              <br />
              <a href="${buttonUrl}" style="color: #2563eb; word-break: break-all;">${buttonUrl}</a>
            </p>
          </div>
          <div class="footer">
            <p class="footer-text">
              This email was sent by JWB Core. If you didn't request this email, you can safely ignore it.
            </p>
            <p class="footer-text" style="margin-top: 12px;">
              Founded in Ghana by Benjamin Acheampong, Warren Esornu, and Joshua Amenuveve.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
};
