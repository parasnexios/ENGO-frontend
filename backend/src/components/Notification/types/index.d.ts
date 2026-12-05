import { FindAndCountOptions, FindAttributeOptions, FindOptions, IncludeOptions, WhereOptions } from 'sequelize'

declare namespace NotificationType {
  export type INotificationType = {
    notification_id?: number
    uuid?: string
    channel?: string
    to_address?: string
    template_name?: string
    status?: string
    payload?: object
    created_at?: Date
  }

  export type INotificationTypeQuery = {
    condition?: WhereOptions
    attributes?: FindAttributeOptions
    other?: FindOptions | IncludeOptions | FindAndCountOptions | any
    count?: boolean
  }
}
export = NotificationType
