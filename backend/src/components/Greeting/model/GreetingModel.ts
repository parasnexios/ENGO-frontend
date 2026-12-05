import { Transaction } from 'sequelize'
import { IGreetingType } from '../types'
import { greetingSchema } from '../schema'
import { donorSchema } from '../../Donor/schema'

class GreetingModel {
  async addOne(insertedObj: Partial<IGreetingType> | any, transaction: Transaction | undefined = undefined): Promise<IGreetingType> {
    return await greetingSchema.create(insertedObj, { transaction: transaction ? transaction : undefined })
  }

  async addMany(insertedObj: Partial<IGreetingType>[], transaction: Transaction | undefined = undefined): Promise<IGreetingType[]> {
    return await greetingSchema.bulkCreate(insertedObj, { transaction: transaction ? transaction : undefined })
  }

  async getLogs(type?: string, limit = 50): Promise<IGreetingType[]> {
    const whereCondition: any = {}
    if (type) {
      whereCondition.type = type
    }
    return await greetingSchema.findAll({
      where: whereCondition,
      include: [
        {
          model: donorSchema,
          as: 'donor',
          attributes: ['donor_id', 'name', 'mobile', 'email']
        }
      ],
      order: [['created_at', 'DESC']],
      limit
    })
  }
}

const greetingModel = new GreetingModel()
export default greetingModel
