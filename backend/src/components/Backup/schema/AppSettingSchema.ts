import sequelize from '../../../utils/dbConfig'
import { DataTypes, Model } from 'sequelize'

class AppSettingSchema extends Model {
  declare setting_id: number
  declare key: string
  declare value: string | null
}

AppSettingSchema.init(
  {
    setting_id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    key: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    value: {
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
    tableName: 'app_setting'
  }
)

export default AppSettingSchema
