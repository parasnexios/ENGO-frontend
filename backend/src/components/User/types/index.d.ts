import { FindAndCountOptions, FindAttributeOptions, FindOptions, IncludeOptions, WhereOptions } from 'sequelize'

declare namespace UserType {
  export type IUserType = {
    user_id?: number
    uuid?: string
    name?: string
    email?: string
    password?: string
    role?: string
    is_active?: boolean
    created_at?: Date
    updated_at?: Date
    deleted_at?: Date
  }

  export type IUserTypeQuery = {
    condition?: WhereOptions
    attributes?: FindAttributeOptions
    other?: FindOptions | IncludeOptions | FindAndCountOptions | any
    count?: boolean
  }
}
export = UserType
