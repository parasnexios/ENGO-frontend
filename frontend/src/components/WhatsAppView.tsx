import React, { useState, useEffect, useCallback, useRef } from 'react'
import { QrCode, Smartphone, Wifi, WifiOff, RefreshCw, LogOut, Send, CheckCircle2, AlertCircle, History, Search } from 'lucide-react'
import { apiService } from '../api'
import { WhatsAppStatus, WhatsAppMessageLog } from '../types'

interface WhatsAppViewProps {
  onUnauthorized?: () => void
}

export const WhatsAppView: React.FC<WhatsAppViewProps> = ({ onUnauthorized }) => {
  const [status, setStatus] = useState<WhatsAppStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Pairing code mode
  const [showPairingCodeInput, setShowPairingCodeInput] = useState(false)
  const [pairPhone, setPairPhone] = useState('')
  const [pairingCode, setPairingCode] = useState<string | null>(null)
  const [requestingCode, setRequestingCode] = useState(false)

  // Send message form
  const [targetNumber, setTargetNumber] = useState('')
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)
  const [sendFeedback, setSendFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Sent messages history
  const [historyLogs, setHistoryLogs] = useState<WhatsAppMessageLog[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historySearch, setHistorySearch] = useState('')
  const [historyStatus, setHistoryStatus] = useState('')
  const [historySource, setHistorySource] = useState('')
  const [historyPage, setHistoryPage] = useState(1)
  const [historyTotalPages, setHistoryTotalPages] = useState(1)
  const [historyTotal, setHistoryTotal] = useState(0)

  const pollingRef = useRef<boolean>(false)

  const fetchHistory = useCallback(
    async (page = historyPage, search = historySearch, statusFilter = historyStatus, sourceFilter = historySource) => {
      setHistoryLoading(true)
      try {
        const res = await apiService.getWhatsAppHistory(
          { page, limit: 15, search, status: statusFilter, source: sourceFilter },
          onUnauthorized
        )
        setHistoryLogs(res.logs || [])
        setHistoryTotal(res.total || 0)
        setHistoryTotalPages(Math.max(1, res.totalPages || 1))
        setHistoryPage(res.page || 1)
      } catch {
        // ignore
      } finally {
        setHistoryLoading(false)
      }
    },
    [historyPage, historySearch, historyStatus, historySource, onUnauthorized]
  )

  const fetchStatus = useCallback(async () => {
    try {
      const data = await apiService.getWhatsAppStatus(onUnauthorized)
      setStatus(data)
      setError(null)
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch WhatsApp status.')
    } finally {
      setLoading(false)
    }
  }, [onUnauthorized])

  useEffect(() => {
    fetchStatus()
    fetchHistory(1, '', '', '')
    return () => {
      pollingRef.current = false
    }
  }, [fetchStatus])

  const startPairingPoll = useCallback(async () => {
    if (pollingRef.current) return
    pollingRef.current = true
    try {
      while (pollingRef.current) {
        const res = await apiService.waitWhatsAppPairing(onUnauthorized)
        setStatus(res)
        if (res.isConnected) {
          setPairingCode(null)
          break
        }
        await new Promise((r) => setTimeout(r, 1500))
      }
    } catch {
      // ignore polling errors
    } finally {
      pollingRef.current = false
    }
  }, [onUnauthorized])

  const handleConnectQr = async () => {
    setError(null)
    setPairingCode(null)
    setConnecting(true)
    try {
      const res = await apiService.connectWhatsApp(onUnauthorized)
      setStatus(res)
      if (!res.isConnected) {
        startPairingPoll()
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to start WhatsApp QR session.')
    } finally {
      setConnecting(false)
    }
  }

  const handleRequestPairingCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pairPhone.trim()) return
    setError(null)
    setRequestingCode(true)
    try {
      const res = await apiService.requestWhatsAppPairingCode(pairPhone.trim(), onUnauthorized)
      setPairingCode(res.pairingCode)
      startPairingPoll()
    } catch (err: any) {
      setError(err?.message || 'Failed to generate pairing code.')
    } finally {
      setRequestingCode(false)
    }
  }

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect this WhatsApp Web session? You will need to scan the QR code again.')) return
    pollingRef.current = false
    setDisconnecting(true)
    setError(null)
    try {
      await apiService.disconnectWhatsApp(onUnauthorized)
      setPairingCode(null)
      await fetchStatus()
    } catch (err: any) {
      setError(err?.message || 'Failed to disconnect WhatsApp.')
    } finally {
      setDisconnecting(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetNumber.trim() || !messageText.trim()) return
    setSending(true)
    setSendFeedback(null)
    try {
      await apiService.sendWhatsAppMessage(targetNumber.trim(), messageText.trim(), onUnauthorized)
      setSendFeedback({ type: 'success', text: `Message sent to ${targetNumber.trim()}` })
      setMessageText('')
      fetchHistory(1, historySearch, historyStatus, historySource)
    } catch (err: any) {
      setSendFeedback({ type: 'error', text: err?.message || 'Failed to send message.' })
      fetchHistory(1, historySearch, historyStatus, historySource)
    } finally {
      setSending(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div className="glass-card" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>WhatsApp Web Scanner & Messaging</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Scan the QR code with WhatsApp on your phone to send event invitations and greetings directly.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {status?.isConnected ? (
            <span className="badge badge-success" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
              <Wifi size={15} /> Connected {status.phoneNumber ? `(${status.phoneNumber})` : ''}
            </span>
          ) : (
            <span className="badge badge-warning" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
              <WifiOff size={15} /> Not Connected
            </span>
          )}
          <button className="btn btn-secondary btn-sm" onClick={fetchStatus} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: '10px',
            color: '#fca5a5',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        {/* Left Card: QR / Connection */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <QrCode size={20} color="#60a5fa" /> Link WhatsApp Device
          </h3>

          {loading ? (
            <p style={{ color: 'var(--text-muted)' }}>Checking WhatsApp session...</p>
          ) : status?.isConnected ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  padding: '20px',
                  borderRadius: '12px',
                  background: 'rgba(34, 197, 94, 0.1)',
                  border: '1px solid rgba(34, 197, 94, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px'
                }}
              >
                <CheckCircle2 size={32} color="#4ade80" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#86efac' }}>WhatsApp Web Active</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                    Linked Number: {status.phoneNumber || 'Active Session'}
                  </div>
                </div>
              </div>

              <button
                className="btn btn-danger"
                onClick={handleDisconnect}
                disabled={disconnecting}
                style={{ alignSelf: 'flex-start' }}
              >
                <LogOut size={16} /> {disconnecting ? 'Disconnecting...' : 'Disconnect WhatsApp'}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {status?.qrCodeUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                  <div style={{ background: '#ffffff', padding: '14px', borderRadius: '12px' }}>
                    <img src={status.qrCodeUrl} alt="WhatsApp QR Code" style={{ width: '240px', height: '240px', display: 'block' }} />
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                    Open WhatsApp on your phone → <strong>Linked Devices</strong> → <strong>Link a Device</strong> → Scan this QR code.
                  </p>
                  <button className="btn btn-secondary btn-sm" onClick={handleConnectQr} disabled={connecting}>
                    <RefreshCw size={14} /> {connecting ? 'Refreshing QR...' : 'Refresh QR Code'}
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Click below to generate a WhatsApp Web QR code and link your account.
                  </p>
                  <button className="btn btn-primary" onClick={handleConnectQr} disabled={connecting} style={{ alignSelf: 'flex-start' }}>
                    <QrCode size={18} /> {connecting ? 'Generating QR...' : 'Generate QR Code'}
                  </button>
                </div>
              )}

              {/* Optional Phone Pairing Code */}
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '14px', marginTop: '4px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowPairingCodeInput((prev) => !prev)}
                >
                  <Smartphone size={14} /> {showPairingCodeInput ? 'Hide Phone Pairing' : 'Link with Phone Number Instead'}
                </button>

                {showPairingCodeInput && (
                  <form onSubmit={handleRequestPairingCode} style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="input-control"
                      placeholder="e.g. 9825986554"
                      value={pairPhone}
                      onChange={(e) => setPairPhone(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn btn-primary btn-sm" disabled={requestingCode}>
                      {requestingCode ? 'Generating...' : 'Get Code'}
                    </button>
                  </form>
                )}

                {pairingCode && (
                  <div
                    style={{
                      marginTop: '12px',
                      padding: '12px 16px',
                      borderRadius: '8px',
                      background: 'rgba(59, 130, 246, 0.12)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                      textAlign: 'center'
                    }}
                  >
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                      Enter this 8-digit code in WhatsApp → Linked Devices → Link with phone number:
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '0.18em', color: '#93c5fd' }}>
                      {pairingCode}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Card: Send Message */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Send size={20} color="#4ade80" /> Send WhatsApp Message
          </h3>

          <form onSubmit={handleSendMessage} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                Mobile Number *
              </label>
              <input
                type="text"
                className="input-control"
                placeholder="e.g. 9825986554 or +91 9825986554"
                value={targetNumber}
                onChange={(e) => setTargetNumber(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                Message *
              </label>
              <textarea
                className="input-control"
                style={{ height: '110px', resize: 'vertical' }}
                placeholder="Type your WhatsApp message..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                required
              />
            </div>

            {sendFeedback && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  background: sendFeedback.type === 'success' ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                  border: `1px solid ${sendFeedback.type === 'success' ? 'rgba(34, 197, 94, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
                  color: sendFeedback.type === 'success' ? '#86efac' : '#fca5a5'
                }}
              >
                {sendFeedback.text}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-success"
              disabled={sending || !status?.isConnected}
              style={{ opacity: sending || !status?.isConnected ? 0.65 : 1, alignSelf: 'flex-start' }}
            >
              <Send size={16} /> {sending ? 'Sending...' : 'Send Message'}
            </button>
            {!status?.isConnected && (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Connect WhatsApp Web by scanning the QR code to enable direct sending.
              </span>
            )}
          </form>
        </div>
      </div>

      {/* Sent Messages History */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <History size={20} color="#a78bfa" /> Sent Messages History ({historyTotal})
          </h3>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => fetchHistory(historyPage, historySearch, historyStatus, historySource)}
            disabled={historyLoading}
          >
            <RefreshCw size={14} /> Refresh History
          </button>
        </div>

        {/* Filters */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="input-control"
              style={{ paddingLeft: '36px' }}
              placeholder="Search by number, name, or message..."
              value={historySearch}
              onChange={(e) => {
                const val = e.target.value
                setHistorySearch(val)
                fetchHistory(1, val, historyStatus, historySource)
              }}
            />
          </div>

          <select
            className="input-control"
            value={historyStatus}
            onChange={(e) => {
              const val = e.target.value
              setHistoryStatus(val)
              fetchHistory(1, historySearch, val, historySource)
            }}
          >
            <option value="">All Statuses</option>
            <option value="SENT">SENT</option>
            <option value="FAILED">FAILED</option>
          </select>

          <select
            className="input-control"
            value={historySource}
            onChange={(e) => {
              const val = e.target.value
              setHistorySource(val)
              fetchHistory(1, historySearch, historyStatus, val)
            }}
          >
            <option value="">All Sources</option>
            <option value="DIRECT">DIRECT</option>
            <option value="BULK">BULK</option>
            <option value="EVENT">EVENT</option>
            <option value="GREETING">GREETING</option>
          </select>
        </div>

        {historyLoading && historyLogs.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>Loading message history...</p>
        ) : historyLogs.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
            No sent WhatsApp messages found yet.
          </p>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Date &amp; Time</th>
                    <th>Recipient</th>
                    <th>Source</th>
                    <th>Message</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {historyLogs.map((log) => (
                    <tr key={log.log_id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {new Date(log.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{log.recipient_name || '-'}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{log.recipient_number}</div>
                      </td>
                      <td>
                        <span className="badge badge-primary">{log.source}</span>
                      </td>
                      <td style={{ maxWidth: '380px', whiteSpace: 'pre-wrap', fontSize: '0.85rem' }}>
                        {log.message}
                      </td>
                      <td>
                        {log.status === 'SENT' ? (
                          <span className="badge badge-success">SENT</span>
                        ) : (
                          <span className="badge badge-danger" title={log.error_message || 'Failed'}>
                            FAILED
                          </span>
                        )}
                        {log.status === 'FAILED' && log.error_message && (
                          <div style={{ fontSize: '0.75rem', color: '#fca5a5', marginTop: '4px' }}>
                            {log.error_message}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {historyTotalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Page {historyPage} of {historyTotalPages}
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={historyPage <= 1 || historyLoading}
                    onClick={() => fetchHistory(historyPage - 1, historySearch, historyStatus, historySource)}
                  >
                    Previous
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={historyPage >= historyTotalPages || historyLoading}
                    onClick={() => fetchHistory(historyPage + 1, historySearch, historyStatus, historySource)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
