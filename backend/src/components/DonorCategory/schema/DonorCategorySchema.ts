import sequelize from '../../../utils/dbConfig'
import { DataTypes, Model } from 'sequelize'

class DonorCategorySchema extends Model {
  declare category_id: number
  declare uuid: string
  declare name: string
  declare description: string | null
  declare is_active: boolean
}

DonorCategorySchema.init(
  {
    category_id: {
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
      allowNull: false,
      unique: true
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true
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
    tableName: 'donor_category',
    paranoid: true
  }
)

export default DonorCategorySchema
