import sequelize from '../../../utils/dbConfig'
import { DataTypes, Model } from 'sequelize'
import EventSchema from './EventSchema'
import { donorSchema } from '../../Donor/schema'

class EventInvitationSchema extends Model {
  declare invitation_id: number
  declare uuid: string
  declare event_id: number
  declare donor_id: number
  declare channel: 'WHATSAPP' | 'SMS' | 'EMAIL'
  declare status: 'SENT' | 'ACCEPTED' | 'DECLINED' | 'PENDING'
  declare sent_at: Date
}

EventInvitationSchema.init(
  {
    invitation_id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    uuid: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: DataTypes.UUIDV4()
    },
    event_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    donor_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    channel: {
      type: DataTypes.ENUM('WHATSAPP', 'SMS', 'EMAIL'),
      defaultValue: 'WHATSAPP'
    },
    status: {
      type: DataTypes.ENUM('SENT', 'ACCEPTED', 'DECLINED', 'PENDING'),
      defaultValue: 'SENT'
    },
    sent_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    created_at: {
      type: new DataTypes.DATE()
    },
    updated_at: {
      type: new DataTypes.DATE()
    }
  },
  {
    sequelize,
    timestamps: true,
    underscored: true,
    tableName: 'event_invitation'
  }
)

EventInvitationSchema.belongsTo(EventSchema, { foreignKey: 'event_id', as: 'event' })
EventInvitationSchema.belongsTo(donorSchema, { foreignKey: 'donor_id', as: 'donor' })

export default EventInvitationSchema
