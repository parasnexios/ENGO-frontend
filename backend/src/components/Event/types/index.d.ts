import { FindOptions, WhereOptions } from 'sequelize'

export interface IEventType {
  event_id?: number
  uuid?: string
  title: string
  description?: string
  event_date: string
  event_time?: string
  venue: string
  status?: 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED'
  is_active?: boolean
  created_at?: Date
  updated_at?: Date
  deleted_at?: Date
}

export interface IEventInvitationType {
  invitation_id?: number
  uuid?: string
  event_id: number
  donor_id: number
  channel?: 'WHATSAPP' | 'SMS' | 'EMAIL'
  status?: 'SENT' | 'ACCEPTED' | 'DECLINED' | 'PENDING'
  sent_at?: Date
  donor?: any
  event?: any
}

export interface IEventTypeQuery {
  condition?: WhereOptions
  attributes?: string[]
  other?: FindOptions
  count?: boolean
}
