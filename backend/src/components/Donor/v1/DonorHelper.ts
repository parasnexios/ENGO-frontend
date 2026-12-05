import { Op, Sequelize } from 'sequelize'

class DonorHelper {
  buildFilterCondition(query: any) {
    const condition: any = { is_active: true }

    // 1. Search by name or mobile number
    if (query.search) {
      const search = String(query.search).trim()
      condition[Op.or] = [{ name: { [Op.iLike]: `%${search}%` } }, { mobile: { [Op.iLike]: `%${search}%` } }, { email: { [Op.iLike]: `%${search}%` } }]
    }

    // 2. Filter by category
    if (query.category_id) {
      condition.category_id = Number(query.category_id)
    }

    // 3. Filter by profession
    if (query.profession) {
      condition.profession = { [Op.iLike]: `%${query.profession}%` }
    }

    // 4. Filter by area / city
    if (query.city) {
      condition.city = { [Op.iLike]: `%${query.city}%` }
    }
    if (query.area) {
      condition.area = { [Op.iLike]: `%${query.area}%` }
    }

    // 5. Multi-select donor IDs
    if (query.ids) {
      const idsArray = Array.isArray(query.ids)
        ? query.ids
        : String(query.ids)
            .split(',')
            .map((id) => Number(id.trim()))
            .filter((id) => !isNaN(id))

      if (idsArray.length > 0) {
        condition.donor_id = { [Op.in]: idsArray }
      }
    }

    // 6. Filter by Birthday / Anniversary
    // Filter mode: 'today' | 'this_month' | 'month' (with month_num)
    if (query.birthday_filter) {
      if (query.birthday_filter === 'today') {
        const todayMonth = new Date().getMonth() + 1
        const todayDay = new Date().getDate()
        condition[Op.and] = [Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM dob)'), todayMonth), Sequelize.where(Sequelize.literal('EXTRACT(DAY FROM dob)'), todayDay)]
      } else if (query.birthday_filter === 'this_month') {
        const todayMonth = new Date().getMonth() + 1
        condition[Op.and] = [Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM dob)'), todayMonth)]
      } else if (query.birthday_filter === 'month' && query.month) {
        const targetMonth = Number(query.month)
        condition[Op.and] = [Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM dob)'), targetMonth)]
      }
    }

    if (query.anniversary_filter) {
      if (query.anniversary_filter === 'today') {
        const todayMonth = new Date().getMonth() + 1
        const todayDay = new Date().getDate()
        condition[Op.and] = [
          Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM anniversary_date)'), todayMonth),
          Sequelize.where(Sequelize.literal('EXTRACT(DAY FROM anniversary_date)'), todayDay)
        ]
      } else if (query.anniversary_filter === 'this_month') {
        const todayMonth = new Date().getMonth() + 1
        condition[Op.and] = [Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM anniversary_date)'), todayMonth)]
      } else if (query.anniversary_filter === 'month' && query.month) {
        const targetMonth = Number(query.month)
        condition[Op.and] = [Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM anniversary_date)'), targetMonth)]
      }
    }

    return condition
  }
}

export default new DonorHelper()
