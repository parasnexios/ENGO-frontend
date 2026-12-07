import STATUS_CODES from 'http-status-codes'
import { Op } from 'sequelize'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import WhatsAppMessageLogSchema from '../schema/WhatsAppMessageLogSchema'
import {
  startWhatsAppSession,
  disconnectWhatsAppSession,
  sendWhatsAppMessage,
  waitForPairing,
  requestWhatsAppPairingCode,
  getWhatsAppStatusInfo,
  isWhatsAppConnected,
  hasRegisteredSession,
  scheduleAutoReconnect
} from '../../../utils/whatsappService'

class WhatsAppController {
  private getUserId(req: CustomRequest): string {
    return String(req.user?.userId || req.custom?.user_id || '')
  }

  async getStatus(req: CustomRequest, res: CustomResponse) {
    try {
      const userId = this.getUserId(req)
      const info = getWhatsAppStatusInfo(userId)

      if (info.isRegistered && !info.isConnected) {
        scheduleAutoReconnect(userId)
      }

      return createResponse(res, STATUS_CODES.OK, 'WhatsApp status fetched successfully.', info)
    } catch (error: any) {
      logger.error(__filename, 'getStatus', '', 'Failed to fetch WhatsApp status', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch WhatsApp status.')
    }
  }

  async connect(req: CustomRequest, res: CustomResponse) {
    try {
      const userId = this.getUserId(req)
      const qrCodeUrl = await startWhatsAppSession(userId)
      const info = getWhatsAppStatusInfo(userId)

      return createResponse(res, STATUS_CODES.OK, 'WhatsApp session initialization started.', {
        ...info,
        qrCodeUrl: !info.isRegistered ? qrCodeUrl || info.qrCodeUrl || null : null
      })
    } catch (error: any) {
      logger.error(__filename, 'connect', '', 'Failed to start WhatsApp pairing', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to start WhatsApp pairing.')
    }
  }

  async waitPairing(req: CustomRequest, res: CustomResponse) {
    try {
      const userId = this.getUserId(req)
      const isConnected = await waitForPairing(userId, 25000)
      const info = getWhatsAppStatusInfo(userId)

      return createResponse(res, STATUS_CODES.OK, 'Pairing status checked.', {
        ...info,
        isConnected: isConnected || info.isConnected
      })
    } catch (error: any) {
      logger.error(__filename, 'waitPairing', '', 'Pairing wait error', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Pairing wait error.')
    }
  }

  async pairingCode(req: CustomRequest, res: CustomResponse) {
    try {
      const userId = this.getUserId(req)
      const { phoneNumber } = req.body

      if (!phoneNumber || typeof phoneNumber !== 'string' || !phoneNumber.trim()) {
        return createResponse(res, STATUS_CODES.BAD_REQUEST, 'phoneNumber parameter is required.')
      }

      const code = await requestWhatsAppPairingCode(userId, phoneNumber)
      if (!code) {
        return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to generate WhatsApp pairing code. Please try again.')
      }

      return createResponse(res, STATUS_CODES.OK, 'Pairing code generated.', {
        pairingCode: code,
        message: 'Enter this 8-digit code in WhatsApp > Linked Devices > Link with phone number.'
      })
    } catch (error: any) {
      logger.error(__filename, 'pairingCode', '', 'Failed to request pairing code', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to request pairing code.')
    }
  }

  async disconnect(req: CustomRequest, res: CustomResponse) {
    try {
      const userId = this.getUserId(req)
      await disconnectWhatsAppSession(userId)
      return createResponse(res, STATUS_CODES.OK, 'WhatsApp session disconnected successfully.')
    } catch (error: any) {
      logger.error(__filename, 'disconnect', '', 'Failed to disconnect WhatsApp session', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to disconnect WhatsApp session.')
    }
  }

  async sendMessage(req: CustomRequest, res: CustomResponse) {
    try {
      const userId = this.getUserId(req)
      const { number, message, recipientName } = req.body

      if (!number || !message) {
        return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Both "number" and "message" are required.')
      }

      const result = await sendWhatsAppMessage(userId, String(number), String(message), {
        source: 'DIRECT',
        recipientName: recipientName ? String(recipientName) : undefined
      })
      if (!result.success) {
        return createResponse(res, STATUS_CODES.BAD_REQUEST, result.error || 'Message could not be sent.', {
          mode: result.mode,
          recipient: number
        })
      }

      return createResponse(res, STATUS_CODES.OK, 'WhatsApp message sent successfully.', {
        recipient: number,
        result
      })
    } catch (error: any) {
      logger.error(__filename, 'sendMessage', '', 'Failed to send WhatsApp message', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to send WhatsApp message.')
    }
  }

  async sendBulk(req: CustomRequest, res: CustomResponse) {
    try {
      const userId = this.getUserId(req)
      const { numbers, message, items, delayMs = 1500 } = req.body

      let targets: Array<{ number: string; message: string }> = []
      if (Array.isArray(items) && items.length > 0) {
        targets = items.filter((item) => item?.number && item?.message)
      } else if (Array.isArray(numbers) && numbers.length > 0 && message) {
        targets = numbers.map((num: string) => ({ number: String(num), message: String(message) }))
      }

      if (targets.length === 0) {
        return createResponse(res, STATUS_CODES.BAD_REQUEST, 'Provide "numbers" + "message" or "items" array.')
      }

      if (!isWhatsAppConnected(userId) && !hasRegisteredSession(userId)) {
        return createResponse(res, STATUS_CODES.BAD_REQUEST, 'WhatsApp is not connected. Please scan the QR code first.')
      }

      const results = []
      let sentCount = 0
      for (const item of targets) {
        const resSingle = await sendWhatsAppMessage(userId, item.number, item.message, { source: 'BULK' })
        if (resSingle.success) sentCount++
        results.push({ number: item.number, status: resSingle })
        if (delayMs > 0) {
          await new Promise((r) => setTimeout(r, Math.min(Number(delayMs) || 1500, 10000)))
        }
      }

      return createResponse(res, STATUS_CODES.OK, `Bulk WhatsApp processing complete (${sentCount}/${targets.length} sent).`, {
        totalCount: targets.length,
        sentCount,
        results
      })
    } catch (error: any) {
      logger.error(__filename, 'sendBulk', '', 'Failed to process bulk WhatsApp send', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to process bulk WhatsApp send.')
    }
  }

  async getHistory(req: CustomRequest, res: CustomResponse) {
    try {
      const userId = Number(this.getUserId(req))
      const page = Math.max(1, Number(req.query.page) || 1)
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
      const offset = (page - 1) * limit

      const condition: any = {}
      if (userId && !isNaN(userId)) {
        condition.user_id = userId
      }

      if (req.query.status && ['SENT', 'FAILED'].includes(String(req.query.status).toUpperCase())) {
        condition.status = String(req.query.status).toUpperCase()
      }

      if (req.query.source) {
        condition.source = String(req.query.source).toUpperCase()
      }

      if (req.query.search) {
        const search = String(req.query.search).trim()
        condition[Op.or] = [
          { recipient_number: { [Op.iLike]: `%${search}%` } },
          { recipient_name: { [Op.iLike]: `%${search}%` } },
          { message: { [Op.iLike]: `%${search}%` } }
        ]
      }

      const result = await WhatsAppMessageLogSchema.findAndCountAll({
        where: condition,
        order: [['created_at', 'DESC']],
        limit,
        offset
      })

      return createResponse(res, STATUS_CODES.OK, 'WhatsApp message history fetched successfully.', {
        total: result.count,
        page,
        limit,
        totalPages: Math.ceil(result.count / limit),
        logs: result.rows
      })
    } catch (error: any) {
      logger.error(__filename, 'getHistory', '', 'Failed to fetch WhatsApp message history', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch WhatsApp message history.')
    }
  }
}

export default new WhatsAppController()
