import { useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'

export default function AdminStudents() {
  const navigate = useNavigate()
  
  const [students, setStudents] = useState([])
  useEffect(() => {
    const load = async () => {
      const { data: users } = await supabase
        .from('users')
        .select('id, full_name, enrollment_number, email, mobile_number, college_name, created_at')
        .eq('role', 'student')
        .order('created_at', { ascending: false })
      const { data: subs } = await supabase
        .from('submissions')
        .select('id, user_id, contest_id')
      const subCount = {}
      const contestSet = {}
      (subs || []).forEach(s => {
        subCount[s.user_id] = (subCount[s.user_id] || 0) + 1
        const key = s.user_id
        if (!contestSet[key]) contestSet[key] = new Set()
        if (s.contest_id) contestSet[key].add(s.contest_id)
      })
      const merged = (users || []).map(u => ({
        ...u,
        total_submissions: subCount[u.id] || 0,
        total_contests: contestSet[u.id] ? contestSet[u.id].size : 0
      }))
      setStudents(merged)
    }
    load()
  }, [])
  
  const [contestParticipation] = useState([
    {
      contest_id: 1,
      contest_title: 'Advanced Algorithms Challenge',
      start_time: '2024-01-15 10:00:00',
      end_time: '2024-01-15 12:00:00',
      participant_count: 45,
      participants: 'John Doe|LNCT2023001|LNCT Group of Colleges||Jane Smith|LNCT2023002|LNCT Group of Colleges||Robert Johnson|LNCT2023003|LNCT Group of Colleges'
    },
    {
      contest_id: 2,
      contest_title: 'Data Structures Contest',
      start_time: '2024-01-10 14:00:00',
      end_time: '2024-01-10 16:00:00',
      participant_count: 38,
      participants: 'John Doe|LNCT2023001|LNCT Group of Colleges||Emily Davis|LNCT2023004|LNCT Group of Colleges'
    }
  ])
  
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState('students')
  const [currentPage] = useState('students')
  
  const getNavLinkClass = (page) => {
    return currentPage === page ? 'nav-link active' : 'nav-link'
  }
  
  const handleLogout = () => {
    navigate('/')
  }
  
  const filteredStudents = students.filter(student =>
    student.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.enrollment_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email.toLowerCase().includes(searchTerm.toLowerCase())
  )
  
  const parseParticipants = (participantsString) => {
    if (!participantsString) return []
    return participantsString.split('||').map(participant => {
      const [name, enrollment, college] = participant.split('|')
      return { name, enrollment, college }
    }).filter(p => p.name && p.enrollment)
  }
  
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }
  
  return (
    <>
      <style>{`
        .admin-students .navbar {
          background: #1a1a1a !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .admin-students .navbar-brand img {
          height: 48px;
        }
        .admin-students .navbar .nav-link,
        .admin-students .navbar .navbar-brand,
        .admin-students .navbar .navbar-text {
          color: rgba(255,255,255,0.9) !important;
        }
        .admin-students .navbar .nav-link:hover {
          color: #fff !important;
        }
        .admin-students .navbar .nav-link.active {
          color: #fff !important;
          font-weight: bold;
        }
        .admin-students .stats-card {
          background: #fff;
          padding: 20px;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          margin-bottom: 20px;
          border: 1px solid #e9ecef;
        }
        .admin-students .student-card {
          background: #fff;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          margin-bottom: 15px;
          padding: 15px;
          transition: transform 0.2s;
          border: 1px solid #e9ecef;
        }
        .admin-students .student-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0,0,0,0.1);
        }
        .admin-students .contest-section {
          margin-top: 30px;
          padding: 20px;
          background: #fff;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          border: 1px solid #e9ecef;
        }
        .admin-students .participant-list {
          max-height: 200px;
          overflow-y: auto;
          padding: 10px;
          background: #f8f9fa;
          border-radius: 4px;
          margin-top: 10px;
          border: 1px solid #dee2e6;
        }
        .admin-students .participant-item {
          padding: 8px;
          border-bottom: 1px solid #dee2e6;
        }
        .admin-students .participant-item:last-child {
          border-bottom: none;
        }
        .admin-students .search-box {
          margin-bottom: 20px;
        }
        .admin-students .nav-tabs {
          margin-bottom: 20px;
          border-bottom: 1px solid #dee2e6;
        }
        .admin-students .nav-tabs .nav-link {
          color: #6c757d;
          border: none;
          border-bottom: 2px solid transparent;
        }
        .admin-students .nav-tabs .nav-link.active {
          color: #007bff;
          border-bottom: 2px solid #007bff;
          background: none;
        }
        .admin-students .badge-count {
          background: #6c757d;
          color: white;
          font-size: 0.8rem;
          padding: 0.25rem 0.5rem;
          border-radius: 0.375rem;
        }
        /* Full width styles from home page */
        .admin-students .container-fluid {
          max-width: 100% !important;
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
        .admin-students .hero-section .container-fluid,
        .admin-students .stats-section .container-fluid,
        .admin-students .why-lnct .container-fluid {
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
      `}</style>
      
      <div className="admin-students">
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
          <h1 className="mb-4">Manage Students</h1>
          
          <div className="row mb-4">
            <div className="col-md-3">
              <div className="stats-card text-center">
                <h3>Total Students</h3>
                <p className="display-4">{students.length}</p>
              </div>
            </div>
            <div className="col-md-3">
              <div className="stats-card text-center">
                <h3>Active Contests</h3>
                <p className="display-4">{contestParticipation.length}</p>
              </div>
            </div>
            <div className="col-md-3">
              <div className="stats-card text-center">
                <h3>Total Submissions</h3>
                <p className="display-4">{students.reduce((sum, s) => sum + s.total_submissions, 0)}</p>
              </div>
            </div>
            <div className="col-md-3">
              <div className="stats-card text-center">
                <h3>Avg Participation</h3>
                <p className="display-4">{students.length ? Math.round(students.reduce((sum, s) => sum + s.total_contests, 0) / students.length) : 0}</p>
              </div>
            </div>
          </div>
          
          <ul className="nav nav-tabs">
            <li className="nav-item">
              <a 
                className={`nav-link ${activeTab === 'students' ? 'active' : ''}`}
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  setActiveTab('students')
                }}
              >
                All Students <span className="badge-count">{students.length}</span>
              </a>
            </li>
            <li className="nav-item">
              <a 
                className={`nav-link ${activeTab === 'contests' ? 'active' : ''}`}
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  setActiveTab('contests')
                }}
              >
                Contest Participation <span className="badge-count">{contestParticipation.length}</span>
              </a>
            </li>
          </ul>
          
          {activeTab === 'students' && (
            <div>
              <div className="search-box">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search students by name, enrollment number, or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <div className="row">
                {filteredStudents.map((student) => (
                  <div key={student.id} className="col-md-6 col-lg-4">
                    <div className="student-card">
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <h5 className="mb-0">{student.full_name}</h5>
                        <small className="text-muted">{student.enrollment_number}</small>
                      </div>
                      
                      <p className="text-muted mb-2">
                        <i className="bi bi-envelope"></i> {student.email}<br/>
                        <i className="bi bi-phone"></i> {student.mobile_number}
                      </p>
                      
                      <p className="text-muted mb-3">
                        <i className="bi bi-building"></i> {student.college_name}
                      </p>
                      
                      <div className="d-flex justify-content-between text-muted small mb-2">
                        <span>Submissions: {student.total_submissions}</span>
                        <span>Contests: {student.total_contests}</span>
                      </div>
                      
                      <div className="d-flex gap-2">
                        <button className="btn btn-sm btn-primary">View Profile</button>
                        <button className="btn btn-sm btn-outline-secondary">Edit</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {activeTab === 'contests' && (
            <div className="contest-section">
              <h4 className="mb-4">Contest Participation Statistics</h4>
              
              {contestParticipation.map((contest) => {
                const participants = parseParticipants(contest.participants)
                return (
                  <div key={contest.contest_id} className="mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h5>{contest.contest_title}</h5>
                      <span className="badge bg-primary">{contest.participant_count} participants</span>
                    </div>
                    
                    <div className="text-muted mb-2">
                      <small>
                        Start: {formatDate(contest.start_time)} | 
                        End: {formatDate(contest.end_time)}
                      </small>
                    </div>
                    
                    <div className="participant-list">
                      {participants.map((participant, index) => (
                        <div key={index} className="participant-item">
                          <div className="d-flex justify-content-between">
                            <span><strong>{participant.name}</strong></span>
                            <span className="text-muted">{participant.enrollment}</span>
                          </div>
                          <small className="text-muted">{participant.college}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
