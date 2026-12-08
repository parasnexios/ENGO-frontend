import { Op, Sequelize } from 'sequelize'
import { donorModel } from '../model'

class DonorHelper {
  normalizeName(name: string): string {
    return name.trim().replace(/\s+/g, ' ').toLowerCase()
  }

  toTitleCase(name: string): string {
    return name
      .trim()
      .replace(/\s+/g, ' ')
      .split(' ')
      .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : ''))
      .join(' ')
  }

  async findDuplicateByName(name: string, excludeDonorId?: number): Promise<any> {
    const normalized = this.normalizeName(name)
    if (!normalized) return null

    const condition: any = { is_active: true }
    if (excludeDonorId !== undefined && !isNaN(excludeDonorId)) {
      condition.donor_id = { [Op.ne]: excludeDonorId }
    }

    condition[Op.and] = [
      Sequelize.where(
        Sequelize.fn('REGEXP_REPLACE', Sequelize.fn('LOWER', Sequelize.fn('TRIM', Sequelize.col('name'))), '\\s+', ' ', 'g'),
        normalized
      )
    ]

    return await donorModel.findOne({
      condition,
      other: {
        attributes: ['donor_id', 'name', 'mobile'],
        include: []
      }
    })
  }

  normalizeMobile(mobile: string): string {
    const digits = mobile.replace(/\D/g, '')
    if (digits.length === 12 && digits.startsWith('91')) {
      return digits.slice(2)
    }
    if (digits.length === 11 && digits.startsWith('0')) {
      return digits.slice(1)
    }
    return digits
  }

  async findDuplicateByMobile(mobile: string, excludeDonorId?: number): Promise<any> {
    const trimmedMobile = mobile.trim()
    const normalized = this.normalizeMobile(trimmedMobile)

    const condition: any = { is_active: true }
    if (excludeDonorId !== undefined && !isNaN(excludeDonorId)) {
      condition.donor_id = { [Op.ne]: excludeDonorId }
    }

    if (normalized) {
      const digitVariants = Array.from(
        new Set([normalized, ...(normalized.length === 10 ? [`91${normalized}`, `0${normalized}`] : [])])
      )
      condition[Op.or] = [
        { mobile: trimmedMobile },
        { mobile_2: trimmedMobile },
        Sequelize.where(Sequelize.fn('REGEXP_REPLACE', Sequelize.col('mobile'), '[^0-9]', '', 'g'), {
          [Op.in]: digitVariants
        }),
        Sequelize.where(Sequelize.fn('REGEXP_REPLACE', Sequelize.fn('COALESCE', Sequelize.col('mobile_2'), ''), '[^0-9]', '', 'g'), {
          [Op.in]: digitVariants
        })
      ]
    } else {
      condition[Op.or] = [{ mobile: trimmedMobile }, { mobile_2: trimmedMobile }]
    }

    return await donorModel.findOne({
      condition,
      other: {
        attributes: ['donor_id', 'name', 'mobile'],
        include: []
      }
    })
  }

  buildFilterCondition(query: any) {
    const condition: any = { is_active: true }

    // 1. Search by name, mobile number, company name or email
    if (query.search) {
      const search = String(query.search).trim()
      condition[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { mobile: { [Op.iLike]: `%${search}%` } },
        { mobile_2: { [Op.iLike]: `%${search}%` } },
        { company_name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ]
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
