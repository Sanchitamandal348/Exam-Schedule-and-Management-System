import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Eye, 
  X,
  AlertTriangle
} from 'lucide-react';

export default function FacultyManager() {
  const { apiRequest } = useAuth();
  const [faculty, setFaculty] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal States
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState(null);

  // Form States
  const [formData, setFormData] = useState({
    name: '',
    department: '',
    designation: '',
    email: '',
    phone: '',
    availableDays: [] // array of days
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const departments = ['Computer Science', 'Physics', 'Chemistry', 'Mathematics', 'Electrical Eng', 'Mechanical Eng'];
  const designations = ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Adjunct Faculty'];
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  useEffect(() => {
    loadFaculty();
  }, []);

  const loadFaculty = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/faculty');
      const data = await res.json();
      setFaculty(data);
      setLoading(false);
    } catch (err) {
      console.error('Error loading faculty:', err);
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) {
      loadFaculty();
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest(`/api/faculty/search?query=${searchQuery}`);
      const data = await res.json();
      setFaculty(data);
      setLoading(false);
    } catch (err) {
      console.error('Search error:', err);
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleDayCheckboxChange = (day) => {
    const updatedDays = [...formData.availableDays];
    const index = updatedDays.indexOf(day);
    if (index > -1) {
      updatedDays.splice(index, 1);
    } else {
      updatedDays.push(day);
    }
    setFormData({ ...formData, availableDays: updatedDays });
  };

  const openAddModal = () => {
    setFormData({
      name: '',
      department: departments[0],
      designation: designations[0],
      email: '',
      phone: '',
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
    });
    setFormError('');
    setAddModalOpen(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (formData.availableDays.length === 0) {
      setFormError('Please select at least one available day.');
      return;
    }
    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/api/faculty', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to create faculty record.');

      setAddModalOpen(false);
      loadFaculty();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (fac) => {
    setSelectedFaculty(fac);
    setFormData({
      name: fac.name,
      department: fac.department,
      designation: fac.designation,
      email: fac.email,
      phone: fac.phone,
      availableDays: Array.isArray(fac.available_days) ? fac.available_days : []
    });
    setFormError('');
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (formData.availableDays.length === 0) {
      setFormError('Please select at least one available day.');
      return;
    }
    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest(`/api/faculty/${selectedFaculty.id}`, {
        method: 'PUT',
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to update faculty details.');

      setEditModalOpen(false);
      loadFaculty();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteModal = (fac) => {
    setSelectedFaculty(fac);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    setSubmitting(true);
    try {
      const res = await apiRequest(`/api/faculty/${selectedFaculty.id}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Deletion failed.');
      setDeleteModalOpen(false);
      loadFaculty();
    } catch (err) {
      console.error(err);
      alert('Error deleting faculty.');
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = async (fac) => {
    setSelectedFaculty(fac);
    setViewModalOpen(true);
    try {
      const res = await apiRequest(`/api/faculty/${fac.id}`);
      const data = await res.json();
      setSelectedFaculty(data); // update with assigned exams info
    } catch (err) {
      console.error('Error fetching complete faculty info:', err);
    }
  };

  return (
    <AdminLayout breadcrumbs={['Home', 'Faculty Management']}>
      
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
              placeholder="Search faculty name or ID..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary">Search</button>
        </form>

        {/* Add Button */}
        <button onClick={openAddModal} className="btn btn-primary">
          <Plus size={16} />
          <span>Add Faculty</span>
        </button>
      </div>

      {/* Table listing */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading faculty members...</div>
      ) : faculty.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
          No faculty members found. Click "Add Faculty" to register a new member.
        </div>
      ) : (
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Faculty ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Email</th>
                <th>Available Days</th>
                <th>Workload</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {faculty.map((fac) => (
                <tr key={fac.id}>
                  <td><strong>{fac.id}</strong></td>
                  <td>{fac.name}</td>
                  <td>{fac.department}</td>
                  <td>{fac.designation}</td>
                  <td>{fac.email}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                      {fac.available_days.map(day => (
                        <span key={day} className="badge" style={{ fontSize: '0.625rem', backgroundColor: 'rgba(255,255,255,0.05)', color: 'hsl(var(--text-secondary))', border: '1px solid hsl(var(--border-color))' }}>
                          {day}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${fac.workload >= 6 ? 'badge-danger' : fac.workload >= 3 ? 'badge-warning' : 'badge-success'}`}>
                      {fac.workload} {fac.workload === 1 ? 'Exam' : 'Exams'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                      <button onClick={() => openViewModal(fac)} className="btn btn-secondary btn-ghost" title="View Assigned Exams">
                        <Eye size={16} />
                      </button>
                      <button onClick={() => openEditModal(fac)} className="btn btn-secondary btn-ghost" title="Edit Faculty Profile">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => openDeleteModal(fac)} className="btn btn-secondary btn-ghost" style={{ color: '#f87171' }} title="Delete Faculty">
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

      {/* ADD FACULTY MODAL */}
      {addModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Register Faculty Member</h2>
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
                  <label className="form-label" htmlFor="name">Full Name</label>
                  <input type="text" name="name" id="name" required className="form-input" placeholder="e.g. Dr. Alan Turing" value={formData.name} onChange={handleInputChange} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="department">Department</label>
                    <select name="department" id="department" className="form-input form-select" value={formData.department} onChange={handleInputChange}>
                      {departments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="designation">Designation</label>
                    <select name="designation" id="designation" className="form-input form-select" value={formData.designation} onChange={handleInputChange}>
                      {designations.map(des => <option key={des} value={des}>{des}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="email">Email Address</label>
                    <input type="email" name="email" id="email" required className="form-input" placeholder="e.g. name@university.edu" value={formData.email} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="phone">Phone Number</label>
                    <input type="text" name="phone" id="phone" required className="form-input" placeholder="e.g. 555-0199" value={formData.phone} onChange={handleInputChange} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Available Days for Invigilation</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', padding: '0.5rem 0' }}>
                    {weekDays.map(day => {
                      const checked = formData.availableDays.includes(day);
                      return (
                        <label key={day} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                          <input 
                            type="checkbox" 
                            checked={checked}
                            onChange={() => handleDayCheckboxChange(day)}
                            style={{ width: '16px', height: '16px', accentColor: 'hsl(var(--accent-cyan))' }}
                          />
                          <span>{day}s</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Registering...' : 'Save Faculty'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT FACULTY MODAL */}
      {editModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Edit Faculty Details</h2>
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
                  <label className="form-label" htmlFor="edit-name">Full Name</label>
                  <input type="text" name="name" id="edit-name" required className="form-input" value={formData.name} onChange={handleInputChange} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-department">Department</label>
                    <select name="department" id="edit-department" className="form-input form-select" value={formData.department} onChange={handleInputChange}>
                      {departments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-designation">Designation</label>
                    <select name="designation" id="edit-designation" className="form-input form-select" value={formData.designation} onChange={handleInputChange}>
                      {designations.map(des => <option key={des} value={des}>{des}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-email">Email Address</label>
                    <input type="email" name="email" id="edit-email" required className="form-input" value={formData.email} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-phone">Phone Number</label>
                    <input type="text" name="phone" id="edit-phone" required className="form-input" value={formData.phone} onChange={handleInputChange} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Available Days for Invigilation</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', padding: '0.5rem 0' }}>
                    {weekDays.map(day => {
                      const checked = formData.availableDays.includes(day);
                      return (
                        <label key={day} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                          <input 
                            type="checkbox" 
                            checked={checked}
                            onChange={() => handleDayCheckboxChange(day)}
                            style={{ width: '16px', height: '16px', accentColor: 'hsl(var(--accent-cyan))' }}
                          />
                          <span>{day}s</span>
                        </label>
                      );
                    })}
                  </div>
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

      {/* VIEW DETAILS MODAL */}
      {viewModalOpen && selectedFaculty && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Faculty Profile & Workload</h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => setViewModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(168, 85, 247, 0.1)',
                  color: '#a855f7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  fontWeight: 700
                }}>
                  {selectedFaculty.name.split(' ').map(n => n.charAt(0)).join('').substring(0,2)}
                </div>
                <div>
                  <h3>{selectedFaculty.name}</h3>
                  <span style={{ fontSize: '0.8125rem', color: 'hsl(var(--text-secondary))' }}>
                    {selectedFaculty.designation} • {selectedFaculty.department}
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
                <div>
                  <span style={{ color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '0.25rem' }}>Email Address</span>
                  <strong>{selectedFaculty.email}</strong>
                </div>
                <div>
                  <span style={{ color: 'hsl(var(--text-secondary))', display: 'block', marginBottom: '0.25rem' }}>Phone Number</span>
                  <strong>{selectedFaculty.phone}</strong>
                </div>
              </div>

              <h4 style={{ fontSize: '0.875rem', textTransform: 'uppercase', color: 'hsl(var(--text-secondary))', borderBottom: '1px solid hsl(var(--border-color))', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>
                Assigned Invigilation Schedule
              </h4>
              
              {!selectedFaculty.assigned_exams || selectedFaculty.assigned_exams.length === 0 ? (
                <p style={{ fontSize: '0.875rem', color: 'hsl(var(--text-muted))', textAlign: 'center', padding: '1rem 0' }}>
                  No exams assigned to this faculty member.
                </p>
              ) : (
                <div className="table-container" style={{ margin: 0, border: 'none' }}>
                  <table className="custom-table" style={{ fontSize: '0.8125rem' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '0.5rem' }}>Subject</th>
                        <th style={{ padding: '0.5rem' }}>Date & Time</th>
                        <th style={{ padding: '0.5rem' }}>Hall</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedFaculty.assigned_exams.map(ex => (
                        <tr key={ex.id}>
                          <td style={{ padding: '0.5rem' }}>
                            <strong>{ex.subject_code}</strong>
                            <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{ex.subject_name}</div>
                          </td>
                          <td style={{ padding: '0.5rem' }}>{ex.date} | {ex.time}</td>
                          <td style={{ padding: '0.5rem' }}>{ex.hall_number}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setViewModalOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteModalOpen && selectedFaculty && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header" style={{ borderBottomColor: 'rgba(239, 68, 68, 0.2)' }}>
              <h2 style={{ fontSize: '1.25rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={20} />
                Delete Faculty
              </h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => setDeleteModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to permanently delete faculty member <strong>{selectedFaculty.name}</strong> ({selectedFaculty.id})?</p>
              <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                Note: Any exams currently assigned to this invigilator will show as "None Assigned" until reallocated.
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
