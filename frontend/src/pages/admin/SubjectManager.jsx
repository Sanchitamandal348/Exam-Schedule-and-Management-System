import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X,
  AlertTriangle
} from 'lucide-react';

export default function SubjectManager() {
  const { apiRequest } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal States
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);

  // Form States
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    department: '',
    semester: '1',
    credits: '3',
    durationMins: '180',
    assignedFacultyId: ''
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const departments = ['Computer Science', 'Physics', 'Chemistry', 'Mathematics', 'Electrical Eng', 'Mechanical Eng'];
  const semesters = ['1', '2', '3', '4', '5', '6', '7', '8'];

  useEffect(() => {
    loadSubjects();
    loadFaculty();
  }, []);

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/subjects');
      const data = await res.json();
      setSubjects(data);
      setLoading(false);
    } catch (err) {
      console.error('Error loading subjects:', err);
      setLoading(false);
    }
  };

  const loadFaculty = async () => {
    try {
      const res = await apiRequest('/api/faculty');
      const data = await res.json();
      setFaculty(data);
    } catch (err) {
      console.error('Error loading faculty list:', err);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) {
      loadSubjects();
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest(`/api/subjects/search?query=${searchQuery}`);
      const data = await res.json();
      setSubjects(data);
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

  const openAddModal = () => {
    setFormData({
      code: '',
      name: '',
      department: departments[0],
      semester: '1',
      credits: '3',
      durationMins: '180',
      assignedFacultyId: ''
    });
    setFormError('');
    setAddModalOpen(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/api/subjects', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to add subject.');

      setAddModalOpen(false);
      loadSubjects();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (sub) => {
    setSelectedSubject(sub);
    setFormData({
      name: sub.name,
      department: sub.department,
      semester: sub.semester,
      credits: String(sub.credits),
      durationMins: String(sub.duration_mins),
      assignedFacultyId: sub.assigned_faculty_id || ''
    });
    setFormError('');
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest(`/api/subjects/${selectedSubject.code}`, {
        method: 'PUT',
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to update subject.');

      setEditModalOpen(false);
      loadSubjects();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteModal = (sub) => {
    setSelectedSubject(sub);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    setSubmitting(true);
    try {
      const res = await apiRequest(`/api/subjects/${selectedSubject.code}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Deletion failed.');
      setDeleteModalOpen(false);
      loadSubjects();
    } catch (err) {
      console.error(err);
      alert('Error deleting subject.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout breadcrumbs={['Home', 'Subject Catalog']}>
      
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
              placeholder="Search subject code or title..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary">Search</button>
        </form>

        {/* Add Button */}
        <button onClick={openAddModal} className="btn btn-primary">
          <Plus size={16} />
          <span>Add Subject</span>
        </button>
      </div>

      {/* Table listing */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading subjects catalog...</div>
      ) : subjects.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
          No subjects found. Click "Add Subject" to register a new course syllabus.
        </div>
      ) : (
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Subject Code</th>
                <th>Course Name</th>
                <th>Department</th>
                <th>Semester</th>
                <th>Credits</th>
                <th>Duration (mins)</th>
                <th>Assigned Faculty</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((sub) => (
                <tr key={sub.code}>
                  <td><span className="badge badge-info">{sub.code}</span></td>
                  <td><strong>{sub.name}</strong></td>
                  <td>{sub.department}</td>
                  <td>Semester {sub.semester}</td>
                  <td>{sub.credits}</td>
                  <td>{sub.duration_mins} mins</td>
                  <td>
                    {sub.faculty_name ? (
                      <span>{sub.faculty_name}</span>
                    ) : (
                      <span style={{ color: 'hsl(var(--text-muted))', fontSize: '0.8125rem', fontStyle: 'italic' }}>None Assigned</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                      <button onClick={() => openEditModal(sub)} className="btn btn-secondary btn-ghost" title="Edit Subject Details">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => openDeleteModal(sub)} className="btn btn-secondary btn-ghost" style={{ color: '#f87171' }} title="Delete Subject">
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

      {/* ADD SUBJECT MODAL */}
      {addModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Add Subject Syllabus</h2>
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
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="code">Subject Code</label>
                    <input type="text" name="code" id="code" required className="form-input" placeholder="e.g. CS101" value={formData.code} onChange={handleInputChange} style={{ textTransform: 'uppercase' }} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="name">Course Title</label>
                    <input type="text" name="name" id="name" required className="form-input" placeholder="e.g. Intro to programming" value={formData.name} onChange={handleInputChange} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="department">Department</label>
                    <select name="department" id="department" className="form-input form-select" value={formData.department} onChange={handleInputChange}>
                      {departments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="semester">Semester</label>
                    <select name="semester" id="semester" className="form-input form-select" value={formData.semester} onChange={handleInputChange}>
                      {semesters.map(sem => <option key={sem} value={sem}>Sem {sem}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="credits">Credits (1 - 6)</label>
                    <input type="number" name="credits" id="credits" required className="form-input" min="1" max="6" value={formData.credits} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="durationMins">Exam Duration (minutes)</label>
                    <input type="number" name="durationMins" id="durationMins" required className="form-input" min="30" max="300" value={formData.durationMins} onChange={handleInputChange} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="assignedFacultyId">Primary Faculty Instructor (Optional)</label>
                  <select name="assignedFacultyId" id="assignedFacultyId" className="form-input form-select" value={formData.assignedFacultyId} onChange={handleInputChange}>
                    <option value="">-- Select Instructor --</option>
                    {faculty.map(fac => <option key={fac.id} value={fac.id}>{fac.name} ({fac.department})</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Adding...' : 'Save Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT SUBJECT MODAL */}
      {editModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Edit Subject Details</h2>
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
                  <label className="form-label">Subject Code</label>
                  <input type="text" className="form-input" value={selectedSubject?.code} disabled style={{ opacity: 0.6 }} />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-name">Course Title</label>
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
                    <label className="form-label" htmlFor="edit-semester">Semester</label>
                    <select name="semester" id="edit-semester" className="form-input form-select" value={formData.semester} onChange={handleInputChange}>
                      {semesters.map(sem => <option key={sem} value={sem}>Sem {sem}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-credits">Credits (1 - 6)</label>
                    <input type="number" name="credits" id="edit-credits" required className="form-input" min="1" max="6" value={formData.credits} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-durationMins">Exam Duration (minutes)</label>
                    <input type="number" name="durationMins" id="edit-durationMins" required className="form-input" min="30" max="300" value={formData.durationMins} onChange={handleInputChange} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-assignedFacultyId">Primary Faculty Instructor (Optional)</label>
                  <select name="assignedFacultyId" id="edit-assignedFacultyId" className="form-input form-select" value={formData.assignedFacultyId} onChange={handleInputChange}>
                    <option value="">-- None Assigned --</option>
                    {faculty.map(fac => <option key={fac.id} value={fac.id}>{fac.name} ({fac.department})</option>)}
                  </select>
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
      {deleteModalOpen && selectedSubject && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header" style={{ borderBottomColor: 'rgba(239, 68, 68, 0.2)' }}>
              <h2 style={{ fontSize: '1.25rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={20} />
                Delete Subject
              </h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => setDeleteModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to permanently delete subject syllabus <strong>{selectedSubject.code} - {selectedSubject.name}</strong>?</p>
              <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                Warning: Any scheduled exams referencing this subject will be deleted.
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
