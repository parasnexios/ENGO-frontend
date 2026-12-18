import React, { useState, useEffect, useCallback } from 'react'
import { ShieldCheck, UserPlus, Trash2, CheckCircle2, Ban, RefreshCw } from 'lucide-react'
import { apiService } from '../api'
import { User } from '../types'

interface UsersViewProps {
  currentUser: User | null
  onUnauthorized?: () => void
}

export const UsersView: React.FC<UsersViewProps> = ({ currentUser, onUnauthorized }) => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showAddModal, setShowAddModal] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'STAFF' | 'ADMIN'>('STAFF')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await apiService.getUsers(onUnauthorized)
      setUsers(Array.isArray(list) ? list : [])
    } catch (err: any) {
      setError(err?.message || 'Failed to load users.')
    } finally {
      setLoading(false)
    }
  }, [onUnauthorized])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving || !name.trim() || !email.trim() || !password) return
    setFormError(null)
    setSaving(true)
    try {
      await apiService.createUser(
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          is_active: true
        },
        onUnauthorized
      )
      setName('')
      setEmail('')
      setPassword('')
      setRole('STAFF')
      setShowAddModal(false)
      fetchUsers()
    } catch (err: any) {
      setFormError(err?.message || 'Failed to create user.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (user: User) => {
    try {
      await apiService.updateUser(user.user_id, { is_active: !user.is_active }, onUnauthorized)
      fetchUsers()
    } catch (err: any) {
      alert(err?.message || 'Failed to update user status.')
    }
  }

  const handleDeleteUser = async (user: User) => {
    if (!window.confirm(`Delete user "${user.name}" (${user.email})?`)) return
    try {
      await apiService.deleteUser(user.user_id, onUnauthorized)
      fetchUsers()
    } catch (err: any) {
      alert(err?.message || 'Failed to delete user.')
    }
  }

  const getRoleBadge = (userRole: string) => {
    if (userRole === 'ADMIN') {
      return <span className="badge badge-primary">ADMIN (Full Access)</span>
    }
    return <span className="badge badge-warning">DATA ENTRY ONLY</span>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="glass-card" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={22} color="#818cf8" /> Data Entry Users &amp; Access Control
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Create Data Entry accounts for staff. Data Entry users can only add donors/categories and cannot edit, delete, print, or download files.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary btn-sm" onClick={fetchUsers} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <UserPlus size={18} /> Add Data Entry User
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
            padding: '12px 16px'
          }}
        >
          {error}
        </div>
      )}

      <div className="glass-card" style={{ padding: '24px' }}>
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading users...</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Access Role</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = currentUser?.user_id === u.user_id
                  return (
                    <tr key={u.user_id}>
                      <td style={{ fontWeight: 600 }}>{u.name} {isSelf ? '(You)' : ''}</td>
                      <td>{u.email}</td>
                      <td>{getRoleBadge(u.role)}</td>
                      <td>
                        {u.is_active !== false ? (
                          <span className="badge badge-success">
                            <CheckCircle2 size={12} /> Active
                          </span>
                        ) : (
                          <span className="badge badge-danger">
                            <Ban size={12} /> Disabled
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {!isSelf && (
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => handleToggleActive(u)}>
                              {u.is_active !== false ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#ef4444' }}
                              title="Delete user"
                              onClick={() => handleDeleteUser(u)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '20px' }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '480px', padding: '28px', background: '#1e293b' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Create User Account</h3>
            <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {formError && (
                <div
                  style={{
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    borderRadius: '8px',
                    color: '#fca5a5',
                    padding: '10px 14px',
                    fontSize: '0.875rem'
                  }}
                >
                  {formError}
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Full Name *</label>
                <input
                  type="text"
                  required
                  className="input-control"
                  placeholder="e.g. Data Entry Operator"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Email Address *</label>
                <input
                  type="email"
                  required
                  className="input-control"
                  placeholder="e.g. operator@engo.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Password *</label>
                <input
                  type="password"
                  required
                  className="input-control"
                  placeholder="Enter password (e.g. Operator@123)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Access Role *</label>
                <select className="input-control" value={role} onChange={(e) => setRole(e.target.value as 'STAFF' | 'ADMIN')}>
                  <option value="STAFF">Data Entry Only (Add Donors / Categories Only)</option>
                  <option value="ADMIN">Admin (Full Access)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving} style={{ opacity: saving ? 0.7 : 1 }}>
                  {saving ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
