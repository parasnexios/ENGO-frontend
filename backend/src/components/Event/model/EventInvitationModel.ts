import { FindOptions, Transaction, WhereOptions } from 'sequelize'
import { IEventInvitationType } from '../types'
import { eventInvitationSchema } from '../schema'
import { donorSchema } from '../../Donor/schema'

class EventInvitationModel {
  async addMany(insertedObj: Partial<IEventInvitationType>[], transaction: Transaction | undefined = undefined): Promise<IEventInvitationType[]> {
    return await eventInvitationSchema.bulkCreate(insertedObj, { transaction: transaction ? transaction : undefined })
  }

  async findByEventId(eventId: number): Promise<IEventInvitationType[]> {
    return await eventInvitationSchema.findAll({
      where: { event_id: eventId },
      include: [
        {
          model: donorSchema,
          as: 'donor',
          attributes: ['donor_id', 'name', 'mobile', 'email', 'city', 'area']
        }
      ],
      order: [['created_at', 'DESC']]
    })
  }

  async updateStatus(invitationId: number, status: 'SENT' | 'ACCEPTED' | 'DECLINED' | 'PENDING') {
    return await eventInvitationSchema.update({ status }, { where: { invitation_id: invitationId } })
  }
}

const eventInvitationModel = new EventInvitationModel()
export default eventInvitationModel
