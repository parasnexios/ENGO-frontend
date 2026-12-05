import { logger } from '../utils/logger'
import nodemailer from 'nodemailer'

class SendEmailService {
  public sendEmail = async function (emailObj: any) {
    try {
      const transporter = nodemailer.createTransport({
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD
        },
        host: process.env.SMTP_HOST,
        secure: false, // Set this to true to use SSL
        port: process.env.SMTP_PORT as any | 587 // Set the port to 465 for SSL
      } as any)
      const messages: { to: any; cc: any; from: any; subject: any; html?: any; attachments?: any; text?: any } = {
        to: emailObj.to,
        cc: emailObj.cc,
        // from: emailObj.from,
        from: `Nivaran <${emailObj.from}>`,
        subject: emailObj.subject,
        html: emailObj.html ?? undefined,
        text: emailObj.text ?? undefined
      }

      if (emailObj.attachments?.length > 0) {
        messages.attachments = emailObj.attachments.map((att: { name: any; path: any }) => ({
          filename: att.name,
          path: att.path
        }))
      }

      return await transporter.sendMail(messages)
    } catch (error) {
      logger.error(__filename, 'sendEmail function', 'Sending email failed', error as string)
      throw error
    }
  }
}

export default new SendEmailService()
