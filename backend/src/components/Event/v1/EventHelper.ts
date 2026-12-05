import { Op } from 'sequelize'

class EventHelper {
  filters(condition: any, search: string, status: string) {
    if (search) {
      condition[Op.or] = [{ title: { [Op.iLike]: `%${search}%` } }, { venue: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }]
    }
    if (status) {
      condition.status = status
    }
    return condition
  }
}

export default new EventHelper()
