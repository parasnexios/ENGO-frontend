import { FindOptions, Transaction, WhereOptions } from 'sequelize'
import { IEventType, IEventTypeQuery } from '../types'
import { eventSchema } from '../schema'

class EventModel {
  public buildQuery(object: IEventTypeQuery): FindOptions {
    const findQuery: FindOptions = {
      attributes: object.attributes,
      where: object.condition,
      ...object.other
    }
    return findQuery
  }

  async findAndCountAll({ count = true, ...otherProps }: IEventTypeQuery): Promise<{ rows: any[]; count: number }> {
    const findQuery: FindOptions = this.buildQuery(otherProps)
    if (count) {
      return await eventSchema.findAndCountAll(findQuery)
    } else {
      const rows = await eventSchema.findAll(findQuery)
      return { count: 0, rows }
    }
  }

  async findOne({ condition, ...otherProps }: IEventTypeQuery): Promise<any> {
    const findQuery: FindOptions = this.buildQuery({ condition, ...otherProps })
    return await eventSchema.findOne(findQuery)
  }

  async count({ ...otherProps }: IEventTypeQuery): Promise<number> {
    const findQuery: FindOptions = this.buildQuery(otherProps)
    return await eventSchema.count(findQuery)
  }

  async addOne(insertedObj: Partial<IEventType> | any, transaction: Transaction | undefined = undefined): Promise<any> {
    return await eventSchema.create(insertedObj, { transaction: transaction ? transaction : undefined })
  }

  async update(obj: Partial<IEventType>, condition: WhereOptions, transaction: Transaction | undefined = undefined) {
    return await eventSchema.update(obj, {
      where: condition,
      transaction: transaction ? transaction : undefined
    })
  }

  async delete(condition: WhereOptions, transaction: Transaction | undefined = undefined) {
    return await eventSchema.destroy({
      where: condition,
      transaction: transaction ? transaction : undefined
    })
  }
}

const eventModel = new EventModel()
export default eventModel
