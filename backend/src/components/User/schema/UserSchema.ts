import sequelize from '../../../utils/dbConfig'
import { DataTypes, Model } from 'sequelize'

class UserSchema extends Model {
  declare user_id: number
  declare uuid: string
  declare name: string
  declare email: string
  declare password: string
  declare role: string
  declare is_active: boolean
}

UserSchema.init(
  {
    user_id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    uuid: {
      type: DataTypes.UUID,
      allowNull: false,
      defaultValue: DataTypes.UUIDV4()
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM('ADMIN', 'STAFF', 'VOLUNTEER'),
      allowNull: false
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
    tableName: 'user',
    paranoid: true
  }
)

export default UserSchema
