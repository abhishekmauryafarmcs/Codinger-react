import { useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'

export default function AdminDashboard() {
  const navigate = useNavigate()
  
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalContests: 0,
    totalSubmissions: 0
  })
  
  const [recentContests, setRecentContests] = useState([])
  
  const [currentPage] = useState('index')
  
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
  
  useEffect(() => {
    const load = async () => {
      const { count: studentsCount } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'student')
      const { count: contestsCount } = await supabase
        .from('contests')
        .select('*', { count: 'exact', head: true })
      const { count: submissionsCount } = await supabase
        .from('submissions')
        .select('*', { count: 'exact', head: true })
      setStats({
        totalStudents: studentsCount || 0,
        totalContests: contestsCount || 0,
        totalSubmissions: submissionsCount || 0
      })
      const { data } = await supabase
        .from('contests')
        .select('id,title,created_by,start_time,end_time')
        .order('start_time', { ascending: false })
        .limit(5)
      setRecentContests(data || [])
    }
    load()
  }, [])

  return (
    <>
      <style>{`
        .admin-dashboard .navbar {
          background: #1a1a1a !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .admin-dashboard .navbar-brand img {
          height: 48px;
        }
        .admin-dashboard .navbar .nav-link,
        .admin-dashboard .navbar .navbar-brand,
        .admin-dashboard .navbar .navbar-text {
          color: rgba(255,255,255,0.9) !important;
        }
        .admin-dashboard .navbar .nav-link:hover {
          color: #fff !important;
        }
        .admin-dashboard .navbar .nav-link.active {
          color: #fff !important;
          font-weight: bold;
        }
        .admin-dashboard .stats-card {
          background: #fff;
          padding: 20px;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          margin-bottom: 20px;
          border: 1px solid #e9ecef;
        }
        .admin-dashboard .activity-item {
          padding: 10px;
          border-bottom: 1px solid #eee;
        }
        .admin-dashboard .activity-item:last-child {
          border-bottom: none;
        }
        .admin-dashboard .contest-title {
          font-weight: bold;
          color: #333;
        }
        .admin-dashboard .creator {
          color: #666;
        }
        .admin-dashboard .time-info {
          color: #666;
        }
        .admin-dashboard .mx-2 {
          margin: 0 8px;
        }
        .admin-dashboard .display-4 {
          font-size: 2.5rem;
          font-weight: 300;
          line-height: 1.2;
          color: #1a1a1a;
          margin-bottom: 0;
        }
        .admin-dashboard .card {
          border: 1px solid #e9ecef;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .admin-dashboard .card-header {
          background-color: #f8f9fa;
          border-bottom: 1px solid #e9ecef;
        }
        .admin-dashboard footer {
          background-color: #fff;
          border-top: 1px solid #e9ecef;
        }
        /* Full width styles from home page */
        .admin-dashboard .container-fluid {
          max-width: 100% !important;
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
        .admin-dashboard .hero-section .container-fluid,
        .admin-dashboard .stats-section .container-fluid,
        .admin-dashboard .why-lnct .container-fluid {
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
      `}</style>
      
      <div className="admin-dashboard">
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
            <h1>Admin Dashboard</h1>
            <div className="btn-group" role="group">
              <Link to="/admin/contests" className="btn btn-outline-primary">Manage Contests</Link>
              <Link to="/admin/contests/create" className="btn btn-primary ms-2">Create Contest</Link>
              <Link to="/admin/problems" className="btn btn-outline-primary ms-2">Manage Problems</Link>
            </div>
          </div>

          {/* Statistics */}
          <div className="row">
            <div className="col-md-4">
              <div className="stats-card">
                <h3>Total Students</h3>
                <p className="display-4">{stats.totalStudents}</p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="stats-card">
                <h3>Total Contests</h3>
                <p className="display-4">{stats.totalContests}</p>
              </div>
            </div>
            <div className="col-md-4">
              <div className="stats-card">
                <h3>Total Submissions</h3>
                <p className="display-4">{stats.totalSubmissions}</p>
              </div>
            </div>
          </div>

          <div className="row mt-4">
            {/* Recent Contests */}
            <div className="col-md-12">
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title mb-0">Recent Contests</h3>
                </div>
                <div className="card-body">
                  {recentContests.length > 0 ? (
                    recentContests.map((contest) => (
                      <div key={contest.id} className="activity-item d-flex align-items-center">
                        <div className="contest-info">
                          <span className="contest-title">{contest.title}</span>
                          <span className="mx-2">|</span>
                          <span className="creator">Created by: {contest.creator_name}</span>
                          <span className="mx-2">|</span>
                          <span className="time-info">
                            Start: {formatDate(contest.start_time)}
                            <span className="mx-2">|</span>
                            End: {formatDate(contest.end_time)}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p>No contests found.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="text-center py-4 bg-white mt-4 border-top">
          <img src="/react-codinger/images/lnct-logo-footer-300x106-1.png" alt="LNCT Footer Logo" style={{height: '40px'}} />
          <div className="mt-2 text-muted" style={{fontSize: '0.95rem'}}>
            © {new Date().getFullYear()} LNCT Group of Colleges. All rights reserved.
          </div>
        </footer>
      </div>
    </>
  )
}
