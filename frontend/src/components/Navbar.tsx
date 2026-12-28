import React, { useState } from 'react'
import { ActiveTab, User } from '../types'
import {
  LayoutDashboard,
  Users,
  Tags,
  Gift,
  Calendar,
  Printer,
  HeartHandshake,
  LogOut,
  UserCheck,
  Menu,
  X,
  Plus,
  QrCode,
  ShieldCheck,
  HardDrive
} from 'lucide-react'

interface NavbarProps {
  activeTab: ActiveTab
  setActiveTab: (tab: ActiveTab) => void
  onOpenAddDonor: () => void
  onOpenAddEvent: () => void
  onLogout: () => void
  currentUser?: User | null
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenAddDonor,
  onOpenAddEvent,
  onLogout,
  currentUser
}) => {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogoutClick = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      onLogout()
    }
  }

  const handleNavClick = (tab: ActiveTab) => {
    setActiveTab(tab)
    setMobileOpen(false)
  }

  const isAdmin = currentUser?.role?.toUpperCase() === 'ADMIN'

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { id: 'donors', label: 'Donors Directory', icon: <Users size={18} /> },
    { id: 'categories', label: 'Categories', icon: <Tags size={18} /> },
    ...(isAdmin
      ? [
          { id: 'greetings' as ActiveTab, label: 'Greetings', icon: <Gift size={18} /> },
          { id: 'events' as ActiveTab, label: 'Events & Camps', icon: <Calendar size={18} /> },
          { id: 'stickers' as ActiveTab, label: 'Stickers & Labels', icon: <Printer size={18} /> },
          { id: 'whatsapp' as ActiveTab, label: 'WhatsApp Web', icon: <QrCode size={18} /> },
          { id: 'users' as ActiveTab, label: 'Data Entry Users', icon: <ShieldCheck size={18} /> },
          { id: 'backup' as ActiveTab, label: 'DB Backup & Restore', icon: <HardDrive size={18} /> }
        ]
      : [])
  ]

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="mobile-topbar no-print">
        <div
          style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
          onClick={() => handleNavClick('dashboard')}
        >
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #0ea5e9 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white'
            }}
          >
            <HeartHandshake size={19} />
          </div>
          <div>
            <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>ENGO</span>{' '}
            <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Software
            </span>
          </div>
        </div>

        <button
          className="btn btn-secondary btn-sm"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation"
          style={{ padding: '8px' }}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Mobile Backdrop */}
      <div
        className={`sidebar-backdrop no-print ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar no-print ${mobileOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '20px 16px', overflowY: 'auto' }}>
          {/* Brand Logo */}
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', padding: '4px 6px' }}
            onClick={() => handleNavClick('dashboard')}
          >
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #3b82f6 0%, #0ea5e9 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
              }}
            >
              <HeartHandshake size={21} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.15rem', fontWeight: 700, lineHeight: 1.2, color: '#f8fafc' }}>
                ENGO{' '}
                <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  Software
                </span>
              </h1>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>Donor & Event Management</p>
            </div>
          </div>

          {/* Quick Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', fontSize: '0.85rem', padding: '9px 14px' }}
              onClick={() => {
                setMobileOpen(false)
                onOpenAddDonor()
              }}
            >
              <Plus size={16} /> Add Donor
            </button>
            {isAdmin && (
              <button
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'center', fontSize: '0.85rem', padding: '8px 14px' }}
                onClick={() => {
                  setMobileOpen(false)
                  onOpenAddEvent()
                }}
              >
                <Plus size={16} /> Event / Camp
              </button>
            )}
          </div>

          <div style={{ height: '1px', background: 'var(--border-color)' }} />

          {/* Navigation Links */}
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--text-dim)',
                padding: '0 10px 6px'
              }}
            >
              Menu
            </span>
            {navItems.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className="btn"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    background: isActive ? 'rgba(59, 130, 246, 0.14)' : 'transparent',
                    color: isActive ? '#60a5fa' : 'var(--text-muted)',
                    border: isActive ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid transparent',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 500
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* User Profile & Logout Footer */}
        <div
          style={{
            padding: '16px',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            background: 'rgba(11, 15, 25, 0.4)'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '8px 10px',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid var(--border-color)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <UserCheck size={16} color="#34d399" style={{ flexShrink: 0 }} />
              <span
                style={{
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  color: '#f8fafc',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {currentUser?.name || 'Admin'}
              </span>
            </div>
            {currentUser?.role && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 600,
                  background: 'rgba(59, 130, 246, 0.18)',
                  color: '#60a5fa',
                  borderRadius: '4px',
                  padding: '2px 6px',
                  textTransform: 'uppercase',
                  flexShrink: 0
                }}
              >
                {currentUser.role}
              </span>
            )}
          </div>

          <button
            id="navbar-logout-btn"
            className="btn btn-secondary btn-sm"
            style={{
              width: '100%',
              justifyContent: 'center',
              color: '#f87171',
              borderColor: 'rgba(239, 68, 68, 0.25)',
              padding: '8px 12px'
            }}
            onClick={handleLogoutClick}
            title="Logout Session"
          >
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  )
}
