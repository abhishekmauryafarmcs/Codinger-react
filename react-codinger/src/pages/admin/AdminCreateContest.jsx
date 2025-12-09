import { useNavigate, Link } from 'react-router-dom'
import React, { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
import * as XLSX from 'xlsx'

export default function AdminCreateContest() {
  const navigate = useNavigate()
  
  const [formData, setFormData] = useState({
    title: 'Coding Challenge #1',
    description: 'Welcome to our first coding challenge! Test your skills with algorithmic problems.',
    start_time: '',
    end_time: '',
    type: 'private',
    allowed_tab_switches: 0,
    prevent_copy_paste: false,
    prevent_right_click: false,
    max_submissions: 0,
    selected_problems: [],
    enrollment_file: null
  })
  
  const [errors, setErrors] = useState([])
  const [success, setSuccess] = useState(false)
  const [allProblems, setAllProblems] = useState([])
  
  const [currentPage] = useState('create_contest')
  const [activeTab, setActiveTab] = useState('details')

  const toUTCISOString = (value) => {
    if (!value) return null
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return null
    return date.toISOString()
  }
  useEffect(() => {
    const loadProblems = async () => {
      const { data } = await supabase
        .from('problems')
        .select('id,title,description,points')
        .order('created_at', { ascending: false })
      setAllProblems(data || [])
    }
    loadProblems()
  }, [])
  
  const getNavLinkClass = (page) => {
    return currentPage === page ? 'nav-link active' : 'nav-link'
  }
  
  const handleInputChange = (e) => {
    const { name, value, type, checked, files } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'file' ? (files && files[0] ? files[0] : null) : value
    }))
  }
  
  const handleProblemSelection = (problemId) => {
    setFormData(prev => ({
      ...prev,
      selected_problems: prev.selected_problems.includes(problemId)
        ? prev.selected_problems.filter(id => id !== problemId)
        : [...prev.selected_problems, problemId]
    }))
  }
  
  const handleTabNavigation = (tabName) => {
    setActiveTab(tabName)
  }
  
  const handleNextTab = (nextTab) => {
    setActiveTab(nextTab)
  }
  
  const handlePrevTab = (prevTab) => {
    setActiveTab(prevTab)
  }
  
  const handleSubmit = (e) => {
    e.preventDefault()
    setErrors([])
    setSuccess(false)
    
    // Enhanced Validation - Exact match to PHP model
    const newErrors = []
    
    if (!formData.title || formData.title.length < 5) {
      newErrors.push("Title must be at least 5 characters long")
    }
    
    if (!formData.description || formData.description.length < 20) {
      newErrors.push("Description must be at least 20 characters long")
    }
    
    if (!formData.start_time) {
      newErrors.push("Start time is required")
    }
    
    if (!formData.end_time) {
      newErrors.push("End time is required")
    }
    
    if (formData.enrollment_file) {
      const fileName = formData.enrollment_file.name
      const fileExtension = fileName.split('.').pop().toLowerCase()
      if (!['csv', 'xlsx', 'txt'].includes(fileExtension)) {
        newErrors.push("Only CSV (.csv), Excel (.xlsx) or text (.txt) files are allowed")
      }
    }
    
    if (formData.allowed_tab_switches < 0 || formData.allowed_tab_switches > 100) {
      newErrors.push("Number of allowed tab switches must be between 0 and 100")
    }
    
    if (formData.max_submissions < 0 || formData.max_submissions > 100) {
      newErrors.push("Maximum submissions must be between 0 and 100")
    }
    
    // Validate dates
    if (formData.start_time && formData.end_time) {
      const start = new Date(formData.start_time)
      const end = new Date(formData.end_time)
      const now = new Date()
      
      if (start < now) {
        newErrors.push("Start time must be in the future")
      }
      
      if (end <= start) {
        newErrors.push("End time must be after start time")
      }
    }
    
    if (newErrors.length > 0) {
      setErrors(newErrors)
      return
    }
    
    // Process enrollment file and create contest - matching PHP logic
    processEnrollmentFileAndCreateContest()
  }
  
  const processEnrollmentFileAndCreateContest = async () => {
    try {
      const { data: adminUser } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'admin')
        .order('id', { ascending: true })
        .limit(1)
      const createdBy = adminUser && adminUser.length > 0 ? adminUser[0].id : null

      const { data: contestData, error } = await supabase
        .from('contests')
        .insert([{
          title: formData.title,
          description: formData.description,
          start_time: toUTCISOString(formData.start_time),
          end_time: toUTCISOString(formData.end_time),
          type: formData.type,
          allowed_tab_switches: formData.allowed_tab_switches,
          prevent_copy_paste: formData.prevent_copy_paste,
          prevent_right_click: formData.prevent_right_click,
          max_submissions: formData.max_submissions,
          created_by: createdBy
        }])
        .select()
      if (error) throw error

      const contestId = contestData[0].id
      if (formData.selected_problems.length > 0) {
        const rows = formData.selected_problems.map(pid => ({ contest_id: contestId, problem_id: pid }))
        const { error: cpErr } = await supabase.from('contest_problems').insert(rows)
        if (cpErr) throw cpErr
      }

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
          setSuccess(`Enrolled ${rows.length} participants`)
        }
      }

      setSuccess(true)
      setTimeout(() => {
        navigate('/admin/contests')
      }, 1000)
    } catch (error) {
      setErrors(["Error creating contest: " + error.message])
    }
  }
  
  const handleLogout = () => {
    navigate('/')
  }
  
  return (
    <>
      <style>{`
        .admin-create-contest .navbar {
          background: #1a1a1a !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .admin-create-contest .navbar-brand img {
          height: 48px;
        }
        .admin-create-contest .navbar .nav-link,
        .admin-create-contest .navbar .navbar-brand,
        .admin-create-contest .navbar .navbar-text {
          color: rgba(255,255,255,0.9) !important;
        }
        .admin-create-contest .navbar .nav-link:hover {
          color: #fff !important;
        }
        .admin-create-contest .navbar .nav-link.active {
          color: #fff !important;
          font-weight: bold;
        }
        .admin-create-contest .form-label {
          font-weight: 600;
          color: #333;
        }
        .admin-create-contest .form-control,
        .admin-create-contest .form-select {
          border: 1px solid #ced4da;
          border-radius: 4px;
        }
        .admin-create-contest .form-control:focus,
        .admin-create-contest .form-select:focus {
          border-color: #80bdff;
          box-shadow: 0 0 0 0.2rem rgba(0,123,255,.25);
        }
        .admin-create-contest .form-check-input:checked {
          background-color: #007bff;
          border-color: #007bff;
        }
        .admin-create-contest .problem-item {
          padding: 10px;
          border: 1px solid #e9ecef;
          border-radius: 4px;
          margin-bottom: 10px;
          background: #f8f9fa;
        }
        .admin-create-contest .problem-item:hover {
          background: #e9ecef;
        }
        .admin-create-contest .problem-title {
          font-weight: 600;
          color: #333;
          margin-bottom: 5px;
        }
        .admin-create-contest .problem-description {
          color: #666;
          font-size: 0.9rem;
          margin-bottom: 5px;
        }
        .admin-create-contest .problem-points {
          color: #007bff;
          font-weight: 600;
        }

        /* Problem card styles matching PHP version */
        .problem-card {
          transition: all 0.3s ease;
          border: 2px solid #ddd;
        }

        .problem-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0,0,0,0.1);
        }

        .problem-card.selected {
          border-color: #28a745;
          background-color: #f8fff9;
        }

        .problem-card .card-title {
          font-size: 1.1rem;
          font-weight: 600;
          margin-bottom: 0.5rem;
        }

        .problem-card .card-text {
          color: #666;
          font-size: 0.9rem;
          margin-bottom: 0.5rem;
        }

        .problem-card .problem-points {
          background-color: #007bff;
          color: white;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 600;
        }
        /* Full width styles from home page */
        .admin-create-contest .container-fluid {
          max-width: 100% !important;
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
        .admin-create-contest .hero-section .container-fluid,
        .admin-create-contest .stats-section .container-fluid,
        .admin-create-contest .why-lnct .container-fluid {
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
      `}</style>
      
      <div className="admin-create-contest">
        <nav className="navbar navbar-expand-lg navbar-dark">
          <div className="container-fluid">
            <a className="navbar-brand" href="/react-codinger">
              <img src="/react-codinger/images/LNCT-Logo.png" alt="LNCT Logo" />
            </a>
            <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
              <span className="navbar-toggler-icon"></span>
            </button>
            <div className="collapse navbar-collapse" id="navbarNav">
              <ul className="navbar-nav ms-auto">
                <li className="nav-item">
                  <Link className={getNavLinkClass('index')} to="/admin">Dashboard</Link>
                </li>
                <li className="nav-item">
                  <Link className={getNavLinkClass('manage_contests')} to="/admin/contests">Manage Contests</Link>
                </li>
                <li className="nav-item">
                  <Link className={getNavLinkClass('create_contest')} to="/admin/contests/create">Create Contest</Link>
                </li>
                <li className="nav-item">
                  <Link className={getNavLinkClass('manage_problems')} to="/admin/problems">Manage Problems</Link>
                </li>
                <li className="nav-item">
                  <Link className={getNavLinkClass('students')} to="/admin/students">Manage Students</Link>
                </li>
                <li className="nav-item">
                  <span className="nav-link">Welcome, Administrator</span>
                </li>
                <li className="nav-item">
                  <Link className="nav-link" to="/" onClick={handleLogout}>Logout</Link>
                </li>
              </ul>
            </div>
          </div>
        </nav>

        <div className="container-fluid py-4">
          <h1 className="mb-4">Create New Contest</h1>
          
          {errors.length > 0 && (
            <div className="alert alert-danger alert-dismissible fade show" role="alert">
              {errors.map((error, index) => (
                <div key={index}>{error}</div>
              ))}
              <button type="button" className="btn-close" onClick={() => setErrors([])}></button>
            </div>
          )}
          
          {success && (
            <div className="alert alert-success alert-dismissible fade show" role="alert">
              Contest created successfully! Redirecting to manage contests...
              <button type="button" className="btn-close" onClick={() => setSuccess(false)}></button>
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            {/* Tabs Navigation */}
            <ul className="nav nav-tabs" id="contestTabs" role="tablist">
              <li className="nav-item" role="presentation">
                <button 
                  className={`nav-link ${activeTab === 'details' ? 'active' : ''}`} 
                  id="details-tab" 
                  type="button" 
                  role="tab" 
                  onClick={() => handleTabNavigation('details')}
                >
                  1. Contest Details
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button 
                  className={`nav-link ${activeTab === 'challenges' ? 'active' : ''}`} 
                  id="challenges-tab" 
                  type="button" 
                  role="tab" 
                  onClick={() => handleTabNavigation('challenges')}
                >
                  2. Challenges
                </button>
              </li>
              <li className="nav-item" role="presentation">
                <button 
                  className={`nav-link ${activeTab === 'settings' ? 'active' : ''}`} 
                  id="settings-tab" 
                  type="button" 
                  role="tab" 
                  onClick={() => handleTabNavigation('settings')}
                >
                  3. Advanced Settings
                </button>
              </li>
            </ul>

            {/* Tab Content */}
            <div className="tab-content" id="contestTabsContent">
              {/* Tab 1: Details */}
              <div className={`tab-pane fade ${activeTab === 'details' ? 'show active' : ''}`} id="details" role="tabpanel">
                <div className="row mt-3">
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label htmlFor="title" className="form-label">Contest Title <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        className="form-control"
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        required
                        minLength="5"
                        maxLength="200"
                      />
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label htmlFor="contest_type" className="form-label">Contest Type <span className="text-danger">*</span></label>
                      <input 
                        type="text" 
                        className="form-control" 
                        id="contest_type_display" 
                        value="Private (By enrollment only)" 
                        disabled 
                      />
                      <input 
                        type="hidden" 
                        name="type" 
                        value="private" 
                      />
                    </div>
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="description" className="form-label">Contest Description <span className="text-danger">*</span></label>
                  <textarea
                    className="form-control"
                    id="description"
                    name="description"
                    rows="4"
                    value={formData.description}
                    onChange={handleInputChange}
                    required
                    minLength="20"
                  />
                </div>

                <div className="row">
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label htmlFor="start_time" className="form-label">Start Time <span className="text-danger">*</span></label>
                      <input
                        type="datetime-local"
                        className="form-control"
                        id="start_time"
                        name="start_time"
                        value={formData.start_time}
                        onChange={handleInputChange}
                        required
                      />
                      <div className="invalid-feedback">
                        Please select a valid future start time
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="mb-3">
                      <label htmlFor="end_time" className="form-label">End Time <span className="text-danger">*</span></label>
                      <input
                        type="datetime-local"
                        className="form-control"
                        id="end_time"
                        name="end_time"
                        value={formData.end_time}
                        onChange={handleInputChange}
                        required
                      />
                      <div className="invalid-feedback">
                        End time must be after start time
                      </div>
                    </div>
                  </div>
                </div>

                <div id="enrollment_file_section" className="mb-3">
                  <label htmlFor="enrollment_file" className="form-label">Enrollment File (.csv, .xlsx, .txt)</label>
                  <input
                    type="file"
                    className="form-control"
                    id="enrollment_file"
                    name="enrollment_file"
                    accept=".csv,.xlsx,.txt"
                    onChange={handleInputChange}
                    required
                  />
                  <div className="form-text">Upload a file containing enrollment numbers (one per line).</div>
                </div>

                <div className="mb-3 text-end">
                  <button type="button" className="btn btn-primary next-tab" onClick={() => handleNextTab('challenges')}>
                    Next: Select Challenges
                  </button>
                </div>
              </div>

              {/* Tab 2: Challenges */}
              <div className={`tab-pane fade ${activeTab === 'challenges' ? 'show active' : ''}`} id="challenges" role="tabpanel">
                <div className="row mt-3">
                  <div className="col-12">
                    <h4>Select Problems</h4>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <p className="mb-0">Choose problems from the existing problem bank to include in this contest.</p>
                      <Link to="/admin/problems" className="btn btn-primary btn-sm">
                        <i className="bi bi-plus-circle"></i> Create New Problem
                      </Link>
                    </div>
                    
                    <div className="alert alert-info mb-4">
                      <h6><i className="bi bi-info-circle"></i> Problem Selection Guide</h6>
                      <ul className="mb-0">
                        <li><strong>Available Problems:</strong> Problems with a white background can be selected for this contest.</li>
                        <li><strong>Selected Problems:</strong> Problems with a green background are selected for this contest.</li>
                      </ul>
                    </div>
                    
                    {allProblems.length === 0 ? (
                      <div className="alert alert-warning">
                        <p>No problems found in the database. Please create problems first.</p>
                        <Link to="/admin/problems" className="btn btn-sm btn-warning">Create Problems</Link>
                      </div>
                    ) : (
                      <div className="row problem-container">
                        {allProblems.map((problem) => (
                          <div className="col-md-6" key={problem.id}>
                            <div 
                              className={`card problem-card ${formData.selected_problems.includes(problem.id) ? 'selected' : ''}`}
                              data-problem-id={problem.id}
                              onClick={() => handleProblemSelection(problem.id)}
                              style={{ cursor: 'pointer', marginBottom: '15px' }}
                            >
                              <div className="card-body">
                                <h5 className="card-title">{problem.title}</h5>
                                <p className="card-text">{problem.description.substring(0, 100)}...</p>
                                <span className="problem-points">{problem.points} pts</span>
                                <input 
                                  type="checkbox" 
                                  name="selected_problems[]" 
                                  value={problem.id} 
                                  className="d-none problem-checkbox"
                                  checked={formData.selected_problems.includes(problem.id)}
                                  onChange={() => handleProblemSelection(problem.id)}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-3 text-end">
                  <button type="button" className="btn btn-secondary prev-tab" onClick={() => handlePrevTab('details')}>
                    Previous: Contest Details
                  </button>
                  <button type="button" className="btn btn-primary next-tab" onClick={() => handleNextTab('settings')}>
                    Next: Advanced Settings
                  </button>
                </div>
              </div>

              {/* Tab 3: Advanced Settings */}
              <div className={`tab-pane fade ${activeTab === 'settings' ? 'show active' : ''}`} id="settings" role="tabpanel">
                <div className="row mt-3">
                  <div className="col-12">
                    <h4>Contest Settings</h4>
                    <div className="card mb-4">
                      <div className="card-header">
                        <h5 className="mb-0">Anti-Cheating Features</h5>
                      </div>
                      <div className="card-body">
                        <div className="mb-3">
                          <label htmlFor="allowed_tab_switches" className="form-label">Number of Allowed Tab Switches</label>
                          <input 
                            type="number" 
                            className="form-control" 
                            id="allowed_tab_switches" 
                            name="allowed_tab_switches" 
                            min="0" 
                            value={formData.allowed_tab_switches}
                            onChange={handleInputChange}
                          />
                          <div className="form-text">Set to 0 to completely prevent tab switching. Set a higher number to allow students a limited number of tab switches.</div>
                        </div>
                        <div className="mb-3">
                          <label htmlFor="max_submissions" className="form-label">Maximum Submissions per Problem</label>
                          <input 
                            type="number" 
                            className="form-control" 
                            id="max_submissions" 
                            name="max_submissions" 
                            min="0" 
                            value={formData.max_submissions}
                            onChange={handleInputChange}
                          />
                          <div className="form-text">Set to 0 for unlimited submissions. Set a specific number to limit how many times a student can submit each problem.</div>
                        </div>
                        <div className="form-check">
                          <input 
                            className="form-check-input" 
                            type="checkbox" 
                            id="prevent_copy_paste" 
                            name="prevent_copy_paste" 
                            checked={formData.prevent_copy_paste}
                            onChange={handleInputChange}
                          />
                          <label className="form-check-label" htmlFor="prevent_copy_paste">
                            Prevent Copy-Paste
                          </label>
                        </div>
                        <div className="form-check">
                          <input 
                            className="form-check-input" 
                            type="checkbox" 
                            id="prevent_right_click" 
                            name="prevent_right_click" 
                            checked={formData.prevent_right_click}
                            onChange={handleInputChange}
                          />
                          <label className="form-check-label" htmlFor="prevent_right_click">
                            Prevent Right Click
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mb-3 text-end">
                  <button type="button" className="btn btn-secondary prev-tab" onClick={() => handlePrevTab('challenges')}>
                    Previous: Select Challenges
                  </button>
                  <button type="submit" name="submit_contest" className="btn btn-success">
                    Create Contest
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
