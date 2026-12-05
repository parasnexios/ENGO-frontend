import sequelize from '../../../utils/dbConfig'
import { DataTypes, Model } from 'sequelize'

class NotificationSchema extends Model {
  declare notification_id: number
  declare uuid: string
  declare channel: string
  declare to_address: string
  declare template_name: string
  declare status: string
  declare payload: object
}

NotificationSchema.init(
  {
    notification_id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    uuid: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: DataTypes.UUIDV4()
    },
    channel: {
      type: DataTypes.STRING,
      allowNull: false
    },
    to_address: {
      type: DataTypes.STRING,
      allowNull: false
    },
    template_name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false
    },
    payload: {
      type: DataTypes.JSONB,
      allowNull: true
    },
    created_at: {
      type: new DataTypes.DATE()
    }
  },
  {
    sequelize,
    timestamps: true,
    underscored: true,
    updatedAt: false,
    tableName: 'notification'
  }
)

export default NotificationSchema
