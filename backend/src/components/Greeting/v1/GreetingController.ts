import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import greetingHelper from './GreetingHelper'
import { greetingModel } from '../model'
import { donorModel } from '../../Donor/model'
import sendEmailService from '../../../services/sendEmailService'
import { hasRegisteredSession, isWhatsAppConnected, sendWhatsAppMessage } from '../../../utils/whatsappService'

class GreetingController {
  async getTodaysGreetings(req: CustomRequest, res: CustomResponse) {
    try {
      const data = await greetingHelper.getTodaysGreetings()
      return createResponse(res, STATUS_CODES.OK, "Today's birthdays and anniversaries fetched successfully.", data)
    } catch (error: any) {
      logger.error(__filename, 'getTodaysGreetings', '', 'Error fetching today greetings', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, "Failed to fetch today's greetings.")
    }
  }

  async sendGreetingManual(req: CustomRequest, res: CustomResponse) {
    try {
      const { donor_id, type, channel = 'WHATSAPP', custom_message } = req.body

      if (!donor_id || !type) {
        return createResponse(res, STATUS_CODES.BAD_REQUEST, 'donor_id and type (BIRTHDAY | ANNIVERSARY) are required.')
      }

      // Fetch donor details for personalisation
      const donor: any = await donorModel.findOne({
        condition: { donor_id: Number(donor_id), is_active: true },
        attributes: ['donor_id', 'name', 'mobile', 'email'],
        other: { raw: true }
      })

      if (!donor) {
        return createResponse(res, STATUS_CODES.NOT_FOUND, 'Donor not found.')
      }

      const todayStr = new Date().toISOString().split('T')[0]
      const message = custom_message || greetingHelper.generatePersonalizedMessage(donor.name, type as 'BIRTHDAY' | 'ANNIVERSARY')

      let deliveryStatus = 'SENT'
      let whatsapp_link: string | null = null
      let whatsapp_sent = false
      let email_sent = false

      // ── WhatsApp: send via connected WhatsApp Web session if available, plus deep link ──
      if (channel === 'WHATSAPP' || channel === 'SMS') {
        const phone = donor.mobile.replace(/\D/g, '')
        whatsapp_link = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`

        if (channel === 'WHATSAPP') {
          const userId = String(req.user?.userId || req.custom?.user_id || '')
          if (userId && (isWhatsAppConnected(userId) || hasRegisteredSession(userId))) {
            const waResult = await sendWhatsAppMessage(userId, donor.mobile, message, {
              source: 'GREETING',
              recipientName: donor.name
            })
            whatsapp_sent = !!waResult.success
            deliveryStatus = whatsapp_sent ? 'SENT' : 'PENDING'
          }
        }
      }

      // ── Email: actually send via nodemailer ───────────────────────────────
      if (channel === 'EMAIL') {
        if (!donor.email) {
          return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Donor does not have an email address on file.')
        }

        const subject =
          type === 'BIRTHDAY'
            ? `🎂 Happy Birthday, ${donor.name}! — ENGO NGO`
            : `💍 Happy Anniversary, ${donor.name}! — ENGO NGO`

        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #f8fafc; border-radius: 12px;">
            <div style="background: linear-gradient(135deg, #6366f1, #ec4899); padding: 24px; border-radius: 10px; text-align: center; margin-bottom: 24px;">
              <h1 style="color: #fff; margin: 0; font-size: 28px;">
                ${type === 'BIRTHDAY' ? '🎂 Happy Birthday!' : '💍 Happy Anniversary!'}
              </h1>
            </div>
            <p style="font-size: 16px; color: #334155; line-height: 1.6;">${message.replace(/\n/g, '<br/>')}</p>
            <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 13px; color: #94a3b8;">
              ENGO NGO Management Platform
            </div>
          </div>`

        try {
          await sendEmailService.sendEmail({
            to: donor.email,
            from: process.env.SMTP_USER || 'noreply@engo.org',
            subject,
            html,
            text: message
          })
          email_sent = true
          deliveryStatus = 'SENT'
          logger.info(__filename, 'sendGreetingManual', '', `Email greeting sent to ${donor.email}`)
        } catch (emailError) {
          logger.error(__filename, 'sendGreetingManual', '', `Email delivery failed for ${donor.email}`, emailError)
          deliveryStatus = 'FAILED'
        }
      }

      // ── Log to DB ──────────────────────────────────────────────────────────
      const log = await greetingModel.addOne({
        donor_id: Number(donor_id),
        type: type as 'BIRTHDAY' | 'ANNIVERSARY',
        channel,
        message,
        status: deliveryStatus,
        sent_date: todayStr
      })

      return createResponse(res, STATUS_CODES.OK, 'Greeting processed successfully.', {
        log,
        whatsapp_link,
        whatsapp_sent,
        email_sent,
        channel,
        donor: { name: donor.name, mobile: donor.mobile, email: donor.email }
      })
    } catch (error: any) {
      logger.error(__filename, 'sendGreetingManual', '', 'Error sending greeting', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to send greeting.')
    }
  }

  async getGreetingLogs(req: CustomRequest, res: CustomResponse) {
    try {
      const type = req.query.type as string
      const logs = await greetingModel.getLogs(type, 100)
      return createResponse(res, STATUS_CODES.OK, 'Greeting logs fetched successfully.', logs)
    } catch (error: any) {
      logger.error(__filename, 'getGreetingLogs', '', 'Error fetching logs', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch greeting logs.')
    }
  }

  async triggerAutoGreetings(req: CustomRequest, res: CustomResponse) {
    try {
      const logs = await greetingHelper.processDailyGreetings()
      return createResponse(res, STATUS_CODES.OK, `Automatic daily greetings processed for ${logs.length} donors.`, { count: logs.length })
    } catch (error: any) {
      logger.error(__filename, 'triggerAutoGreetings', '', 'Error processing auto greetings', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to process automatic greetings.')
    }
  }
}

export default new GreetingController()
