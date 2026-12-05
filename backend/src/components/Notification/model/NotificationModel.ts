import { FindOptions, Transaction } from 'sequelize'
import { INotificationType, INotificationTypeQuery } from '../types'
import { notificationSchema } from '../schema'

class NotificationModel {
  public buildQuery(object: INotificationTypeQuery): FindOptions {
    return {
      attributes: object.attributes,
      where: object.condition,
      ...object.other
    }
  }

  async findAndCountAll({ count = true, ...otherProps }: INotificationTypeQuery): Promise<{ rows: INotificationType[]; count: number }> {
    const findQuery: FindOptions = this.buildQuery(otherProps)
    if (count) {
      return await notificationSchema.findAndCountAll(findQuery)
    } else {
      const rows = await notificationSchema.findAll(findQuery)
      return {
        count: 0,
        rows
      }
    }
  }

  async findOne({ condition, ...otherProps }: INotificationTypeQuery): Promise<INotificationType | null> {
    const findQuery: FindOptions = this.buildQuery({ condition, ...otherProps })
    return await notificationSchema.findOne(findQuery)
  }

  async addOne(insertedObj: Partial<INotificationType> | any, transaction: Transaction | undefined = undefined): Promise<INotificationType> {
    return await notificationSchema.create(insertedObj, {
      transaction: transaction ? transaction : undefined
    })
  }
}

const notificationModel = new NotificationModel()
export default notificationModel
