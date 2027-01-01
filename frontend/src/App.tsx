import React, { useState, useEffect, useCallback } from 'react'
import { ActiveTab, Donor, DonorCategory, NGOEvent, DashboardMetrics, GreetingItem, User } from './types'
import { apiService, authService, getStoredToken, getStoredUser } from './api'
import { LoginPage } from './components/LoginPage'
import { Navbar } from './components/Navbar'
import { DashboardView } from './components/DashboardView'
import { DonorListView } from './components/DonorListView'
import { DonorCategoryView } from './components/DonorCategoryView'
import { GreetingView } from './components/GreetingView'
import { EventView } from './components/EventView'
import { StickerPrintView } from './components/StickerPrintView'
import { WhatsAppView } from './components/WhatsAppView'
import { UsersView } from './components/UsersView'
import { BackupView } from './components/BackupView'
import { AddDonorModal } from './components/AddDonorModal'

export const App: React.FC = () => {
  // ─── Auth State ────────────────────────────────────────────────────────────
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!!getStoredToken())
  const [currentUser, setCurrentUser] = useState<User | null>(getStoredUser())

  // ─── App State ─────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard')
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [donors, setDonors] = useState<Donor[]>([])
  const [donorTotal, setDonorTotal] = useState(0)
  const [donorPage, setDonorPage] = useState(1)
  const [donorTotalPages, setDonorTotalPages] = useState(1)
  const [donorFilters, setDonorFilters] = useState<Record<string, string>>({})
  const [loadingMoreDonors, setLoadingMoreDonors] = useState(false)
  const [categories, setCategories] = useState<DonorCategory[]>([])
  const [events, setEvents] = useState<NGOEvent[]>([])
  const [todaysBirthdays, setTodaysBirthdays] = useState<GreetingItem[]>([])
  const [todaysAnniversaries, setTodaysAnniversaries] = useState<GreetingItem[]>([])
  const [selectedDonorIds, setSelectedDonorIds] = useState<number[]>([])
  const [showAddDonorModal, setShowAddDonorModal] = useState(false)
  const [loadingData, setLoadingData] = useState(false)
  const [dataError, setDataError] = useState<string | null>(null)

  // ─── Unauthorized handler — fires on 401 ──────────────────────────────────
  const handleUnauthorized = useCallback(() => {
    setIsAuthenticated(false)
    setCurrentUser(null)
  }, [])

  // ─── Load all data from real backend ──────────────────────────────────────
  const loadAllData = useCallback(
    async (filters: Record<string, string> = {}) => {
      setLoadingData(true)
      setDataError(null)
      try {
        const [m, d, c, ev, g] = await Promise.all([
          apiService.getDashboardMetrics(handleUnauthorized),
          apiService.getDonors({ ...filters, page: '1', limit: '50' }, handleUnauthorized),
          apiService.getCategories(handleUnauthorized),
          apiService.getEvents(handleUnauthorized),
          apiService.getTodaysGreetings(handleUnauthorized)
        ])
        setMetrics(m)
        setDonors(d.donors)
        setDonorTotal(d.total)
        setDonorPage(d.page)
        setDonorTotalPages(d.totalPages)
        setCategories(c)
        setEvents(ev)
        setTodaysBirthdays(g.birthdays)
        setTodaysAnniversaries(g.anniversaries)
      } catch (err: any) {
        setDataError(err.message || 'Failed to load data from server.')
      } finally {
        setLoadingData(false)
      }
    },
    [handleUnauthorized]
  )

  // Load data once authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadAllData()
    }
  }, [isAuthenticated, loadAllData])

  // ─── Auth Handlers ────────────────────────────────────────────────────────
  const handleLoginSuccess = () => {
    setCurrentUser(getStoredUser())
    setIsAuthenticated(true)
  }

  const handleLogout = async () => {
    try {
      await authService.logout(handleUnauthorized)
    } catch {
      // logout clears token regardless
    }
    setIsAuthenticated(false)
    setCurrentUser(null)
    // Reset all app state
    setMetrics(null)
    setDonors([])
    setCategories([])
    setEvents([])
    setTodaysBirthdays([])
    setTodaysAnniversaries([])
    setSelectedDonorIds([])
    setActiveTab('dashboard')
  }

  // ─── Data Handlers ────────────────────────────────────────────────────────
  const handleSearchDonors = async (filters: Record<string, string>) => {
    try {
      setDonorFilters(filters)
      const res = await apiService.getDonors({ ...filters, page: '1', limit: '50' }, handleUnauthorized)
      setDonors(res.donors)
      setDonorTotal(res.total)
      setDonorPage(res.page)
      setDonorTotalPages(res.totalPages)
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleLoadMoreDonors = useCallback(async () => {
    if (loadingMoreDonors || donorPage >= donorTotalPages) return
    setLoadingMoreDonors(true)
    try {
      const nextPage = donorPage + 1
      const res = await apiService.getDonors(
        { ...donorFilters, page: String(nextPage), limit: '50' },
        handleUnauthorized
      )
      setDonors((prev) => {
        const existingIds = new Set(prev.map((p) => p.donor_id))
        const fresh = res.donors.filter((item) => !existingIds.has(item.donor_id))
        return [...prev, ...fresh]
      })
      setDonorTotal(res.total)
      setDonorPage(res.page)
      setDonorTotalPages(res.totalPages)
    } catch {
      // ignore scroll fetch errors
    } finally {
      setLoadingMoreDonors(false)
    }
  }, [loadingMoreDonors, donorPage, donorTotalPages, donorFilters, handleUnauthorized])

  const handleLoadAllDonors = async () => {
    if (loadingMoreDonors || donors.length >= donorTotal) return
    setLoadingMoreDonors(true)
    try {
      const res = await apiService.getDonors(
        { ...donorFilters, page: '1', limit: String(Math.max(donorTotal, 5000)) },
        handleUnauthorized
      )
      setDonors(res.donors)
      setDonorTotal(res.total)
      setDonorPage(res.page)
      setDonorTotalPages(res.totalPages)
    } catch (err: any) {
      alert(err.message)
    } finally {
      setLoadingMoreDonors(false)
    }
  }

  const handleCreateDonor = async (donorData: Partial<Donor>) => {
    await apiService.createDonor(donorData, handleUnauthorized)
    setShowAddDonorModal(false)
    loadAllData()
  }

  const handleDeleteDonor = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this donor record?')) return
    try {
      await apiService.deleteDonor(id, handleUnauthorized)
      loadAllData()
    } catch (err: any) {
      alert(`Failed to delete donor: ${err.message}`)
    }
  }

  const handleUpdateDonor = async (id: number, donorData: Partial<Donor>) => {
    await apiService.updateDonor(id, donorData, handleUnauthorized)
    loadAllData()
  }

  const handleCreateCategory = async (catData: Partial<DonorCategory>) => {
    try {
      await apiService.createCategory(catData, handleUnauthorized)
      loadAllData()
    } catch (err: any) {
      alert(`Failed to create category: ${err.message}`)
    }
  }

  const handleUpdateCategory = async (id: number, catData: Partial<DonorCategory>) => {
    await apiService.updateCategory(id, catData, handleUnauthorized)
    loadAllData()
  }

  const handleDeleteCategory = async (id: number) => {
    await apiService.deleteCategory(id, handleUnauthorized)
    loadAllData()
  }

  const handleCreateEvent = async (evData: Partial<NGOEvent>) => {
    try {
      await apiService.createEvent(evData, handleUnauthorized)
      loadAllData()
    } catch (err: any) {
      alert(`Failed to create event: ${err.message}`)
    }
  }

  const isAdmin = currentUser?.role?.toUpperCase() === 'ADMIN'
  const selectedDonorsList = donors.filter((d) => selectedDonorIds.includes(d.donor_id))

  // ─── Render ───────────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />
  }

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAddDonor={() => setShowAddDonorModal(true)}
        onOpenAddEvent={() => setActiveTab('events')}
        onLogout={handleLogout}
        currentUser={currentUser}
      />

      <main className="app-main">
        {/* Global data error banner */}
        {dataError && (
          <div
            style={{
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: '10px',
              color: '#ef4444',
              padding: '12px 16px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span>⚠️</span>
            <span>{dataError}</span>
            <button
              onClick={() => loadAllData()}
              style={{
                marginLeft: 'auto',
                background: '#ef4444',
                border: 'none',
                borderRadius: '6px',
                color: '#fff',
                padding: '4px 12px',
                cursor: 'pointer',
                fontSize: '13px'
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading overlay */}
        {loadingData && !metrics && (
          <div style={{ textAlign: 'center', padding: '80px 0', color: '#94a3b8', fontSize: '16px' }}>
            <div style={{ marginBottom: '16px', fontSize: '32px' }}>⏳</div>
            Loading data from server...
          </div>
        )}

        {!loadingData || metrics ? (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                metrics={metrics}
                setActiveTab={setActiveTab}
                onOpenAddDonor={() => setShowAddDonorModal(true)}
                onOpenAddEvent={() => setActiveTab('events')}
                isAdmin={isAdmin}
              />
            )}

            {activeTab === 'donors' && (
              <DonorListView
                donors={donors}
                totalDonors={donorTotal}
                hasMore={donorPage < donorTotalPages}
                loadingMore={loadingMoreDonors}
                onLoadMore={handleLoadMoreDonors}
                onLoadAll={handleLoadAllDonors}
                categories={categories}
                selectedDonorIds={selectedDonorIds}
                setSelectedDonorIds={setSelectedDonorIds}
                onSearch={handleSearchDonors}
                onOpenAddDonor={() => setShowAddDonorModal(true)}
                onDeleteDonor={handleDeleteDonor}
                onEditDonor={handleUpdateDonor}
                onNavigateToStickers={() => setActiveTab('stickers')}
                onNavigateToEvents={() => setActiveTab('events')}
                onNavigateToGreetings={() => setActiveTab('greetings')}
                isAdmin={isAdmin}
              />
            )}

            {activeTab === 'categories' && (
              <DonorCategoryView
                categories={categories}
                onAddCategory={handleCreateCategory}
                onUpdateCategory={handleUpdateCategory}
                onDeleteCategory={handleDeleteCategory}
                isAdmin={isAdmin}
              />
            )}

            {isAdmin && activeTab === 'greetings' && (
              <GreetingView
                birthdays={todaysBirthdays}
                anniversaries={todaysAnniversaries}
                onUnauthorized={handleUnauthorized}
              />
            )}

            {isAdmin && activeTab === 'events' && (
              <EventView
                events={events}
                donors={donors}
                onAddEvent={handleCreateEvent}
                selectedDonorIds={selectedDonorIds}
                onUnauthorized={handleUnauthorized}
              />
            )}

            {isAdmin && activeTab === 'stickers' && (
              <StickerPrintView selectedDonors={selectedDonorsList} allDonors={donors} />
            )}

            {isAdmin && activeTab === 'whatsapp' && <WhatsAppView onUnauthorized={handleUnauthorized} />}

            {isAdmin && activeTab === 'users' && (
              <UsersView currentUser={currentUser} onUnauthorized={handleUnauthorized} />
            )}

            {isAdmin && activeTab === 'backup' && (
              <BackupView onUnauthorized={handleUnauthorized} onDataRestored={() => loadAllData()} />
            )}
          </>
        ) : null}
      </main>

      {showAddDonorModal && (
        <AddDonorModal
          categories={categories}
          donors={donors}
          onClose={() => setShowAddDonorModal(false)}
          onSave={handleCreateDonor}
        />
      )}
    </div>
  )
}

export default App
