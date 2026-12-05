import { Sequelize } from 'sequelize'

const DB_HOST = process.env.DB_HOST
const DB_NAME = process.env.DB_NAME
const DB_USER = process.env.DB_USER
const DB_PASSWORD = process.env.DB_PASSWORD
const SSL_CERTIFICATE: any = process.env.DB_CA_CERTIFICATE
const DB_PORT = parseInt(process.env.DB_PORT as string, 10)
const DB_LOGGING: any = process.env.DB_LOGGING || 0
const DB_QUERY_TIME: any = process.env.DB_QUERY_TIME || 1000
const DB_QUERY_TIME_LESS_THAN: any = process.env.DB_QUERY_TIME_LESS_THAN || 0

const sequelize = new Sequelize(DB_NAME as string, DB_USER as string, DB_PASSWORD, {
  host: DB_HOST,
  port: DB_PORT ? +DB_PORT : undefined,
  dialect: 'postgres',
  pool: {
    max: 40,
    min: 0,
    idle: 10000
  },
  define: {
    underscored: true
  },
  logging: Number(DB_LOGGING)
    ? function (rawQuery, time = 0) {
        if (time > DB_QUERY_TIME) {
          console.log('\x1b[33m%s\x1b[0m', `${rawQuery} -`, '\x1b[35m', `${time} ms \n`, '\x1b[37m')
        } else if (Number(DB_QUERY_TIME_LESS_THAN)) {
          console.log('\x1b[32m', `${rawQuery} -`, '\x1b[35m', `${time} ms \n`, '\x1b[37m')
        }
      }
    : false,
  ...(process.env.ENV === 'prod' && {
    dialectOptions: {
      ssl: {
        rejectUnauthorized: false,
        ca: Buffer.from(SSL_CERTIFICATE, 'base64').toString('ascii')
      }
    }
  })
})

export default sequelize
