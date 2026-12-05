import sequelize from '../../../utils/dbConfig'
import { DataTypes, Model } from 'sequelize'
import { donorSchema } from '../../Donor/schema'

class GreetingSchema extends Model {
  declare greeting_id: number
  declare uuid: string
  declare donor_id: number
  declare type: 'BIRTHDAY' | 'ANNIVERSARY'
  declare channel: 'WHATSAPP' | 'SMS' | 'EMAIL'
  declare message: string
  declare status: 'SENT' | 'PENDING' | 'FAILED'
  declare sent_date: string
}

GreetingSchema.init(
  {
    greeting_id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    uuid: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: DataTypes.UUIDV4()
    },
    donor_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    type: {
      type: DataTypes.ENUM('BIRTHDAY', 'ANNIVERSARY'),
      allowNull: false
    },
    channel: {
      type: DataTypes.ENUM('WHATSAPP', 'SMS', 'EMAIL'),
      defaultValue: 'WHATSAPP'
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('SENT', 'PENDING', 'FAILED'),
      defaultValue: 'SENT'
    },
    sent_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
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
    tableName: 'greeting_log'
  }
)

GreetingSchema.belongsTo(donorSchema, { foreignKey: 'donor_id', as: 'donor' })

export default GreetingSchema
