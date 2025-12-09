import { useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'

export default function AdminManageContests() {
  const navigate = useNavigate()
  
  const [contests, setContests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  const [currentPage] = useState('manage_contests')
  const [showDeletedAlert, setShowDeletedAlert] = useState(false)
  const [showErrorAlert, setShowErrorAlert] = useState(false)
  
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
  
  const getNavLinkClass = (page) => {
    return currentPage === page ? 'nav-link active' : 'nav-link'
  }
  
  const handleLogout = () => {
    navigate('/')
  }
  
  const handleCreateContest = () => {
    navigate('/admin/contests/create')
  }
  
  const handleEditContest = (contestId) => {
    navigate(`/admin/contests/${contestId}/edit`)
  }

  const handleViewSubmissions = (contestId) => {
    navigate(`/admin/contest/${contestId}/submissions`)
  }

  const handleViewContest = (contestId) => {
    navigate(`/admin/contests/${contestId}`)
  }
  const handleViewResults = (contestId) => {
    navigate(`/admin/contest/${contestId}/results`)
  }
  
  const handleDeleteContest = async (contestId) => {
    if (!window.confirm('Are you sure you want to delete this contest?')) return
    setShowErrorAlert(false)
    try {
      await supabase.from('contest_problems').delete().eq('contest_id', contestId)
      const { error } = await supabase.from('contests').delete().eq('id', contestId)
      if (error) throw error
      setContests(prev => prev.filter(c => c.id !== contestId))
      setShowDeletedAlert(true)
      setTimeout(() => setShowDeletedAlert(false), 3000)
    } catch (e) {
      setShowErrorAlert(true)
      setTimeout(() => setShowErrorAlert(false), 5000)
    }
  }
  
  useEffect(() => {
    const loadContests = async () => {
      setLoading(true)
      setError('')
      const { data, error: err } = await supabase
        .from('contests')
        .select('*')
        .order('created_at', { ascending: false })
      if (err) {
        setError(err.message)
        setContests([])
        setLoading(false)
        return
      }
      const contestsList = data || []
      const { data: cp } = await supabase
        .from('contest_problems')
        .select('contest_id, problem_id')
      const { data: participants } = await supabase
        .from('contest_participants')
        .select('contest_id, user_id')
      const problemCounts = {};
      (cp || []).forEach(row => {
        problemCounts[row.contest_id] = (problemCounts[row.contest_id] || 0) + 1
      })
      const studentCounts = {};
      (participants || []).forEach(row => {
        studentCounts[row.contest_id] = (studentCounts[row.contest_id] || 0) + 1
      })
      setContests(contestsList.map(c => ({
        ...c,
        registered_students: studentCounts[c.id] || 0,
        problem_count: problemCounts[c.id] || 0,
        creator_name: 'Administrator'
      })))
      setLoading(false)
    }
    loadContests()
  }, [])
  
  return (
    <>
      <style>{`
        .admin-manage-contests .navbar {
          background: #1a1a1a !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .admin-manage-contests .navbar-brand img {
          height: 48px;
        }
        .admin-manage-contests .navbar .nav-link,
        .admin-manage-contests .navbar .navbar-brand,
        .admin-manage-contests .navbar .navbar-text {
          color: rgba(255,255,255,0.9) !important;
        }
        .admin-manage-contests .navbar .nav-link:hover {
          color: #fff !important;
        }
        .admin-manage-contests .navbar .nav-link.active {
          color: #fff !important;
          font-weight: bold;
        }
        .admin-manage-contests .contest-card {
          background: #fff;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          margin-bottom: 20px;
          padding: 20px;
          border: 1px solid #e9ecef;
        }
        .admin-manage-contests .contest-actions {
          display: flex;
          gap: 10px;
        }
        .admin-manage-contests .contest-info {
          display: flex;
          align-items: center;
          gap: 15px;
        }
        .admin-manage-contests .contest-title {
          font-weight: bold;
          color: #333;
          margin: 0;
        }
        .admin-manage-contests .contest-details {
          color: #666;
        }
        .admin-manage-contests .separator {
          color: #ccc;
          margin: 0 8px;
        }
        /* Full width styles from home page */
        .admin-manage-contests .container-fluid {
          max-width: 100% !important;
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
        .admin-manage-contests .hero-section .container-fluid,
        .admin-manage-contests .stats-section .container-fluid,
        .admin-manage-contests .why-lnct .container-fluid {
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
      `}</style>
      
      <div className="admin-manage-contests">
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
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h1>Manage Contests</h1>
            <button className="btn btn-primary" onClick={handleCreateContest}>Create New Contest</button>
          </div>

          {showDeletedAlert && (
            <div className="alert alert-success alert-dismissible fade show" role="alert">
              Contest was successfully deleted.
              <button type="button" className="btn-close" data-bs-dismiss="alert" aria-label="Close" onClick={() => setShowDeletedAlert(false)}></button>
            </div>
          )}
          
          {showErrorAlert && (
            <div className="alert alert-danger alert-dismissible fade show" role="alert">
              Failed to delete contest. The contest may have related data that prevents deletion.
              <a href={`/react-codinger/admin/force-delete-contest?id=${new URLSearchParams(window.location.search).get('id')}`} className="alert-link">Try force delete</a>
              <button type="button" className="btn-close" data-bs-dismiss="alert" aria-label="Close" onClick={() => setShowErrorAlert(false)}></button>
            </div>
          )}

          {loading && (
            <div className="alert alert-secondary">Loading contests...</div>
          )}
          {error && (
            <div className="alert alert-danger">Failed to load contests: {error}</div>
          )}
          {!loading && !error && contests.length > 0 ? (
            contests.map((contest) => (
              <div key={contest.id} className="contest-card">
                <div className="row align-items-center">
                  <div className="col-md-9">
                    <div className="contest-info">
                      <h3 className="contest-title">{contest.title}</h3>
                      <span className="separator">|</span>
                      <span className="contest-details">{contest.creator_name}</span>
                      <span className="separator">|</span>
                      <span className="contest-details">Start: {formatDate(contest.start_time)}</span>
                      <span className="separator">|</span>
                      <span className="contest-details">End: {formatDate(contest.end_time)}</span>
                      <span className="separator">|</span>
                      <span className="contest-details">Students: {contest.registered_students}</span>
                      <span className="separator">|</span>
                      <span className="contest-details">Problems: {contest.problem_count}</span>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="contest-actions justify-content-end">
                      <button className="btn btn-secondary" onClick={() => handleViewContest(contest.id)}>View</button>
                      <button className="btn btn-warning" onClick={() => handleEditContest(contest.id)}>Edit</button>
                      <button className="btn btn-info" onClick={() => handleViewSubmissions(contest.id)}>Submissions</button>
                      <button className="btn btn-danger" onClick={() => handleDeleteContest(contest.id)}>Delete</button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (!loading && !error ? (
            <div className="alert alert-info">No contests found. Create your first contest!</div>
          ) : null)}
        </div>
      </div>
    </>
  )
}
