import { Sequelize, Op } from 'sequelize'
import { donorModel } from '../../Donor/model'
import { greetingModel } from '../model'

class GreetingHelper {
  generatePersonalizedMessage(donorName: string, type: 'BIRTHDAY' | 'ANNIVERSARY') {
    if (type === 'BIRTHDAY') {
      return `Dear ${donorName}, Wishing you a very Happy Birthday! May your day be filled with joy and blessings. Thank you for your continued support to our NGO family.`
    } else {
      return `Dear ${donorName}, Happy Anniversary! Wishing you a lifetime of happiness, peace, and togetherness. Thank you for being a part of our NGO community.`
    }
  }

  async getTodaysGreetings() {
    const todayMonth = new Date().getMonth() + 1
    const todayDay = new Date().getDate()
    const todayStr = new Date().toISOString().split('T')[0]

    // Fetch Birthday Donors
    const birthdayDonors = await donorModel.findAndCountAll({
      condition: {
        is_active: true,
        [Op.and]: [Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM dob)'), todayMonth), Sequelize.where(Sequelize.literal('EXTRACT(DAY FROM dob)'), todayDay)]
      },
      count: false
    })

    // Fetch Anniversary Donors
    const anniversaryDonors = await donorModel.findAndCountAll({
      condition: {
        is_active: true,
        [Op.and]: [
          Sequelize.where(Sequelize.literal('EXTRACT(MONTH FROM anniversary_date)'), todayMonth),
          Sequelize.where(Sequelize.literal('EXTRACT(DAY FROM anniversary_date)'), todayDay)
        ]
      },
      count: false
    })

    const birthdays = birthdayDonors.rows.map((donor) => ({
      donor,
      type: 'BIRTHDAY' as const,
      message: this.generatePersonalizedMessage(donor.name, 'BIRTHDAY'),
      whatsapp_link: `https://api.whatsapp.com/send?phone=${donor.mobile.replace(/\D/g, '')}&text=${encodeURIComponent(this.generatePersonalizedMessage(donor.name, 'BIRTHDAY'))}`
    }))

    const anniversaries = anniversaryDonors.rows.map((donor) => ({
      donor,
      type: 'ANNIVERSARY' as const,
      message: this.generatePersonalizedMessage(donor.name, 'ANNIVERSARY'),
      whatsapp_link: `https://api.whatsapp.com/send?phone=${donor.mobile.replace(/\D/g, '')}&text=${encodeURIComponent(
        this.generatePersonalizedMessage(donor.name, 'ANNIVERSARY')
      )}`
    }))

    return { todayDate: todayStr, birthdays, anniversaries }
  }

  async processDailyGreetings() {
    const data = await this.getTodaysGreetings()
    const logs: any[] = []

    for (const item of data.birthdays) {
      logs.push({
        donor_id: item.donor.donor_id,
        type: 'BIRTHDAY',
        channel: 'WHATSAPP',
        message: item.message,
        status: 'SENT',
        sent_date: data.todayDate
      })
    }

    for (const item of data.anniversaries) {
      logs.push({
        donor_id: item.donor.donor_id,
        type: 'ANNIVERSARY',
        channel: 'WHATSAPP',
        message: item.message,
        status: 'SENT',
        sent_date: data.todayDate
      })
    }

    if (logs.length > 0) {
      await greetingModel.addMany(logs)
    }

    return logs
  }
}

export default new GreetingHelper()
