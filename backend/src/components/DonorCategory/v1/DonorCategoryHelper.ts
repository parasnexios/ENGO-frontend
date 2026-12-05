import { Op } from 'sequelize'
import { donorCategoryModel } from '../model'

class DonorCategoryHelper {
  async initDefaultCategories() {
    const defaultCategories = ['Doctor', 'Business', 'Company', 'Professional', 'Other']
    for (const catName of defaultCategories) {
      const existing = await donorCategoryModel.findOne({ condition: { name: catName } })
      if (!existing) {
        await donorCategoryModel.addOne({ name: catName, description: `${catName} Donor Category`, is_active: true })
      }
    }
  }

  filters(condition: any, search: string) {
    if (search) {
      condition[Op.or] = [{ name: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }]
    }
    return condition
  }
}

export default new DonorCategoryHelper()
