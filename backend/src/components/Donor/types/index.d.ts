import { FindOptions, WhereOptions } from 'sequelize'

export interface IDonorType {
  donor_id?: number
  uuid?: string
  name: string
  mobile: string
  mobile_2?: string
  company_name?: string
  email?: string
  address?: string
  city?: string
  area?: string
  pincode?: string
  dob?: string
  anniversary_date?: string
  category_id?: number
  profession?: string
  notes?: string
  is_active?: boolean
  created_at?: Date
  updated_at?: Date
  deleted_at?: Date
  category?: any
}

export interface IDonorTypeQuery {
  condition?: WhereOptions
  attributes?: string[]
  other?: FindOptions
  count?: boolean
}
