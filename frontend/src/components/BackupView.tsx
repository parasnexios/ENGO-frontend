import React, { useState, useEffect, useCallback } from 'react'
import { HardDrive, CloudUpload, RotateCcw, RefreshCw, LogIn, LogOut, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react'
import { apiService } from '../api'
import { GoogleDriveStatus, DbBackupFile } from '../types'

interface BackupViewProps {
  onUnauthorized?: () => void
  onDataRestored?: () => void
}

export const BackupView: React.FC<BackupViewProps> = ({ onUnauthorized, onDataRestored }) => {
  const [driveStatus, setDriveStatus] = useState<GoogleDriveStatus | null>(null)
  const [backups, setBackups] = useState<DbBackupFile[]>([])
  const [loading, setLoading] = useState(true)
  const [backingUp, setBackingUp] = useState(false)
  const [restoringId, setRestoringId] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const status = await apiService.getGoogleDriveStatus(onUnauthorized)
      setDriveStatus(status)
      if (status.oauthValid) {
        const list = await apiService.listDbBackups(onUnauthorized)
        setBackups(Array.isArray(list) ? list : [])
      } else {
        setBackups([])
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to load Google Drive status.' })
    } finally {
      setLoading(false)
    }
  }, [onUnauthorized])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleConnectGoogleDrive = async () => {
    setConnecting(true)
    setFeedback(null)
    try {
      const { authUrl } = await apiService.getGoogleDriveAuthUrl(onUnauthorized)
      const popup = window.open(authUrl, 'engo_gdrive_oauth', 'width=540,height=660')
      if (!popup) {
        window.location.href = authUrl
        return
      }

      const timer = setInterval(async () => {
        if (popup.closed) {
          clearInterval(timer)
          setConnecting(false)
          await loadAll()
        }
      }, 1000)
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to start Google Drive login.' })
      setConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect this Google Drive account? You can login with another email afterwards.')) return
    setFeedback(null)
    try {
      await apiService.disconnectGoogleDrive(onUnauthorized)
      setBackups([])
      await loadAll()
      setFeedback({ type: 'success', text: 'Google Drive account disconnected.' })
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to disconnect Google Drive.' })
    }
  }

  const handleBackupNow = async () => {
    setBackingUp(true)
    setFeedback(null)
    try {
      const res = await apiService.triggerDbBackup(onUnauthorized)
      setFeedback({
        type: 'success',
        text: `Backup uploaded to Google Drive: ${res.fileName} (${((res.sizeBytes || 0) / 1024).toFixed(1)} KB)`
      })
      await loadAll()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Database backup failed.' })
    } finally {
      setBackingUp(false)
    }
  }

  const handleRestore = async (file: DbBackupFile) => {
    if (
      !window.confirm(
        `Restore database from "${file.name}"?\n\nThis will insert any missing records from the backup into your PostgreSQL database.`
      )
    ) {
      return
    }
    setRestoringId(file.id)
    setFeedback(null)
    try {
      const res = await apiService.restoreDbBackup(file.id, onUnauthorized)
      setFeedback({
        type: 'success',
        text: `${res.message} (${(res.bytesRestored / 1024).toFixed(1)} KB SQL executed)`
      })
      onDataRestored?.()
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to restore backup.' })
    } finally {
      setRestoringId(null)
    }
  }

  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 KB'
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div className="glass-card" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HardDrive size={22} color="#60a5fa" /> Database Backup &amp; Restore (Google Drive)
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Login with your Google email to save compressed PostgreSQL backups to your Google Drive (<code>engo_db_backup</code> folder) and restore anytime.
          </p>
        </div>

        <button className="btn btn-secondary btn-sm" onClick={loadAll} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {feedback && (
        <div
          style={{
            background: feedback.type === 'success' ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
            border: `1px solid ${feedback.type === 'success' ? 'rgba(34, 197, 94, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
            borderRadius: '10px',
            color: feedback.type === 'success' ? '#86efac' : '#fca5a5',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Google Drive Account Card */}
      <div className="glass-card" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '6px' }}>Google Drive Account</h3>
          {loading ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Checking Google Drive connection...</p>
          ) : driveStatus?.oauthValid ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span className="badge badge-success">
                <CheckCircle2 size={13} /> Connected
              </span>
              <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{driveStatus.connectedEmail || 'Google Account Linked'}</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span className="badge badge-warning" style={{ alignSelf: 'flex-start' }}>
                Not Connected
              </span>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {typeof driveStatus?.oauthError === 'string'
                  ? driveStatus.oauthError
                  : (driveStatus?.oauthError as any)?.message || 'Click "Login with Google Drive" to authorize backups with your email.'}
              </p>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {driveStatus?.oauthValid ? (
            <>
              <button className="btn btn-primary" onClick={handleBackupNow} disabled={backingUp}>
                <CloudUpload size={17} /> {backingUp ? 'Backing up...' : 'Backup Now to Google Drive'}
              </button>
              <button className="btn btn-secondary" onClick={handleDisconnect}>
                <LogOut size={16} /> Disconnect / Switch Email
              </button>
            </>
          ) : (
            <button className="btn btn-primary" onClick={handleConnectGoogleDrive} disabled={connecting || !driveStatus?.hasOAuthClient}>
              <LogIn size={17} /> {connecting ? 'Waiting for Google Login...' : 'Login with Google Drive'}
            </button>
          )}
        </div>
      </div>

      {/* Backups List Card */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Saved Backups in Google Drive ({backups.length})</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Auto-backup runs daily at <strong>2:00 AM IST</strong> when connected. Up to 7 latest backups are retained automatically in your <code>engo_db_backup</code> folder.
            </p>
          </div>
        </div>

        {!driveStatus?.oauthValid ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>
            Connect your Google Drive account above to view and restore backups.
          </p>
        ) : backups.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>
            No backups found yet. Click <strong>Backup Now to Google Drive</strong> to create your first backup.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Backup File</th>
                  <th>Created Date &amp; Time</th>
                  <th>Size</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {backups.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 600 }}>{b.name}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {b.createdTime
                        ? new Date(b.createdTime).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : '-'}
                    </td>
                    <td>{formatBytes(b.sizeBytes)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        {b.webViewLink && (
                          <a
                            href={b.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-secondary btn-sm"
                            style={{ textDecoration: 'none' }}
                          >
                            <ExternalLink size={14} /> Drive
                          </a>
                        )}
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={restoringId === b.id}
                          onClick={() => handleRestore(b)}
                        >
                          <RotateCcw size={14} /> {restoringId === b.id ? 'Restoring...' : 'Restore'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
