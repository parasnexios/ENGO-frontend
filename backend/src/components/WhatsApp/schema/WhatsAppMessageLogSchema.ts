import sequelize from '../../../utils/dbConfig'
import { DataTypes, Model } from 'sequelize'

class WhatsAppMessageLogSchema extends Model {
  declare log_id: number
  declare user_id: number
  declare recipient_name: string | null
  declare recipient_number: string
  declare jid: string | null
  declare message: string
  declare source: string
  declare status: 'SENT' | 'FAILED'
  declare error_message: string | null
  declare created_at: Date
  declare updated_at: Date
}

WhatsAppMessageLogSchema.init(
  {
    log_id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    recipient_name: {
      type: DataTypes.STRING,
      allowNull: true
    },
    recipient_number: {
      type: DataTypes.STRING,
      allowNull: false
    },
    jid: {
      type: DataTypes.STRING,
      allowNull: true
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    source: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'DIRECT'
    },
    status: {
      type: DataTypes.ENUM('SENT', 'FAILED'),
      allowNull: false,
      defaultValue: 'SENT'
    },
    error_message: {
      type: DataTypes.TEXT,
      allowNull: true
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
    tableName: 'whatsapp_message_log'
  }
)

export default WhatsAppMessageLogSchema
