import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import AdminLayout from '../../components/AdminLayout.jsx';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { 
  Gauge, 
  GraduationCap, 
  Building2, 
  Activity,
  Award
} from 'lucide-react';

export default function Analytics() {
  const { apiRequest } = useAuth();
  const [quality, setQuality] = useState(null);
  const [workloads, setWorkloads] = useState([]);
  const [halls, setHalls] = useState([]);
  const [pressure, setPressure] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalyticsData();
  }, []);

  const loadAnalyticsData = async () => {
    setLoading(true);
    try {
      // 1. Quality score
      const qRes = await apiRequest('/api/analytics/quality-score');
      const qData = await qRes.json();
      setQuality(qData);

      // 2. Faculty workload
      const wRes = await apiRequest('/api/analytics/faculty-workload');
      const wData = await wRes.json();
      setWorkloads(wData);

      // 3. Hall utilization
      const hRes = await apiRequest('/api/analytics/hall-utilization');
      const hData = await hRes.json();
      setHalls(hData);

      // 4. Pressure meter
      const pRes = await apiRequest('/api/analytics/pressure-meter');
      const pData = await pRes.json();
      setPressure(pData);

      setLoading(false);
    } catch (err) {
      console.error('Error loading analytics:', err);
      setLoading(false);
    }
  };

  const getQualityColor = (score) => {
    if (score >= 80) return '#22c55e'; // Green
    if (score >= 50) return '#eab308'; // Yellow
    return '#ef4444'; // Red
  };

  const COLORS = ['#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e', '#10b981'];

  return (
    <AdminLayout breadcrumbs={['Home', 'System Analytics']}>
      
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Compiling system metrics...</div>
      ) : (
        <div>
          {/* Row 1: Quality Gauge + Overview cards */}
          <div className="grid-cols-3" style={{ marginBottom: '2rem' }}>
            
            {/* Quality Dial */}
            <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              <div style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <Award size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
                <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>Quality Index</h3>
              </div>
              
              <div style={{
                position: 'relative',
                width: '130px',
                height: '130px',
                borderRadius: '50%',
                border: `6px solid rgba(255,255,255,0.02)`,
                borderTopColor: getQualityColor(quality?.score || 0),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                marginBottom: '1rem'
              }}>
                <span style={{ fontSize: '2.5rem', fontWeight: 800, color: getQualityColor(quality?.score || 0) }}>
                  {quality?.score}
                </span>
                <span style={{ fontSize: '0.6875rem', color: 'hsl(var(--text-muted))' }}>SCORE / 100</span>
              </div>
              <strong style={{ fontSize: '1rem', color: getQualityColor(quality?.score || 0) }}>
                {quality?.score >= 80 ? 'Excellent Timetable' : quality?.score >= 50 ? 'Stable Schedule' : 'Action Required'}
              </strong>
            </div>

            {/* Overload Diagnostics */}
            <div className="glass-panel" style={{ padding: '1.75rem', gridColumn: 'span 2' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <Activity size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
                <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>Overload Alerts</h3>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div className="glass-card" style={{ padding: '1.25rem', backgroundColor: 'rgba(239, 68, 68, 0.02)', border: '1px solid rgba(239, 68, 68, 0.1)' }}>
                  <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', display: 'block', textTransform: 'uppercase' }}>Overloaded Faculty</span>
                  <strong style={{ fontSize: '1.75rem', color: '#ef4444', display: 'block', margin: '0.25rem 0' }}>
                    {workloads.filter(w => w.workload >= 6).length}
                  </strong>
                  <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>Assigned to &ge; 6 examinations.</span>
                </div>

                <div className="glass-card" style={{ padding: '1.25rem', backgroundColor: 'rgba(245, 158, 11, 0.02)', border: '1px solid rgba(245, 158, 11, 0.1)' }}>
                  <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', display: 'block', textTransform: 'uppercase' }}>Overcrowded Halls</span>
                  <strong style={{ fontSize: '1.75rem', color: '#f59e0b', display: 'block', margin: '0.25rem 0' }}>
                    {halls.filter(h => h.utilization > 85).length}
                  </strong>
                  <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>Occupancy index &gt; 85% capacity.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Charts (Faculty workload & Hall utilization) */}
          <div className="grid-cols-2" style={{ marginBottom: '2rem' }}>
            
            {/* Faculty Workload Chart */}
            <div className="glass-panel" style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <GraduationCap size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
                <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>Faculty Workload Distribution</h3>
              </div>
              
              <div style={{ width: '100%', height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={workloads.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="name" stroke="hsl(var(--text-muted))" fontSize={10} tickLine={false} />
                    <YAxis stroke="hsl(var(--text-muted))" fontSize={10} tickLine={false} allowDecimals={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--bg-tertiary))', borderColor: 'hsl(var(--border-color))', color: 'white', borderRadius: '8px' }}
                      itemStyle={{ color: 'hsl(var(--accent-cyan))' }}
                    />
                    <Bar dataKey="workload" fill="url(#blueGrad)" radius={[4, 4, 0, 0]} name="Assigned Exams">
                      {workloads.slice(0, 8).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.workload >= 6 ? '#ef4444' : entry.workload >= 3 ? '#fbbf24' : '#06b6d4'} />
                      ))}
                    </Bar>
                    <defs>
                      <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.2}/>
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Hall Utilization Chart */}
            <div className="glass-panel" style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <Building2 size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
                <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>Hall Utilization Ratios (%)</h3>
              </div>

              <div style={{ width: '100%', height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={halls}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="hallNumber" stroke="hsl(var(--text-muted))" fontSize={10} tickLine={false} />
                    <YAxis stroke="hsl(var(--text-muted))" fontSize={10} tickLine={false} unit="%" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--bg-tertiary))', borderColor: 'hsl(var(--border-color))', color: 'white', borderRadius: '8px' }}
                    />
                    <Bar dataKey="utilization" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Utilization %">
                      {halls.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.utilization >= 85 ? '#ef4444' : entry.utilization >= 60 ? '#fbbf24' : '#10b981'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Row 3: Exam Pressure Meter (Density) */}
          <div className="glass-panel" style={{ padding: '1.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <Gauge size={18} style={{ color: 'hsl(var(--accent-cyan))' }} />
              <h3 style={{ fontSize: '1rem', color: 'hsl(var(--text-secondary))', fontWeight: 600 }}>Student Exam Pressure Meter</h3>
            </div>

            {pressure.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'hsl(var(--text-muted))' }}>No exam timetables scheduled to analyze density.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                {pressure.map(p => (
                  <div key={p.batchName} className="glass-card" style={{
                    borderLeft: `4px solid ${p.status === 'RED' ? '#ef4444' : p.status === 'YELLOW' ? '#fbbf24' : '#10b981'}`,
                    padding: '1rem 1.25rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <strong>{p.batchName}</strong>
                      <span className={`badge ${p.status === 'RED' ? 'badge-danger' : p.status === 'YELLOW' ? 'badge-warning' : 'badge-success'}`} style={{ fontSize: '0.625rem' }}>
                        {p.status === 'RED' ? 'High Density' : p.status === 'YELLOW' ? 'Moderate' : 'Low'}
                      </span>
                    </div>

                    <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8125rem' }}>
                      <span style={{ color: 'hsl(var(--text-secondary))' }}>Max exams in 3-day span:</span>
                      <strong style={{ fontSize: '1.125rem' }}>{p.maxDensity}</strong>
                    </div>

                    {p.status === 'RED' && (
                      <div style={{ fontSize: '0.75rem', color: '#f87171', marginTop: '0.5rem', padding: '0.375rem 0.5rem', backgroundColor: 'rgba(239, 68, 68, 0.05)', borderRadius: '4px' }}>
                        Clash Group: {p.conflictingExams.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </AdminLayout>
  );
}
