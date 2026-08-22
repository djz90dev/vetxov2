import { Injectable, Logger } from '@nestjs/common'
import * as nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name)
  private transporter: Transporter | null = null

  constructor() {
    if (process.env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT ?? '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER ?? '',
          pass: process.env.SMTP_PASS ?? '',
        },
      })
      this.logger.log('Mail transporter initialized')
    } else {
      this.logger.warn('SMTP_HOST not set — mail will be logged instead of sent')
    }
  }

  private get from(): string {
    return process.env.SMTP_FROM ?? 'noreply@vetxo.com'
  }

  private get frontendUrl(): string {
    return process.env.FRONTEND_URL ?? 'http://localhost:3000'
  }

  async sendResetPassword(email: string, token: string): Promise<void> {
    const resetLink = `${this.frontendUrl}/reset-password?token=${token}`
    const subject = 'Restablece tu contraseña en Vetxo'
    const body = `
      <h2>Restablece tu contraseña</h2>
      <p>Has solicitado restablecer tu contraseña. Haz clic en el siguiente enlace:</p>
      <p><a href="${resetLink}">${resetLink}</a></p>
      <p>Este enlace expira en 15 minutos.</p>
      <p>Si no solicitaste esto, ignora este correo.</p>
    `

    if (this.transporter) {
      try {
        await this.transporter.sendMail({
          from: this.from,
          to: email,
          subject,
          html: body,
        })
        this.logger.log(`Password reset email sent to ${email}`)
      } catch (err) {
        this.logger.error(`Failed to send email to ${email}`, err)
        throw new Error('Error al enviar el correo de recuperación')
      }
    } else {
      this.logger.log(`[DEV] Password reset email to ${email}: ${resetLink}`)
    }
  }
}
