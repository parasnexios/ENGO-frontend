import React, { useState } from 'react'
import { DonorCategory } from '../types'
import { Plus, Briefcase, Stethoscope, Building2, UserCheck, FolderHeart, Edit2, Trash2 } from 'lucide-react'

interface DonorCategoryViewProps {
  categories: DonorCategory[]
  onAddCategory: (cat: Partial<DonorCategory>) => Promise<void> | void
  onUpdateCategory: (id: number, cat: Partial<DonorCategory>) => Promise<void>
  onDeleteCategory: (id: number) => Promise<void>
  isAdmin?: boolean
}

export const DonorCategoryView: React.FC<DonorCategoryViewProps> = ({
  categories,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  isAdmin = true
}) => {
  const [showAddModal, setShowAddModal] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const [editingCategory, setEditingCategory] = useState<DonorCategory | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onAddCategory({ name: name.trim(), description: description.trim() })
    setName('')
    setDescription('')
    setShowAddModal(false)
  }

  const openEditModal = (cat: DonorCategory) => {
    setEditingCategory(cat)
    setEditName(cat.name || '')
    setEditDescription(cat.description || '')
    setEditError(null)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCategory || savingEdit || !editName.trim()) return
    setEditError(null)
    setSavingEdit(true)
    try {
      await onUpdateCategory(editingCategory.category_id, {
        name: editName.trim(),
        description: editDescription.trim()
      })
      setEditingCategory(null)
    } catch (err: any) {
      setEditError(err?.message || 'Failed to update category.')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDelete = async (cat: DonorCategory) => {
    setDeleteError(null)
    if (!window.confirm(`Are you sure you want to delete category "${cat.name}"?`)) return
    try {
      await onDeleteCategory(cat.category_id)
    } catch (err: any) {
      setDeleteError(err?.message || 'Failed to delete category.')
    }
  }

  const getCategoryIcon = (categoryName: string) => {
    const l = categoryName.toLowerCase()
    if (l.includes('doctor') || l.includes('med')) return <Stethoscope size={22} />
    if (l.includes('business')) return <Briefcase size={22} />
    if (l.includes('company') || l.includes('corp')) return <Building2 size={22} />
    if (l.includes('professional')) return <UserCheck size={22} />
    return <FolderHeart size={22} />
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div className="glass-card" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Donor Categories & Profession Types</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Categorize donors by profession (Doctor, Business, Company, Professional, Other).
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} /> Add Custom Category
        </button>
      </div>

      {deleteError && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: '10px',
            color: '#fca5a5',
            padding: '12px 16px',
            fontSize: '0.875rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span>{deleteError}</span>
          <button
            type="button"
            onClick={() => setDeleteError(null)}
            style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Categories Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
        {categories.map((cat) => (
          <div key={cat.category_id} className="glass-card" style={{ padding: '24px', display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8' }}>
              {getCategoryIcon(cat.name)}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{cat.name}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className="badge badge-primary">Active</span>
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Edit category"
                        onClick={() => openEditModal(cat)}
                        style={{ padding: '4px 8px' }}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Delete category"
                        onClick={() => handleDelete(cat)}
                        style={{ padding: '4px 8px', color: '#ef4444' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {cat.description || 'Custom profession category for donors.'}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Modal for Adding New Category */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '480px', padding: '28px', background: '#1e293b' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Add New Donor Category</h3>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chartered Accountant, Teacher, Realtor"
                  className="input-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Description</label>
                <textarea
                  placeholder="Brief description of this category..."
                  className="input-control"
                  style={{ height: '80px', resize: 'vertical' }}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for Editing Category */}
      {editingCategory && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div className="glass-card" style={{ width: '100%', maxWidth: '480px', padding: '28px', background: '#1e293b' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '16px' }}>Edit Donor Category</h3>
            <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {editError && (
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
                  {editError}
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Category Name *</label>
                <input
                  type="text"
                  required
                  className="input-control"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Description</label>
                <textarea
                  placeholder="Brief description of this category..."
                  className="input-control"
                  style={{ height: '80px', resize: 'vertical' }}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingCategory(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit} style={{ opacity: savingEdit ? 0.7 : 1 }}>
                  {savingEdit ? 'Saving...' : 'Update Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
