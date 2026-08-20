import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X,
  AlertTriangle,
  CheckCircle2,
  XCircle
} from 'lucide-react';

export default function HallManager() {
  const { apiRequest } = useAuth();
  const [halls, setHalls] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal States
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedHall, setSelectedHall] = useState(null);

  // Form States
  const [formData, setFormData] = useState({
    number: '',
    capacity: '30',
    floor: '1',
    isAvailable: true,
    facilities: ''
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadHalls();
  }, []);

  const loadHalls = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/halls');
      const data = await res.json();
      setHalls(data);
      setLoading(false);
    } catch (err) {
      console.error('Error loading halls:', err);
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery) {
      loadHalls();
      return;
    }
    // Filter locally since halls count is small and local filtering matches the spec
    const filtered = halls.filter(h => h.number.toLowerCase().includes(searchQuery.toLowerCase()) || (h.facilities && h.facilities.toLowerCase().includes(searchQuery.toLowerCase())));
    setHalls(filtered);
  };

  const handleInputChange = (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({
      ...formData,
      [e.target.name]: val
    });
  };

  const openAddModal = () => {
    setFormData({
      number: '',
      capacity: '30',
      floor: '1',
      isAvailable: true,
      facilities: 'CCTV, Projector'
    });
    setFormError('');
    setAddModalOpen(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/api/halls', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to create exam hall.');

      setAddModalOpen(false);
      loadHalls();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (hall) => {
    setSelectedHall(hall);
    setFormData({
      capacity: String(hall.capacity),
      floor: String(hall.floor),
      isAvailable: hall.is_available,
      facilities: hall.facilities || ''
    });
    setFormError('');
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest(`/api/halls/${selectedHall.number}`, {
        method: 'PUT',
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to update exam hall.');

      setEditModalOpen(false);
      loadHalls();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteModal = (hall) => {
    setSelectedHall(hall);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    setSubmitting(true);
    try {
      const res = await apiRequest(`/api/halls/${selectedHall.number}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Deletion failed.');
      setDeleteModalOpen(false);
      loadHalls();
    } catch (err) {
      console.error(err);
      alert('Error deleting hall.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout breadcrumbs={['Home', 'Hall Configuration']}>
      
      {/* Tool panel */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
        marginBottom: '1.5rem'
      }}>
        {/* Search */}
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', flex: 1, maxWidth: '440px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
            <input 
              type="text" 
              className="form-input" 
              style={{ paddingLeft: '2.5rem' }} 
              placeholder="Search hall number or facilities..." 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value) loadHalls();
              }}
            />
          </div>
          <button type="submit" className="btn btn-secondary">Search</button>
        </form>

        {/* Add Button */}
        <button onClick={openAddModal} className="btn btn-primary">
          <Plus size={16} />
          <span>Add Hall</span>
        </button>
      </div>

      {/* Table listing */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading exam halls...</div>
      ) : halls.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
          No exam halls found. Click "Add Hall" to register a classroom layout.
        </div>
      ) : (
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Hall Number</th>
                <th>Capacity</th>
                <th>Floor</th>
                <th>Facilities</th>
                <th>Bookings Count</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {halls.map((hall) => (
                <tr key={hall.number}>
                  <td><strong>{hall.number}</strong></td>
                  <td>{hall.capacity} seats</td>
                  <td>{hall.floor === 0 ? 'Ground' : `${hall.floor}th Floor`}</td>
                  <td>{hall.facilities || <span style={{ color: 'hsl(var(--text-muted))', fontStyle: 'italic' }}>None</span>}</td>
                  <td>
                    <span className="badge badge-info">
                      {hall.bookingsCount} Scheduled
                    </span>
                  </td>
                  <td>
                    {hall.is_available ? (
                      <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <CheckCircle2 size={12} />
                        Active
                      </span>
                    ) : (
                      <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <XCircle size={12} />
                        Maintenance
                      </span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                      <button onClick={() => openEditModal(hall)} className="btn btn-secondary btn-ghost" title="Edit Hall Details">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => openDeleteModal(hall)} className="btn btn-secondary btn-ghost" style={{ color: '#f87171' }} title="Delete Hall">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ADD HALL MODAL */}
      {addModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Register Exam Hall</h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => setAddModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                {formError && (
                  <div style={{ color: '#ef4444', backgroundColor: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.8125rem', marginBottom: '1rem' }}>
                    {formError}
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label" htmlFor="number">Hall Number / Room Label</label>
                  <input type="text" name="number" id="number" required className="form-input" placeholder="e.g. H101" value={formData.number} onChange={handleInputChange} style={{ textTransform: 'uppercase' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="capacity">Seating Capacity (1 - 1000)</label>
                    <input type="number" name="capacity" id="capacity" required className="form-input" min="1" max="1000" value={formData.capacity} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="floor">Floor Level (0 = Ground)</label>
                    <input type="number" name="floor" id="floor" required className="form-input" min="0" max="50" value={formData.floor} onChange={handleInputChange} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="facilities">Available Facilities (Comma-separated)</label>
                  <input type="text" name="facilities" id="facilities" className="form-input" placeholder="e.g. AC, CCTV, Projector" value={formData.facilities} onChange={handleInputChange} />
                </div>

                <div className="form-group" style={{ marginTop: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                    <input 
                      type="checkbox" 
                      name="isAvailable"
                      checked={formData.isAvailable}
                      onChange={handleInputChange}
                      style={{ width: '16px', height: '16px', accentColor: 'hsl(var(--accent-cyan))' }}
                    />
                    <span>Mark as Active and Available for Scheduling</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Registering...' : 'Save Hall'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT HALL MODAL */}
      {editModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Edit Exam Hall Details</h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => setEditModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                {formError && (
                  <div style={{ color: '#ef4444', backgroundColor: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.8125rem', marginBottom: '1rem' }}>
                    {formError}
                  </div>
                )}
                
                <div className="form-group">
                  <label className="form-label">Hall Number</label>
                  <input type="text" className="form-input" value={selectedHall?.number} disabled style={{ opacity: 0.6 }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-capacity">Seating Capacity (1 - 1000)</label>
                    <input type="number" name="capacity" id="edit-capacity" required className="form-input" min="1" max="1000" value={formData.capacity} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-floor">Floor Level (0 = Ground)</label>
                    <input type="number" name="floor" id="edit-floor" required className="form-input" min="0" max="50" value={formData.floor} onChange={handleInputChange} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-facilities">Available Facilities (Comma-separated)</label>
                  <input type="text" name="facilities" id="edit-facilities" className="form-input" value={formData.facilities} onChange={handleInputChange} />
                </div>

                <div className="form-group" style={{ marginTop: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                    <input 
                      type="checkbox" 
                      name="isAvailable"
                      checked={formData.isAvailable}
                      onChange={handleInputChange}
                      style={{ width: '16px', height: '16px', accentColor: 'hsl(var(--accent-cyan))' }}
                    />
                    <span>Mark as Active and Available for Scheduling</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Update Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteModalOpen && selectedHall && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header" style={{ borderBottomColor: 'rgba(239, 68, 68, 0.2)' }}>
              <h2 style={{ fontSize: '1.25rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={20} />
                Delete Exam Hall
              </h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => setDeleteModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to permanently delete exam hall <strong>{selectedHall.number}</strong>?</p>
              <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                Warning: Any active scheduled exams in this hall will have errors unless rescheduled.
              </p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteModalOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm} disabled={submitting}>
                {submitting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

    </AdminLayout>
  );
}
