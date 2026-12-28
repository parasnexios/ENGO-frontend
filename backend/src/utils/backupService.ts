// eslint-disable-next-line @typescript-eslint/no-var-requires
const { Pool } = require('pg')
import zlib from 'zlib'
import { logger } from './logger'
import { withDriveRetry, DEFAULT_FOLDER_ID, uploadFileToDrive, deleteDriveFile, getDriveFileBuffer } from './googleDriveService'

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ...(process.env.ENV === 'prod' &&
    process.env.DB_CA_CERTIFICATE && {
      ssl: {
        rejectUnauthorized: false,
        ca: Buffer.from(process.env.DB_CA_CERTIFICATE, 'base64').toString('ascii')
      }
    })
})

const BACKUP_FOLDER_NAME = 'engo_db_backup'
const BACKUP_FILE_PREFIX = 'engo_backup'

export async function getOrCreateDbBackupFolder(parentFolderId: string = DEFAULT_FOLDER_ID): Promise<string> {
  return await withDriveRetry(async (drive) => {
    const parentClause = parentFolderId === 'root' ? `'root' in parents` : `'${parentFolderId}' in parents`
    const q = `${parentClause} and name = '${BACKUP_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
    const searchRes = await drive.files.list({
      q,
      fields: 'files(id, name)',
      spaces: 'drive',
      supportsAllDrives: true,
      includeItemsFromAllDrives: true
    })

    const existing = searchRes.data.files
    if (existing && existing.length > 0 && existing[0].id) {
      return existing[0].id
    }

    const createRes = await drive.files.create({
      requestBody: {
        name: BACKUP_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
        ...(parentFolderId !== 'root' ? { parents: [parentFolderId] } : {})
      },
      fields: 'id, name',
      supportsAllDrives: true
    })

    if (!createRes.data.id) {
      throw new Error('Failed to create engo_db_backup folder in Google Drive')
    }

    return createRes.data.id
  })
}

function escapeSqlValue(val: any): string {
  if (val === null || val === undefined) return 'NULL'
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE'
  if (typeof val === 'number') return String(val)
  if (val instanceof Date) return `'${val.toISOString()}'`
  if (Buffer.isBuffer(val)) return `E'\\\\x${val.toString('hex')}'`
  if (Array.isArray(val)) {
    if (val.length === 0) return "'{}'"
    const elements = val
      .map((item) => {
        if (item === null || item === undefined) return 'NULL'
        if (typeof item === 'number') return String(item)
        if (typeof item === 'boolean') return item ? 'TRUE' : 'FALSE'
        return `'${String(item).replace(/'/g, "''")}'`
      })
      .join(', ')
    return `ARRAY[${elements}]`
  }
  if (typeof val === 'object') {
    return `'${JSON.stringify(val).replace(/'/g, "''")}'::jsonb`
  }
  return `'${String(val).replace(/'/g, "''")}'`
}

