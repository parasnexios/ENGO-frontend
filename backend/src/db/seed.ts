import 'dotenv/config'
import bcrypt from 'bcryptjs'
import sequelize from '../utils/dbConfig'
import UserSchema from '../components/User/schema/UserSchema'
import DonorCategorySchema from '../components/DonorCategory/schema/DonorCategorySchema'
import DonorSchema from '../components/Donor/schema/DonorSchema'
import EventSchema from '../components/Event/schema/EventSchema'

const seed = async () => {
  try {
    await sequelize.authenticate()
    console.log('Database connected successfully for seeding.')

    // 1. Seed Test Admin User
    const testEmail = 'admin@engo.org'
    const existingUser = await UserSchema.findOne({ where: { email: testEmail } })

    if (!existingUser) {
      const hashedPassword = await bcrypt.hash('Password@123', 10)
      const user = await UserSchema.create({
        name: 'Admin User',
        email: testEmail,
        password: hashedPassword,
        role: 'ADMIN',
        is_active: true
      })
      console.log('✅ Test Admin user created successfully:', user.toJSON())
    } else {
      console.log('ℹ️ Test Admin user already exists:', existingUser.toJSON())
    }

    // 2. Seed Default Donor Categories
    const categoriesData = [
      { name: 'Doctor', description: 'Medical practitioners and specialists' },
      { name: 'Business', description: 'Business owners and entrepreneurs' },
      { name: 'Company', description: 'Corporate partners and sponsors' },
      { name: 'Professional', description: 'Engineers, CA, Lawyers, Consultants' },
      { name: 'Other', description: 'General donors and well-wishers' }
    ]

    const categoryMap: Record<string, number> = {}

    for (const cat of categoriesData) {
      let existingCat: any = await DonorCategorySchema.findOne({ where: { name: cat.name } })
      if (!existingCat) {
        existingCat = await DonorCategorySchema.create({
          name: cat.name,
          description: cat.description,
          is_active: true
        })
        console.log(`✅ Donor category created: ${cat.name}`)
      }
      categoryMap[cat.name] = existingCat.category_id
    }

    // 3. Seed Sample Donors
    const donorCount = await DonorSchema.count()
    if (donorCount === 0) {
      const todayStr = new Date().toISOString().split('T')[0]
      await DonorSchema.bulkCreate([
        {
          name: 'Dr. Rajesh Patel',
          mobile: '+91 98250 12345',
          email: 'dr.rajesh@gmail.com',
          profession: 'Cardiologist',
          category_id: categoryMap['Doctor'],
          city: 'Ahmedabad',
          area: 'Navrangpura',
          address: '102, Sunrise Towers, Near CG Road',
          pincode: '380009',
          dob: todayStr, // Birthday today!
          anniversary_date: '2005-12-15',
          notes: 'Regular donor for medical camps',
          is_active: true
        },
        {
          name: 'Anil Shah',
          mobile: '+91 98980 54321',
          email: 'anil.shah@techcorp.com',
          profession: 'IT Businessman',
          category_id: categoryMap['Business'],
          city: 'Surat',
          area: 'Ring Road',
          address: '405, Textile Market Plaza',
          pincode: '395002',
          dob: '1975-06-18',
          anniversary_date: todayStr, // Anniversary today!
          notes: 'Sponsors annual education kit distribution',
          is_active: true
        },
        {
          name: 'Priya Sharma',
          mobile: '+91 97129 88776',
          email: 'priya.sharma@law.com',
          profession: 'Senior Advocate',
          category_id: categoryMap['Professional'],
          city: 'Vadodara',
          area: 'Alkapuri',
          address: '78, Green Park Avenue',
          pincode: '390007',
          dob: '1988-11-20',
          anniversary_date: '2014-04-10',
          notes: 'Legal consultant for NGO trust',
          is_active: true
        }
      ])
      console.log('✅ Sample Donors seeded successfully.')
    }

    // 4. Seed Sample Events
    const eventCount = await EventSchema.count()
    if (eventCount === 0) {
      await EventSchema.bulkCreate([
        {
          title: 'Mega Blood Donation Camp 2026',
          description: 'Annual voluntary blood donation drive organized with Red Cross Society.',
          event_date: '2026-10-15',
          event_time: '09:00 AM - 05:00 PM',
          venue: 'Community Hall, Navrangpura, Ahmedabad',
          status: 'UPCOMING',
          is_active: true
        },
        {
          title: 'Free Health Check-up Camp for Seniors',
          description: 'Comprehensive cardiac and eye checkup camp conducted by specialist doctors.',
          event_date: '2026-10-28',
          event_time: '10:00 AM - 02:00 PM',
          venue: 'NGO Care Center, Alkapuri, Vadodara',
          status: 'UPCOMING',
          is_active: true
        }
      ])
      console.log('✅ Sample Events seeded successfully.')
    }

    console.log('🎉 All Seeding completed successfully!')
    process.exit(0)
  } catch (error) {
    console.error('❌ Seeding failed:', error)
    process.exit(1)
  }
}

seed()
