import { FindOptions, Transaction, WhereOptions } from 'sequelize'
import { IUserType, IUserTypeQuery } from '../types'
import { userSchema } from '../schema'

class UserModel {
  public buildQuery(object: IUserTypeQuery): FindOptions {
    const findQuery: FindOptions = {
      attributes: object.attributes,
      where: object.condition,
      ...object.other,
      include: []
    }
    return findQuery
  }

  async findAndCountAll({ count = true, ...otherProps }: IUserTypeQuery): Promise<{ rows: IUserType[]; count: number }> {
    const findQuery: FindOptions = this.buildQuery(otherProps)
    if (count) {
      return await userSchema.findAndCountAll(findQuery)
    } else {
      const rows = await userSchema.findAll(findQuery)
      return {
        count: 0,
        rows
      }
    }
  }

  async findOne({ condition, ...otherProps }: IUserTypeQuery): Promise<IUserType | null> {
    const findQuery: FindOptions = this.buildQuery({ condition, ...otherProps })
    return await userSchema.findOne(findQuery)
  }

  async count({ ...otherProps }: IUserTypeQuery): Promise<number> {
    const findQuery: FindOptions = this.buildQuery(otherProps)
    return await userSchema.count(findQuery)
  }

  async addOne(insertedObj: Partial<IUserType> | any, transaction: Transaction | undefined = undefined): Promise<IUserType> {
    return await userSchema.create(insertedObj, {
      transaction: transaction ? transaction : undefined
    })
  }

  async addMany(insertedObj: Partial<IUserType>[], transaction: Transaction | undefined = undefined): Promise<IUserType[]> {
    return await userSchema.bulkCreate(insertedObj, {
      transaction: transaction ? transaction : undefined
    })
  }

  async update(obj: Partial<IUserType>, condition: WhereOptions, transaction: Transaction | undefined = undefined) {
    return await userSchema.update(obj, {
      where: condition,
      transaction: transaction ? transaction : undefined,
      individualHooks: true
    })
  }

  async delete(condition: WhereOptions, transaction: Transaction | undefined = undefined) {
    return await userSchema.destroy({
      where: condition,
      transaction: transaction ? transaction : undefined
    })
  }
}

const userModel = new UserModel()
export default userModel