export async function generateDatabaseSqlDump(): Promise<string> {
  const client = await pool.connect()
  try {
    const tablesRes = await client.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename ASC;
    `)

    const tableNames: string[] = tablesRes.rows
      .map((r: any) => r.tablename)
      .filter((t: string) => t !== 'SequelizeMeta' && t !== 'app_setting')

    let dump = `-- ========================================================\n`
    dump += `-- PostgreSQL Database Backup: engo\n`
    dump += `-- Generated at: ${new Date().toISOString()}\n`
    dump += `-- Total Tables: ${tableNames.length}\n`
    dump += `-- ========================================================\n\n`
    dump += `SET statement_timeout = 0;\n`
    dump += `SET client_encoding = 'UTF8';\n`
    dump += `SET standard_conforming_strings = on;\n`
    dump += `SET check_function_bodies = false;\n`
    dump += `SET client_min_messages = warning;\n`
    dump += `SET row_security = off;\n\n`
    dump += `SET session_replication_role = 'replica';\n\n`
    dump += `BEGIN;\n\n`

    if (tableNames.length > 0) {
      const truncateTargets = tableNames.map((t) => `"${t}"`).join(', ')
      dump += `TRUNCATE TABLE ${truncateTargets} RESTART IDENTITY CASCADE;\n\n`
    }

    for (const table of tableNames) {
      dump += `-- Table data: "${table}"\n`
      const rowsRes = await client.query(`SELECT * FROM "${table}";`)
      if (rowsRes.rows.length === 0) {
        dump += `-- (0 rows)\n\n`
        continue
      }

      const columns = Object.keys(rowsRes.rows[0])
      const quotedCols = columns.map((c) => `"${c}"`).join(', ')

      for (const row of rowsRes.rows) {
        const values = columns.map((col) => escapeSqlValue(row[col])).join(', ')
        dump += `INSERT INTO "${table}" (${quotedCols}) VALUES (${values});\n`
      }
      dump += `\n`
    }

    // Reset serial sequences to MAX(id) so subsequent inserts never collide
    const seqRes = await client.query(`
      SELECT c.relname AS table_name, a.attname AS column_name
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_attribute a ON a.attrelid = c.oid
      JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
      WHERE n.nspname = 'public'
        AND c.relkind = 'r'
        AND pg_get_expr(d.adbin, d.adrelid) LIKE 'nextval%';
    `)
    for (const seq of seqRes.rows) {
      if (tableNames.includes(seq.table_name)) {
        dump += `SELECT setval(pg_get_serial_sequence('"${seq.table_name}"', '${seq.column_name}'), COALESCE((SELECT MAX("${seq.column_name}") FROM "${seq.table_name}"), 1), COALESCE((SELECT COUNT(*) > 0 FROM "${seq.table_name}"), false));\n`
      }
    }

    dump += `\nCOMMIT;\n\n`
    dump += `SET session_replication_role = 'origin';\n`
    return dump
  } finally {
    client.release()
  }
}

export async function cleanOldBackups(dbBackupFolderId: string, maxDays: number = 7): Promise<number> {
  try {
    const files = await withDriveRetry(async (drive) => {
      const listRes = await drive.files.list({
        q: `'${dbBackupFolderId}' in parents and trashed = false and name contains '${BACKUP_FILE_PREFIX}'`,
        orderBy: 'createdTime desc',
        fields: 'files(id, name, createdTime, size)',
        spaces: 'drive',
        supportsAllDrives: true,
        includeItemsFromAllDrives: true
      })
      return listRes.data.files || []
    })

    const now = Date.now()
    const maxAgeMs = maxDays * 24 * 60 * 60 * 1000
    let deletedCount = 0

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const createdTime = file.createdTime ? new Date(file.createdTime).getTime() : 0
      const ageMs = now - createdTime
      if (i >= maxDays || ageMs > maxAgeMs) {
        if (file.id) {
          await deleteDriveFile(file.id)
          deletedCount++
        }
      }
    }

    return deletedCount
  } catch (err: any) {
    logger.error(__filename, 'cleanOldBackups', '', 'Error cleaning old backups', err)
    return 0
  }
}

export async function performDatabaseBackup(): Promise<{
  success: boolean
  fileName: string
  fileId?: string
  sizeBytes?: number
  webViewLink?: string
  cleanedCount: number
}> {
  const sqlDump = await generateDatabaseSqlDump()
  const compressedBuffer = zlib.gzipSync(Buffer.from(sqlDump, 'utf8'))

  const now = new Date()
  const dateStr = now.toISOString().replace(/T/, '_').replace(/:/g, '-').slice(0, 16)
  const fileName = `${BACKUP_FILE_PREFIX}_${dateStr}.sql.gz`

  const dbBackupFolderId = await getOrCreateDbBackupFolder()
  const uploadRes = await uploadFileToDrive(fileName, 'application/gzip', compressedBuffer, dbBackupFolderId)
  const cleanedCount = await cleanOldBackups(dbBackupFolderId, 7)

  return {
    success: true,
    fileName: uploadRes.fileName,
    fileId: uploadRes.fileId,
    sizeBytes: compressedBuffer.length,
    webViewLink: uploadRes.webViewLink,
    cleanedCount
  }
}

export async function listDbBackups(): Promise<
  Array<{
    id: string
    name: string
    createdTime: string
    sizeBytes: number
    webViewLink?: string
  }>
> {
  const dbBackupFolderId = await getOrCreateDbBackupFolder()

  const files = await withDriveRetry(async (drive) => {
    const listRes = await drive.files.list({
      q: `'${dbBackupFolderId}' in parents and trashed = false and name contains '${BACKUP_FILE_PREFIX}'`,
      orderBy: 'createdTime desc',
      fields: 'files(id, name, createdTime, size, webViewLink)',
      spaces: 'drive',
      supportsAllDrives: true,
      includeItemsFromAllDrives: true
    })
    return listRes.data.files || []
  })

  return files.map((f) => ({
    id: f.id || '',
    name: f.name || '',
    createdTime: f.createdTime || '',
    sizeBytes: f.size ? parseInt(f.size, 10) : 0,
    webViewLink: f.webViewLink || undefined
  }))
}

export async function restoreDatabaseFromBackup(fileId: string): Promise<{
  success: boolean
  message: string
  bytesRestored: number
}> {
  const buffer = await getDriveFileBuffer(fileId)
  if (!buffer || buffer.length === 0) {
    throw new Error('Downloaded backup file is empty')
  }

  let sqlContent: string
  try {
    if (buffer[0] === 0x1f && buffer[1] === 0x8b) {
      sqlContent = zlib.gunzipSync(buffer).toString('utf8')
    } else {
      sqlContent = buffer.toString('utf8')
    }
  } catch (err: any) {
    throw new Error(`Failed to decompress backup archive: ${err?.message || err}`)
  }

  const client = await pool.connect()
  try {
    // Ensure legacy dumps (without TRUNCATE) also restore soft-deleted/modified rows cleanly
    if (!sqlContent.includes('TRUNCATE TABLE')) {
      const tablesRes = await client.query(`
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
          AND tablename NOT IN ('SequelizeMeta', 'app_setting')
        ORDER BY tablename ASC;
      `)
      const targets = tablesRes.rows.map((r: any) => `"${r.tablename}"`).join(', ')
      if (targets) {
        await client.query(`SET session_replication_role = 'replica'; TRUNCATE TABLE ${targets} RESTART IDENTITY CASCADE; SET session_replication_role = 'origin';`)
      }
    }

    await client.query(sqlContent)
    return {
      success: true,
      message: 'Database restore executed successfully!',
      bytesRestored: sqlContent.length
    }
  } finally {
    client.release()
  }
}
