import STATUS_CODES from 'http-status-codes'
import { CustomRequest, CustomResponse } from '../../../environment'
import { createResponse } from '../../../utils/helper'
import { logger } from '../../../utils/logger'
import { eventModel, eventInvitationModel } from '../model'
import { donorModel } from '../../Donor/model'
import { hasRegisteredSession, isWhatsAppConnected, sendWhatsAppMessage } from '../../../utils/whatsappService'
import eventHelper from './EventHelper'

class EventController {
  async getEvents(req: CustomRequest, res: CustomResponse) {
    try {
      const page = Math.max(1, Number(req.query.page) || 1)
      const limit = Math.max(1, Number(req.query.limit) || 10)
      const offset = (page - 1) * limit
      const search = (req.query.search as string) || ''
      const status = (req.query.status as string) || ''

      const condition: any = { is_active: true }
      eventHelper.filters(condition, search, status)

      const result = await eventModel.findAndCountAll({
        condition,
        other: {
          limit,
          offset,
          order: [['event_date', 'ASC']]
        }
      })

      return createResponse(res, STATUS_CODES.OK, 'Events fetched successfully.', {
        total: result.count,
        page,
        limit,
        totalPages: Math.ceil(result.count / limit),
        events: result.rows
      })
    } catch (error: any) {
      logger.error(__filename, 'getEvents', '', 'Error fetching events', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch events.')
    }
  }

  async getEventById(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      const event = await eventModel.findOne({ condition: { event_id: id, is_active: true } })
      if (!event) {
        return createResponse(res, STATUS_CODES.NOT_FOUND, 'Event not found.')
      }

      const invitations = await eventInvitationModel.findByEventId(Number(id))

      return createResponse(res, STATUS_CODES.OK, 'Event fetched successfully.', {
        ...event,
        invitations
      })
    } catch (error: any) {
      logger.error(__filename, 'getEventById', '', 'Error fetching event details', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch event details.')
    }
  }

  async createEvent(req: CustomRequest, res: CustomResponse) {
    try {
      const { title, description, event_date, event_time, venue, status } = req.body

      const event = await eventModel.addOne({
        title: title.trim(),
        description: description ? description.trim() : null,
        event_date,
        event_time: event_time ? event_time.trim() : null,
        venue: venue.trim(),
        status: status || 'UPCOMING',
        is_active: true
      })

      return createResponse(res, STATUS_CODES.CREATED, 'Event created successfully.', event)
    } catch (error: any) {
      logger.error(__filename, 'createEvent', '', 'Error creating event', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to create event.')
    }
  }

  async updateEvent(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      const existing = await eventModel.findOne({ condition: { event_id: id } })
      if (!existing) {
        return createResponse(res, STATUS_CODES.NOT_FOUND, 'Event not found.')
      }

      const { title, description, event_date, event_time, venue, status, is_active } = req.body

      await eventModel.update(
        {
          ...(title && { title: title.trim() }),
          ...(description !== undefined && { description: description ? description.trim() : null }),
          ...(event_date && { event_date }),
          ...(event_time !== undefined && { event_time: event_time ? event_time.trim() : null }),
          ...(venue && { venue: venue.trim() }),
          ...(status && { status }),
          ...(is_active !== undefined && { is_active })
        },
        { event_id: id }
      )

      return createResponse(res, STATUS_CODES.OK, 'Event updated successfully.')
    } catch (error: any) {
      logger.error(__filename, 'updateEvent', '', 'Error updating event', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to update event.')
    }
  }

  async deleteEvent(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      await eventModel.delete({ event_id: id })
      return createResponse(res, STATUS_CODES.OK, 'Event deleted successfully.')
    } catch (error: any) {
      logger.error(__filename, 'deleteEvent', '', 'Error deleting event', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to delete event.')
    }
  }

  async sendInvitations(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      const { donor_ids, channel = 'WHATSAPP' } = req.body

      if (!donor_ids || !Array.isArray(donor_ids) || donor_ids.length === 0) {
        return createResponse(res, STATUS_CODES.BAD_REQUEST, 'donor_ids array is required.')
      }

      const event: any = await eventModel.findOne({ condition: { event_id: id } })
      if (!event) {
        return createResponse(res, STATUS_CODES.NOT_FOUND, 'Event not found.')
      }

      // Fetch donor details to generate personalised WhatsApp links
      const donors = await donorModel.findAndCountAll({
        condition: { donor_id: donor_ids, is_active: true },
        count: false
      })

      const invitationRecords = donor_ids.map((donor_id: number) => ({
        event_id: Number(id),
        donor_id: Number(donor_id),
        channel,
        status: 'SENT' as const,
        sent_at: new Date()
      }))

      await eventInvitationModel.addMany(invitationRecords)

      // Build WhatsApp invitation links for each donor & send directly if WhatsApp Web is connected
      const userId = String(req.user?.userId || req.custom?.user_id || '')
      const canSendLive = channel === 'WHATSAPP' && userId && (isWhatsAppConnected(userId) || hasRegisteredSession(userId))
      let whatsappSentCount = 0

      const invitationLinks = []
      for (const donor of donors.rows as any[]) {
        const message =
          `Dear ${donor.name},\n\n` +
          `You are cordially invited to our upcoming event:\n\n` +
          `📅 *${event.title}*\n` +
          `🗓️ Date: ${event.event_date}${event.event_time ? `  ⏰ Time: ${event.event_time}` : ''}\n` +
          `📍 Venue: ${event.venue}\n` +
          (event.description ? `\n${event.description}\n` : '') +
          `\nWe look forward to your gracious presence.\n\nWith warm regards,\nENGO NGO Team`

        const phone = donor.mobile.replace(/\D/g, '')
        let sentLive = false
        if (canSendLive) {
          const sendRes = await sendWhatsAppMessage(userId, donor.mobile, message, {
            source: 'EVENT',
            recipientName: donor.name
          })
          sentLive = !!sendRes.success
          if (sentLive) whatsappSentCount++
          await new Promise((r) => setTimeout(r, 800))
        }

        invitationLinks.push({
          donor_id: donor.donor_id,
          name: donor.name,
          mobile: donor.mobile,
          whatsapp_link: `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`,
          message,
          sent_live: sentLive
        })
      }

      return createResponse(res, STATUS_CODES.OK, `Event invitations processed for ${donor_ids.length} donors.`, {
        event_id: id,
        sent_count: donor_ids.length,
        whatsapp_sent_count: whatsappSentCount,
        whatsapp_connected: !!canSendLive,
        channel,
        invitation_links: invitationLinks
      })
    } catch (error: any) {
      logger.error(__filename, 'sendInvitations', '', 'Error sending event invitations', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to send event invitations.')
    }
  }

  async getEventInvitations(req: CustomRequest, res: CustomResponse) {
    try {
      const { id } = req.params
      const invitations = await eventInvitationModel.findByEventId(Number(id))
      return createResponse(res, STATUS_CODES.OK, 'Event invitations fetched successfully.', invitations)
    } catch (error: any) {
      logger.error(__filename, 'getEventInvitations', '', 'Error fetching invitations', error)
      return createResponse(res, STATUS_CODES.INTERNAL_SERVER_ERROR, 'Failed to fetch event invitations.')
    }
  }
}

export default new EventController()
