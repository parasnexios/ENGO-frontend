import sequelize from '../../../utils/dbConfig'
import { DataTypes, Model } from 'sequelize'

class EventSchema extends Model {
  declare event_id: number
  declare uuid: string
  declare title: string
  declare description: string | null
  declare event_date: string
  declare event_time: string | null
  declare venue: string
  declare status: 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
  declare is_active: boolean
}

EventSchema.init(
  {
    event_id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    uuid: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: DataTypes.UUIDV4()
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    event_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    event_time: {
      type: DataTypes.STRING,
      allowNull: true
    },
    venue: {
      type: DataTypes.STRING,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED'),
      defaultValue: 'UPCOMING'
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    created_at: {
      type: new DataTypes.DATE()
    },
    deleted_at: {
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
    tableName: 'event',
    paranoid: true
  }
)

export default EventSchema
