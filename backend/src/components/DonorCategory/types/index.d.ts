import { FindOptions, WhereOptions } from 'sequelize'

export interface IDonorCategoryType {
  category_id?: number
  uuid?: string
  name: string
  description?: string
  is_active?: boolean
  created_at?: Date
  updated_at?: Date
  deleted_at?: Date
}

export interface IDonorCategoryTypeQuery {
  condition?: WhereOptions
  attributes?: string[]
  other?: FindOptions
  count?: boolean
}
