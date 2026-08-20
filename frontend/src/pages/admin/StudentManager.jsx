import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Eye, 
  ArrowUpDown, 
  X,
  AlertTriangle
} from 'lucide-react';

export default function StudentManager() {
  const { apiRequest } = useAuth();
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState('all');
  const [sortBy, setSortBy] = useState('id');
  const [loading, setLoading] = useState(true);

  // Modal States
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Form States
  const [formData, setFormData] = useState({
    rollNumber: '',
    name: '',
    department: '',
    semester: '1',
    section: 'A',
    email: '',
    phone: '',
    password: ''
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const departments = ['Computer Science', 'Physics', 'Chemistry', 'Mathematics', 'Electrical Eng', 'Mechanical Eng'];
  const semesters = ['1', '2', '3', '4', '5', '6', '7', '8'];

  useEffect(() => {
    loadStudents();
  }, [sortBy]);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`/api/students?sortBy=${sortBy}`);
      const data = await res.json();
      setStudents(data);
      setLoading(false);
    } catch (err) {
      console.error('Error loading students:', err);
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) {
      loadStudents();
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest(`/api/students/search?query=${searchQuery}&field=${searchField}`);
      const data = await res.json();
      setStudents(data);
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
      rollNumber: '',
      name: '',
      department: departments[0],
      semester: '1',
      section: 'A',
      email: '',
      phone: '',
      password: ''
    });
    setFormError('');
    setAddModalOpen(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/api/students', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to create student.');

      setAddModalOpen(false);
      loadStudents();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (student) => {
    setSelectedStudent(student);
    setFormData({
      rollNumber: student.roll_number,
      name: student.name,
      department: student.department,
      semester: student.semester,
      section: student.section,
      email: student.email,
      phone: student.phone,
      password: '' // leave blank for keep original
    });
    setFormError('');
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest(`/api/students/${selectedStudent.id}`, {
        method: 'PUT',
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Failed to update student details.');

      setEditModalOpen(false);
      loadStudents();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteModal = (student) => {
    setSelectedStudent(student);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    setSubmitting(true);
    try {
      const res = await apiRequest(`/api/students/${selectedStudent.id}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Deletion failed.');
      setDeleteModalOpen(false);
      loadStudents();
    } catch (err) {
      console.error(err);
      alert('Error deleting student.');
    } finally {
      setSubmitting(false);
    }
  };

  const openViewModal = (student) => {
    setSelectedStudent(student);
    setViewModalOpen(true);
  };

  return (
    <AdminLayout breadcrumbs={['Home', 'Student Management']}>
      
      {/* Tool panel */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '1.5rem'
      }}>
        {/* Search */}
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', flex: 1, maxWidth: '580px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
            <input 
              type="text" 
              className="form-input" 
              style={{ paddingLeft: '2.5rem' }} 
              placeholder="Search students..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select 
            className="form-input" 
            style={{ width: '130px', paddingRight: '2rem' }}
            value={searchField}
            onChange={(e) => setSearchField(e.target.value)}
          >
            <option value="all">All Fields</option>
            <option value="name">Name</option>
            <option value="rollNumber">Roll No</option>
            <option value="id">Student ID</option>
            <option value="department">Department</option>
          </select>
          <button type="submit" className="btn btn-secondary">Search</button>
        </form>

        {/* Add Button */}
        <button onClick={openAddModal} className="btn btn-primary">
          <Plus size={16} />
          <span>Add Student</span>
        </button>
      </div>

      {/* Sorting Dropdown */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem', color: 'hsl(var(--text-secondary))' }}>
        <ArrowUpDown size={14} />
        <span>Sort By:</span>
        <button 
          onClick={() => setSortBy('name')} 
          style={{ background: 'none', border: 'none', color: sortBy === 'name' ? 'hsl(var(--accent-cyan))' : 'inherit', cursor: 'pointer', fontWeight: sortBy === 'name' ? 600 : 400 }}
        >
          Name
        </button>
        <span>•</span>
        <button 
          onClick={() => setSortBy('rollNumber')} 
          style={{ background: 'none', border: 'none', color: sortBy === 'rollNumber' ? 'hsl(var(--accent-cyan))' : 'inherit', cursor: 'pointer', fontWeight: sortBy === 'rollNumber' ? 600 : 400 }}
        >
          Roll Number
        </button>
        <span>•</span>
        <button 
          onClick={() => setSortBy('department')} 
          style={{ background: 'none', border: 'none', color: sortBy === 'department' ? 'hsl(var(--accent-cyan))' : 'inherit', cursor: 'pointer', fontWeight: sortBy === 'department' ? 600 : 400 }}
        >
          Department
        </button>
        <span>•</span>
        <button 
          onClick={() => setSortBy('semester')} 
          style={{ background: 'none', border: 'none', color: sortBy === 'semester' ? 'hsl(var(--accent-cyan))' : 'inherit', cursor: 'pointer', fontWeight: sortBy === 'semester' ? 600 : 400 }}
        >
          Semester
        </button>
      </div>

      {/* Table listing */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading students records...</div>
      ) : students.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
          No student records found. Click "Add Student" to create a new record.
        </div>
      ) : (
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Roll Number</th>
                <th>Name</th>
                <th>Department</th>
                <th>Semester / Sec</th>
                <th>Email</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td><strong>{student.id}</strong></td>
                  <td>{student.roll_number}</td>
                  <td>{student.name}</td>
                  <td>{student.department}</td>
                  <td>Sem {student.semester} - {student.section}</td>
                  <td>{student.email}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                      <button onClick={() => openViewModal(student)} className="btn btn-secondary btn-ghost" title="View Details">
                        <Eye size={16} />
                      </button>
                      <button onClick={() => openEditModal(student)} className="btn btn-secondary btn-ghost" title="Edit Roster">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => openDeleteModal(student)} className="btn btn-secondary btn-ghost" style={{ color: '#f87171' }} title="Delete Student">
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

      {/* ADD STUDENT MODAL */}
      {addModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Add Student Record</h2>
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
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="rollNumber">Roll Number</label>
                    <input type="text" name="rollNumber" id="rollNumber" required className="form-input" placeholder="e.g. CS26001" value={formData.rollNumber} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="name">Full Name</label>
                    <input type="text" name="name" id="name" required className="form-input" placeholder="e.g. John Doe" value={formData.name} onChange={handleInputChange} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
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
                  <div className="form-group">
                    <label className="form-label" htmlFor="section">Section</label>
                    <input type="text" name="section" id="section" required className="form-input" placeholder="e.g. A" value={formData.section} onChange={handleInputChange} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="email">Email Address</label>
                    <input type="email" name="email" id="email" required className="form-input" placeholder="e.g. email@univ.edu" value={formData.email} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="phone">Phone Number</label>
                    <input type="text" name="phone" id="phone" required className="form-input" placeholder="e.g. 555-0100" value={formData.phone} onChange={handleInputChange} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="password">Password (Optional)</label>
                  <input type="password" name="password" id="password" className="form-input" placeholder="Blank defaults to Roll Number" value={formData.password} onChange={handleInputChange} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT STUDENT MODAL */}
      {editModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Edit Student Details</h2>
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
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-rollNumber">Roll Number</label>
                    <input type="text" name="rollNumber" id="edit-rollNumber" required className="form-input" value={formData.rollNumber} onChange={handleInputChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-name">Full Name</label>
                    <input type="text" name="name" id="edit-name" required className="form-input" value={formData.name} onChange={handleInputChange} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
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
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-section">Section</label>
                    <input type="text" name="section" id="edit-section" required className="form-input" value={formData.section} onChange={handleInputChange} />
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
                  <label className="form-label" htmlFor="edit-password">New Password (Optional)</label>
                  <input type="password" name="password" id="edit-password" className="form-input" placeholder="Leave blank to keep existing password" value={formData.password} onChange={handleInputChange} />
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

      {/* VIEW PROFILE MODAL */}
      {viewModalOpen && selectedStudent && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.25rem' }}>Student Profile Details</h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => setViewModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(6, 182, 212, 0.1)',
                  color: 'hsl(var(--accent-cyan))',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  fontWeight: 700,
                  marginBottom: '0.75rem'
                }}>
                  {selectedStudent.name.charAt(0)}
                </div>
                <h3>{selectedStudent.name}</h3>
                <span className="badge badge-info" style={{ marginTop: '0.5rem' }}>{selectedStudent.id}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', borderBottom: '1px solid hsl(var(--border-color))', paddingBottom: '0.5rem' }}>
                  <span style={{ width: '130px', color: 'hsl(var(--text-secondary))', fontSize: '0.875rem' }}>Roll Number:</span>
                  <span style={{ fontWeight: 600 }}>{selectedStudent.roll_number}</span>
                </div>
                <div style={{ display: 'flex', borderBottom: '1px solid hsl(var(--border-color))', paddingBottom: '0.5rem' }}>
                  <span style={{ width: '130px', color: 'hsl(var(--text-secondary))', fontSize: '0.875rem' }}>Department:</span>
                  <span>{selectedStudent.department}</span>
                </div>
                <div style={{ display: 'flex', borderBottom: '1px solid hsl(var(--border-color))', paddingBottom: '0.5rem' }}>
                  <span style={{ width: '130px', color: 'hsl(var(--text-secondary))', fontSize: '0.875rem' }}>Semester:</span>
                  <span>Semester {selectedStudent.semester}</span>
                </div>
                <div style={{ display: 'flex', borderBottom: '1px solid hsl(var(--border-color))', paddingBottom: '0.5rem' }}>
                  <span style={{ width: '130px', color: 'hsl(var(--text-secondary))', fontSize: '0.875rem' }}>Section:</span>
                  <span>Section {selectedStudent.section}</span>
                </div>
                <div style={{ display: 'flex', borderBottom: '1px solid hsl(var(--border-color))', paddingBottom: '0.5rem' }}>
                  <span style={{ width: '130px', color: 'hsl(var(--text-secondary))', fontSize: '0.875rem' }}>Email:</span>
                  <span>{selectedStudent.email}</span>
                </div>
                <div style={{ display: 'flex' }}>
                  <span style={{ width: '130px', color: 'hsl(var(--text-secondary))', fontSize: '0.875rem' }}>Phone:</span>
                  <span>{selectedStudent.phone}</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setViewModalOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteModalOpen && selectedStudent && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header" style={{ borderBottomColor: 'rgba(239, 68, 68, 0.2)' }}>
              <h2 style={{ fontSize: '1.25rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={20} />
                Delete Record
              </h2>
              <button className="btn btn-secondary btn-ghost" onClick={() => setDeleteModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to permanently delete student <strong>{selectedStudent.name}</strong> ({selectedStudent.roll_number})?</p>
              <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.75rem', marginTop: '0.5rem' }}>
                Warning: This action cannot be undone and will delete their linked login account.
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
