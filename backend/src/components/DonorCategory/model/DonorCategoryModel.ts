import { FindOptions, Transaction, WhereOptions } from 'sequelize'
import { IDonorCategoryType, IDonorCategoryTypeQuery } from '../types'
import { donorCategorySchema } from '../schema'

class DonorCategoryModel {
  public buildQuery(object: IDonorCategoryTypeQuery): FindOptions {
    const findQuery: FindOptions = {
      attributes: object.attributes,
      where: object.condition,
      ...object.other
    }
    return findQuery
  }

  async findAndCountAll({ count = true, ...otherProps }: IDonorCategoryTypeQuery): Promise<{ rows: any[]; count: number }> {
    const findQuery: FindOptions = this.buildQuery(otherProps)
    if (count) {
      return await donorCategorySchema.findAndCountAll(findQuery)
    } else {
      const rows = await donorCategorySchema.findAll(findQuery)
      return { count: 0, rows }
    }
  }

  async findOne({ condition, ...otherProps }: IDonorCategoryTypeQuery): Promise<any> {
    const findQuery: FindOptions = this.buildQuery({ condition, ...otherProps })
    return await donorCategorySchema.findOne(findQuery)
  }

  async count({ ...otherProps }: IDonorCategoryTypeQuery): Promise<number> {
    const findQuery: FindOptions = this.buildQuery(otherProps)
    return await donorCategorySchema.count(findQuery)
  }

  async addOne(insertedObj: Partial<IDonorCategoryType> | any, transaction: Transaction | undefined = undefined): Promise<any> {
    return await donorCategorySchema.create(insertedObj, { transaction: transaction ? transaction : undefined })
  }

  async addMany(insertedObj: Partial<IDonorCategoryType>[], transaction: Transaction | undefined = undefined): Promise<any> {
    return await donorCategorySchema.bulkCreate(insertedObj, { transaction: transaction ? transaction : undefined })
  }

  async update(obj: Partial<IDonorCategoryType>, condition: WhereOptions, transaction: Transaction | undefined = undefined) {
    return await donorCategorySchema.update(obj, {
      where: condition,
      transaction: transaction ? transaction : undefined
    })
  }

  async delete(condition: WhereOptions, transaction: Transaction | undefined = undefined) {
    return await donorCategorySchema.destroy({
      where: condition,
      transaction: transaction ? transaction : undefined
    })
  }
}

const donorCategoryModel = new DonorCategoryModel()
export default donorCategoryModel
