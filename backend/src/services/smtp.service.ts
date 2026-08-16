import nodemailer from 'nodemailer';
import { SenderConfig } from '../types';
import { senderPoolService } from './senderPool.service';
import { logger } from '../utils/logger';

export interface SendEmailParams {
  senderConfig: SenderConfig;
  to: string;
  subject: string;
  body: string;
}

export interface SendEmailResult {
  messageId: string;
  previewUrl: string | null;
}

class SmtpService {
  public async sendEmail(params: SendEmailParams): Promise<SendEmailResult> {
    const { senderConfig, to, subject, body } = params;

    let transporter = senderPoolService.getTransporter(senderConfig.configKey);
    if (!transporter) {
      transporter = nodemailer.createTransport({
        host: senderConfig.host,
        port: senderConfig.port,
        secure: senderConfig.secure || false,
        auth: {
          user: senderConfig.user,
          pass: senderConfig.pass,
        },
      });
    }

    const mailOptions = {
      from: `"${senderConfig.name}" <${senderConfig.email}>`,
      to,
      subject,
      text: body,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <div style="border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 20px;">
            <h2 style="color: #4338ca; margin: 0; font-size: 20px;">ReachInbox Mail</h2>
          </div>
          <div style="font-size: 15px; color: #334155; white-space: pre-wrap;">
${body}
          </div>
          <div style="margin-top: 30px; padding-top: 15px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center;">
            Sent securely via ReachInbox Distributed Scheduler • Sender: ${senderConfig.email}
          </div>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    const previewUrl = nodemailer.getTestMessageUrl(info) || null;

    logger.info(
      {
        messageId: info.messageId,
        to,
        sender: senderConfig.email,
        previewUrl,
      },
      '📧 Email sent successfully via SMTP'
    );

    return {
      messageId: info.messageId,
      previewUrl: previewUrl ? String(previewUrl) : null,
    };
  }
}

export const smtpService = new SmtpService();
