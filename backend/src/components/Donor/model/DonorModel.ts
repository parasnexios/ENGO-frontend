import { FindOptions, Transaction, WhereOptions } from 'sequelize'
import { IDonorType, IDonorTypeQuery } from '../types'
import { donorSchema } from '../schema'
import { donorCategorySchema } from '../../DonorCategory/schema'

class DonorModel {
  public buildQuery(object: IDonorTypeQuery): FindOptions {
    const findQuery: FindOptions = {
      attributes: object.attributes,
      where: object.condition,
      ...object.other,
      include: object.other?.include || [
        {
          model: donorCategorySchema,
          as: 'category',
          attributes: ['category_id', 'name', 'description']
        }
      ]
    }
    return findQuery
  }

  async findAndCountAll({ count = true, ...otherProps }: IDonorTypeQuery): Promise<{ rows: any[]; count: number }> {
    const findQuery: FindOptions = this.buildQuery(otherProps)
    if (count) {
      return await donorSchema.findAndCountAll(findQuery)
    } else {
      const rows = await donorSchema.findAll(findQuery)
      return { count: 0, rows }
    }
  }

  async findOne({ condition, ...otherProps }: IDonorTypeQuery): Promise<any> {
    const findQuery: FindOptions = this.buildQuery({ condition, ...otherProps })
    return await donorSchema.findOne(findQuery)
  }

  async count({ ...otherProps }: IDonorTypeQuery): Promise<number> {
    const findQuery: FindOptions = this.buildQuery(otherProps)
    return await donorSchema.count(findQuery)
  }

  async addOne(insertedObj: Partial<IDonorType> | any, transaction: Transaction | undefined = undefined): Promise<any> {
    return await donorSchema.create(insertedObj, { transaction: transaction ? transaction : undefined })
  }

  async addMany(insertedObj: Partial<IDonorType>[], transaction: Transaction | undefined = undefined): Promise<any> {
    return await donorSchema.bulkCreate(insertedObj, { transaction: transaction ? transaction : undefined })
  }

  async update(obj: Partial<IDonorType>, condition: WhereOptions, transaction: Transaction | undefined = undefined) {
    return await donorSchema.update(obj, {
      where: condition,
      transaction: transaction ? transaction : undefined
    })
  }

  async delete(condition: WhereOptions, transaction: Transaction | undefined = undefined) {
    return await donorSchema.destroy({
      where: condition,
      transaction: transaction ? transaction : undefined
    })
  }
}

const donorModel = new DonorModel()
export default donorModel
