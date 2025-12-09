import { useNavigate, Link, useParams } from 'react-router-dom'
import React, { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'
import * as XLSX from 'xlsx'

export default function AdminEditContest() {
  const navigate = useNavigate()
  const { id } = useParams()
  const contestId = parseInt(id, 10)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formData, setFormData] = useState({
    title: '', description: '', start_time: '', end_time: '', type: 'private', allowed_tab_switches: 0,
    prevent_copy_paste: false, prevent_right_click: false, max_submissions: 0, selected_problems: [], enrollment_file: null
  })
  const [allProblems, setAllProblems] = useState([])

  const toUTCISOString = (value) => {
    if (!value) return null
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return null
    return date.toISOString()
  }

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const { data: cdata, error: cerr } = await supabase
          .from('contests')
          .select('*')
          .eq('id', contestId)
        if (cerr) throw cerr
        const c = (cdata || [])[0]
        if (!c) throw new Error('Contest not found')
        setFormData(prev => ({
          ...prev,
          title: c.title,
          description: c.description || '',
          start_time: c.start_time ? new Date(c.start_time).toISOString().slice(0,16) : '',
          end_time: c.end_time ? new Date(c.end_time).toISOString().slice(0,16) : '',
          type: c.type || 'private',
          allowed_tab_switches: c.allowed_tab_switches || 0,
          prevent_copy_paste: !!c.prevent_copy_paste,
          prevent_right_click: !!c.prevent_right_click,
          max_submissions: c.max_submissions || 0,
          selected_problems: []
        }))

        const { data: cps } = await supabase
          .from('contest_problems')
          .select('problem_id')
          .eq('contest_id', contestId)
        const selected = (cps || []).map(r => r.problem_id)
        setFormData(prev => ({ ...prev, selected_problems: selected }))

        const { data: p } = await supabase
          .from('problems')
          .select('id,title,points')
          .order('created_at', { ascending: false })
        setAllProblems(p || [])
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    if (!Number.isNaN(contestId)) load()
  }, [contestId])

  const handleInputChange = (e) => {
    const { name, value, type, checked, files } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'file' ? (files && files[0] ? files[0] : null) : value
    }))
  }

  const toggleProblem = (pid) => {
    setFormData(prev => ({
      ...prev,
      selected_problems: prev.selected_problems.includes(pid)
        ? prev.selected_problems.filter(id => id !== pid)
        : [...prev.selected_problems, pid]
    }))
  }

  const save = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      // Update contest details
      const { error: uErr } = await supabase
        .from('contests')
        .update({
          title: formData.title,
          description: formData.description,
          start_time: toUTCISOString(formData.start_time),
          end_time: toUTCISOString(formData.end_time),
          type: formData.type,
          allowed_tab_switches: formData.allowed_tab_switches,
          prevent_copy_paste: formData.prevent_copy_paste,
          prevent_right_click: formData.prevent_right_click,
          max_submissions: formData.max_submissions
        })
        .eq('id', contestId)
      if (uErr) throw uErr

      // Update contest problems (replace set)
      await supabase.from('contest_problems').delete().eq('contest_id', contestId)
      if (formData.selected_problems.length > 0) {
        const rows = formData.selected_problems.map(pid => ({ contest_id: contestId, problem_id: pid }))
        const { error: cpErr } = await supabase.from('contest_problems').insert(rows)
        if (cpErr) throw cpErr
      }

      // Process enrollment file to replace participants
      if (formData.enrollment_file) {
        const ext = (formData.enrollment_file.name.split('.').pop() || '').toLowerCase()
        let enrollments = []
        if (ext === 'xlsx') {
          const buf = await formData.enrollment_file.arrayBuffer()
          const wb = XLSX.read(buf, { type: 'array' })
          const ws = wb.Sheets[wb.SheetNames[0]]
          const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false })
          let idx = 0
          if (rows.length > 0 && Array.isArray(rows[0])) {
            const header = rows[0].map(v => String(v || '').toLowerCase())
            const keys = ['enroll', 'enrollment', 'enrollment_number', 'roll', 'rollno', 'reg', 'registration', 'id']
            const found = header.findIndex(v => keys.some(k => v.includes(k)))
            if (found >= 0) idx = found
          }
          enrollments = rows.slice(1).map(r => {
            const val = r && r[idx] != null ? r[idx] : ''
            return String(val).replace(/^\uFEFF/, '').trim()
          }).filter(Boolean)
        } else {
          const text = (await formData.enrollment_file.text()).replace(/^\uFEFF/, '')
          enrollments = text.split(/\r?\n|,|\s+/).map(t => t.trim()).filter(Boolean)
        }
        const uniqueEnrollments = Array.from(new Set(enrollments))
        if (uniqueEnrollments.length > 0) {
          // Remove existing participants so the new list fully replaces the old one
          await supabase.from('contest_participants').delete().eq('contest_id', contestId)

          const { data: users } = await supabase
            .from('users')
            .select('id,enrollment_number')
            .in('enrollment_number', uniqueEnrollments)
          const foundEnrollments = new Set((users || []).map(u => u.enrollment_number))
          let rows = (users || []).map(u => ({
            contest_id: contestId,
            user_id: u.id,
            enrollment_number: u.enrollment_number
          }))
          const notFound = uniqueEnrollments.filter(e => !foundEnrollments.has(e))
          if (notFound.length > 0) {
            const insertPayload = notFound.map(en => ({ full_name: `Student ${en}`, enrollment_number: en, role: 'student' }))
            const { data: created } = await supabase
              .from('users')
              .insert(insertPayload)
              .select('id,enrollment_number')
            const createdRows = (created || []).map(u => ({ contest_id: contestId, user_id: u.id, enrollment_number: u.enrollment_number }))
            rows = rows.concat(createdRows)
          }
          if (rows.length > 0) {
            await supabase.from('contest_participants').upsert(rows, { onConflict: 'contest_id,user_id' })
          }
          setSuccess(`Updated participants: ${rows.length}`)
        }
      }

      setSuccess('Contest updated successfully')
      setTimeout(() => setSuccess(''), 3000)
    } catch (e) {
      setError(e.message)
      setTimeout(() => setError(''), 5000)
    }
  }

  const handleLogout = () => navigate('/')

  return (
    <>
      <div className="admin-edit-contest">
        <nav className="navbar navbar-expand-lg navbar-dark" style={{ background: '#1a1a1a' }}>
          <div className="container-fluid">
            <a className="navbar-brand" href="/react-codinger">
              <img src="/react-codinger/images/LNCT-Logo.png" alt="LNCT Logo" style={{ height: 48 }} />
            </a>
            <div className="collapse navbar-collapse">
              <ul className="navbar-nav ms-auto">
                <li className="nav-item"><Link className="nav-link" to="/admin">Dashboard</Link></li>
                <li className="nav-item"><Link className="nav-link" to="/admin/contests">Manage Contests</Link></li>
                <li className="nav-item"><span className="nav-link">Welcome, Administrator</span></li>
                <li className="nav-item"><Link className="nav-link" to="/" onClick={handleLogout}>Logout</Link></li>
              </ul>
            </div>
          </div>
        </nav>

        <div className="container-fluid py-4">
          {loading && <div className="alert alert-secondary">Loading...</div>}
          {error && <div className="alert alert-danger">{error}</div>}

          {!loading && !error && (
            <form onSubmit={save}>
              {success && (
                <div className="alert alert-success alert-dismissible fade show" role="alert">
                  {success}
                  <button type="button" className="btn-close" onClick={() => setSuccess('')}></button>
                </div>
              )}
              <div className="row">
                <div className="col-md-8">
                  <div className="card mb-4">
                    <div className="card-header"><strong>Contest Details</strong></div>
                    <div className="card-body">
                      <div className="mb-3">
                        <label className="form-label">Title</label>
                        <input type="text" className="form-control" name="title" value={formData.title} onChange={handleInputChange} />
                      </div>
                      <div className="mb-3">
                        <label className="form-label">Description</label>
                        <textarea className="form-control" name="description" rows="4" value={formData.description} onChange={handleInputChange}></textarea>
                      </div>
                      <div className="row">
                        <div className="col-md-6">
                          <label className="form-label">Start Time</label>
                          <input type="datetime-local" className="form-control" name="start_time" value={formData.start_time} onChange={handleInputChange} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label">End Time</label>
                          <input type="datetime-local" className="form-control" name="end_time" value={formData.end_time} onChange={handleInputChange} />
                        </div>
                      </div>
                      <div className="row mt-3">
                        <div className="col-md-4">
                          <label className="form-label">Type</label>
                          <select className="form-select" name="type" value={formData.type} onChange={handleInputChange}>
                            <option value="private">Private</option>
                            <option value="public">Public</option>
                          </select>
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Allowed Tab Switches</label>
                          <input type="number" className="form-control" name="allowed_tab_switches" value={formData.allowed_tab_switches} onChange={handleInputChange} />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">Max Submissions</label>
                          <input type="number" className="form-control" name="max_submissions" value={formData.max_submissions} onChange={handleInputChange} />
                        </div>
                      </div>
                      <div className="form-check mt-3">
                        <input className="form-check-input" type="checkbox" id="preventCopy" name="prevent_copy_paste" checked={formData.prevent_copy_paste} onChange={handleInputChange} />
                        <label className="form-check-label" htmlFor="preventCopy">Prevent Copy/Paste</label>
                      </div>
                      <div className="form-check">
                        <input className="form-check-input" type="checkbox" id="preventRightClick" name="prevent_right_click" checked={formData.prevent_right_click} onChange={handleInputChange} />
                        <label className="form-check-label" htmlFor="preventRightClick">Prevent Right Click</label>
                      </div>
                    </div>
                  </div>
                  <div className="card mb-4">
                    <div className="card-header"><strong>Problems</strong></div>
                    <div className="card-body">
                      {allProblems.length ? (
                        allProblems.map(p => (
                          <div key={p.id} className="form-check">
                            <input className="form-check-input" type="checkbox" id={`p_${p.id}`} checked={formData.selected_problems.includes(p.id)} onChange={() => toggleProblem(p.id)} />
                            <label className="form-check-label" htmlFor={`p_${p.id}`}>{p.title} <span className="text-muted">({p.points} pts)</span></label>
                          </div>
                        ))
                      ) : <div className="text-muted">No problems available</div>}
                    </div>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="card mb-4">
                    <div className="card-header"><strong>Enroll Participants</strong></div>
                    <div className="card-body">
                      <input type="file" className="form-control" name="enrollment_file" accept=".csv,.txt,.xlsx" onChange={handleInputChange} />
                      <div className="form-text mt-2">Upload CSV/TXT list of enrollment numbers or Excel sheet with an "enrollment" column.</div>
                    </div>
                  </div>
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-primary">Save Changes</button>
                    <Link className="btn btn-secondary" to="/admin/contests">Cancel</Link>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
