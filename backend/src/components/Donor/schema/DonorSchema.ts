import sequelize from '../../../utils/dbConfig'
import { DataTypes, Model } from 'sequelize'
import DonorCategorySchema from '../../DonorCategory/schema/DonorCategorySchema'

class DonorSchema extends Model {
  declare donor_id: number
  declare uuid: string
  declare name: string
  declare mobile: string
  declare mobile_2: string | null
  declare company_name: string | null
  declare email: string | null
  declare address: string | null
  declare city: string | null
  declare area: string | null
  declare pincode: string | null
  declare dob: string | null
  declare anniversary_date: string | null
  declare category_id: number | null
  declare profession: string | null
  declare notes: string | null
  declare is_active: boolean
}

DonorSchema.init(
  {
    donor_id: {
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
    mobile: {
      type: DataTypes.STRING,
      allowNull: false
    },
    mobile_2: {
      type: DataTypes.STRING,
      allowNull: true
    },
    company_name: {
      type: DataTypes.STRING,
      allowNull: true
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    city: {
      type: DataTypes.STRING,
      allowNull: true
    },
    area: {
      type: DataTypes.STRING,
      allowNull: true
    },
    pincode: {
      type: DataTypes.STRING,
      allowNull: true
    },
    dob: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    anniversary_date: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    profession: {
      type: DataTypes.STRING,
      allowNull: true
    },
    notes: {
      type: DataTypes.TEXT,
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
    tableName: 'donor',
    paranoid: true
  }
)

DonorSchema.belongsTo(DonorCategorySchema, {
  foreignKey: 'category_id',
  as: 'category'
})

export default DonorSchema
