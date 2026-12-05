export interface IGreetingType {
  greeting_id?: number
  uuid?: string
  donor_id: number
  type: 'BIRTHDAY' | 'ANNIVERSARY'
  channel?: 'WHATSAPP' | 'SMS' | 'EMAIL'
  message: string
  status?: 'SENT' | 'PENDING' | 'FAILED'
  sent_date: string
  created_at?: Date
  updated_at?: Date
  donor?: any
}
