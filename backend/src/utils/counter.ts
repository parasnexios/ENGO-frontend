import { QueryTypes, Transaction } from 'sequelize'
import sequelize from './dbConfig'

/**
 * @description atomically increments (creating if missing) the counter row for `key`
 * and returns the new value, padded to `width` digits. Must run inside the same
 * transaction as the record it's numbering, so a rolled-back create doesn't burn
 * a sequence number and two concurrent requests can never get the same one.
 */
export const getNextSequence = async (key: string, transaction: Transaction, width = 6): Promise<string> => {
  const rows = await sequelize.query<{ value: number }>(
    `INSERT INTO counter (key, value) VALUES (:key, 1)
     ON CONFLICT (key) DO UPDATE SET value = counter.value + 1
     RETURNING value`,
    { replacements: { key }, type: QueryTypes.SELECT, transaction }
  )
  return String(rows[0].value).padStart(width, '0')
}
