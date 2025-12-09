import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../supabaseClient'

export default function StudentDashboard() {
  const navigate = useNavigate()
  const [userProfile, setUserProfile] = useState(null)

  const [stats, setStats] = useState({ total_contests: 0, successful_contests: 0, success_rate: 0 })

  const [activeContests, setActiveContests] = useState([])

  const [upcomingContests, setUpcomingContests] = useState([])

  const [completedContests, setCompletedContests] = useState([])

  useEffect(() => {
    document.body.classList.add('dashboard-page')
    return () => document.body.classList.remove('dashboard-page')
  }, [])

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { navigate('/login'); return }
      
      const user = session.user
      const { data: users } = await supabase
        .from('users')
        .select('id, full_name, enrollment_number, email, mobile_number, college_name, created_at')
        .eq('id', user.id)
        .limit(1)
      const userData = users && users.length ? users[0] : null
      if (!userData) { navigate('/login'); return }
      setUserProfile(userData)

      const { data: parts } = await supabase
        .from('contest_participants')
        .select('contest_id')
        .eq('user_id', user.id)
      const contestIds = (parts || []).map(r => r.contest_id)
      let contests = []
      if (contestIds.length) {
        const { data: c } = await supabase
          .from('contests')
          .select('id,title,description,start_time,end_time,type')
          .in('id', contestIds)
        contests = c || []
      }
      const now = Date.now()
      const act = []
      const upc = []
      const comp = []
      contests.forEach(ct => {
        const startMs = new Date(ct.start_time).getTime()
        const endMs = new Date(ct.end_time).getTime()
        if (startMs <= now && endMs > now) {
          act.push({ ...ct, seconds_remaining: Math.max(0, Math.floor((endMs - now)/1000)) })
        } else if (startMs > now) {
          upc.push({ ...ct, seconds_to_start: Math.max(0, Math.floor((startMs - now)/1000)) })
        } else {
          comp.push(ct)
        }
      })
      setActiveContests(act)
      setUpcomingContests(upc)
      setCompletedContests(comp)
      const total = contests.length
      const successful = comp.length
      const rate = total ? Math.round((successful/total)*100) : 0
      setStats({ total_contests: total, successful_contests: successful, success_rate: rate })
    }
    checkSession()
  }, [navigate])

  useEffect(() => {
    // Countdown timer functionality
    function formatTime(totalSeconds) {
      if (totalSeconds < 0) totalSeconds = 0
      const days = Math.floor(totalSeconds / (3600 * 24))
      const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600)
      const minutes = Math.floor((totalSeconds % 3600) / 60)
      const seconds = Math.floor(totalSeconds % 60)

      let timeString = ''
      if (days > 0) timeString += `${days}d `
      if (hours > 0 || days > 0) timeString += `${hours}h `
      if (minutes > 0 || hours > 0 || days > 0) timeString += `${minutes}m `
      timeString += `${seconds}s`
      return timeString.trim()
    }

    function startCountdown(elementId, totalSeconds, isUpcoming) {
      const countdownElement = document.getElementById(elementId)
      if (!countdownElement) return

      let remainingSeconds = totalSeconds

      const interval = setInterval(() => {
        if (remainingSeconds <= 0) {
          clearInterval(interval)
          countdownElement.textContent = isUpcoming ? "Starting soon!" : "Ended"
          return
        }
        countdownElement.textContent = formatTime(remainingSeconds)
        remainingSeconds--
      }, 1000)
    }

    // Active contest countdowns
    document.querySelectorAll('.countdown-timer[data-seconds-remaining]').forEach(timerEl => {
      const contestId = timerEl.querySelector('span').id.replace('timer-', '')
      const secondsRemaining = parseInt(timerEl.dataset.secondsRemaining, 10)
      startCountdown('timer-' + contestId, secondsRemaining, false)
    })

    // Upcoming contest countdowns
    document.querySelectorAll('.countdown-timer[data-seconds-to-start]').forEach(timerEl => {
      const contestId = timerEl.querySelector('span').id.replace('timer-upcoming-', '')
      const secondsToStart = parseInt(timerEl.dataset.secondsToStart, 10)
      startCountdown('timer-upcoming-' + contestId, secondsToStart, true)
    })
  }, [activeContests, upcomingContests])

  function openProfileDialog() {
    const profileModalEl = document.getElementById('profileModal')
    if (!profileModalEl || !window.bootstrap?.Modal) {
      console.warn('Bootstrap modal not available to open profile dialog')
      return
    }
    const modal = new window.bootstrap.Modal(profileModalEl)
    modal.show()
  }

  const [profileSaving, setProfileSaving] = useState(false)
  const [profileSuccess, setProfileSuccess] = useState('')
  const [profileError, setProfileError] = useState('')

  const updateProfileField = (field, value) => {
    setUserProfile(prev => ({ ...prev, [field]: value }))
  }

  const saveProfile = async () => {
    if (!userProfile) return
    setProfileSaving(true)
    setProfileSuccess('')
    setProfileError('')
    try {
      const { error } = await supabase
        .from('users')
        .update({
          email: userProfile.email || null,
          mobile_number: userProfile.mobile_number || null,
          college_name: userProfile.college_name || null
        })
        .eq('id', userProfile.id)
      if (error) throw error
      setProfileSuccess('Profile updated successfully')
      setTimeout(() => setProfileSuccess(''), 3000)
    } catch (e) {
      setProfileError(e.message)
      setTimeout(() => setProfileError(''), 5000)
    } finally {
      setProfileSaving(false)
    }
  }

  function showContestInfoModal(contestId) {
    const modal = new window.bootstrap.Modal(document.getElementById('contestInfoModal'))
    modal.show()
    
    document.getElementById('proceedToContestBtn').onclick = function() {
      navigate(`/student/contest/${contestId}`)
    }
  }

  function handleLogout() {
    navigate('/')
  }

  if (!userProfile) {
    return (
      <div className="container py-4">
        <div className="alert alert-secondary">Loading...</div>
      </div>
    )
  }

  return (
    <div>
      <style>{`
        body {
          padding-top: 70px;
          background-color: #f8f9fa;
        }
        .navbar {
          background: #1a1a1a !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .navbar-brand img {
          height: 48px;
        }
        .navbar .nav-link,
        .navbar .navbar-brand,
        .navbar .navbar-text {
          color: rgba(255,255,255,0.9) !important;
        }
        .navbar .nav-link:hover {
          color: #fff !important;
        }
        .welcome-banner {
          background: linear-gradient(to right, #007bff, #0056b3);
          color: white;
          padding: 2rem 1.5rem;
          border-radius: 0.5rem;
          margin-bottom: 2rem;
          text-shadow: 1px 1px 2px rgba(0,0,0,0.2);
        }
        .welcome-banner h1 {
          font-weight: 300;
        }
        .stats-card {
          background-color: #ffffff;
          border-radius: 0.5rem;
          padding: 1.5rem;
          margin-bottom: 1.5rem;
          box-shadow: 0 0.125rem 0.25rem rgba(0,0,0,0.075);
          display: flex;
          align-items: center;
          transition: transform 0.2s ease-in-out;
        }
        .stats-card:hover {
          transform: translateY(-5px);
        }
        .stats-card .icon {
          font-size: 2.5rem;
          margin-right: 1rem;
          color: #007bff;
        }
        .stats-card .stat-info h3 {
          font-size: 1rem;
          color: #6c757d;
          margin-bottom: 0.25rem;
          text-transform: uppercase;
        }
        .stats-card .stat-info p {
          font-size: 1.75rem;
          font-weight: 600;
          color: #343a40;
          margin-bottom: 0;
        }
        .contest-section h2 {
          margin-bottom: 1.5rem;
          font-weight: 500;
          color: #343a40;
          border-bottom: 2px solid #007bff;
          padding-bottom: 0.5rem;
          display: inline-block;
        }
        .contest-card {
          background-color: #ffffff;
          border: none;
          border-radius: 0.5rem;
          margin-bottom: 1.5rem;
          box-shadow: 0 0.125rem 0.25rem rgba(0,0,0,0.075);
          transition: box-shadow 0.2s ease-in-out;
        }
        .contest-card:hover {
          box-shadow: 0 0.5rem 1rem rgba(0,0,0,0.15);
        }
        .contest-card .card-header {
          background-color: #007bff;
          color: white;
          font-weight: 500;
          border-bottom: none;
          border-top-left-radius: 0.5rem;
          border-top-right-radius: 0.5rem;
        }
        .contest-card .card-header.bg-success {
          background-color: #28a745 !important;
        }
        .contest-card .card-header.bg-warning {
          background-color: #ffc107 !important;
          color: #212529 !important;
        }
        .contest-card .card-header.bg-secondary {
          background-color: #6c757d !important;
        }
        .contest-card .card-body {
          padding: 1.5rem;
        }
        .contest-card .card-title {
          font-weight: 500;
          margin-bottom: 0.5rem;
        }
        .contest-card .card-text {
          color: #6c757d;
          font-size: 0.9rem;
          margin-bottom: 0.25rem;
        }
        .contest-card .time-remaining,
        .contest-card .time-to-start {
          font-weight: 500;
          color: #dc3545;
        }
        .contest-card .time-to-start {
          color: #198754;
        }
        .contest-card .btn {
          margin-top: 1rem;
        }
        .countdown-timer {
          font-size: 1.1rem;
          font-weight: bold;
        }
        .footer {
          text-align: center;
          padding: 1.5rem 0;
          margin-top: 2rem;
          background-color: #e9ecef;
          color: #6c757d;
          font-size: 0.9rem;
        }
        .alert-dismissible {
          margin-top: 1rem;
        }
      `}</style>

      <nav className="navbar navbar-expand-lg navbar-dark fixed-top">
        <div className="container">
          <a className="navbar-brand" href="/react-codinger/">
            <img src="/react-codinger/images/LNCT-Logo.png" alt="LNCT Logo" />
          </a>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav ms-auto">
              <li className="nav-item">
                <span className="nav-link active"><i className="bi bi-speedometer2"></i> Dashboard</span>
              </li>
              <li className="nav-item dropdown">
                <a className="nav-link dropdown-toggle" href="#" id="navbarDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                  <i className="bi bi-person-circle"></i> {userProfile?.full_name || 'Student'}
                </a>
                <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="navbarDropdown">
                  <li><a className="dropdown-item" href="#" onClick={openProfileDialog}><i className="bi bi-person-fill"></i> My Profile</a></li>
                  <li><a className="dropdown-item" href="#" data-bs-toggle="modal" data-bs-target="#clearTerminationDataModal"><i className="bi bi-eraser"></i> Fix Contest Access</a></li>
                  <li><hr className="dropdown-divider" /></li>
                  <li><a className="dropdown-item" href="#" onClick={handleLogout}><i className="bi bi-box-arrow-right"></i> Logout</a></li>
                </ul>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <div className="container py-4">
        <div className="welcome-banner">
          <h1>Welcome back, {userProfile.full_name}!</h1>
          <p className="lead">Ready to tackle some challenges? Your coding journey continues here.</p>
        </div>

        {/* Statistics */}
        <div className="row dashboard-stats">
          <div className="col-md-4">
            <div className="stats-card">
              <div className="icon"><i className="bi bi-journal-code"></i></div>
              <div className="stat-info">
                <h3>Total Contests</h3>
                <p>{stats.total_contests}</p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stats-card">
              <div className="icon"><i className="bi bi-check-circle-fill text-success"></i></div>
              <div className="stat-info">
                <h3>Successful Contests</h3>
                <p>{stats.successful_contests}</p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stats-card">
              <div className="icon"><i className="bi bi-graph-up-arrow text-primary"></i></div>
              <div className="stat-info">
                <h3>Success Rate</h3>
                <p>{stats.success_rate}%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Active Contests */}
        <section className="contest-section" id="active-contests">
          <h2><i className="bi bi-play-circle-fill text-danger"></i> Active Contests</h2>
          <div className="row">
            {activeContests.length > 0 ? (
              activeContests.map(contest => (
                <div key={contest.id} className="col-md-6 col-lg-4">
                  <div className="contest-card">
                    <div className="card-header bg-danger">
                      {contest.title}
                      {contest.type === 'private' && (
                        <span className="badge bg-light text-dark float-end"><i className="bi bi-lock-fill"></i> Private</span>
                      )}
                    </div>
                    <div className="card-body">
                      <p className="card-text"><i className="bi bi-info-circle"></i> {contest.description.substring(0, 100)}...</p>
                      <p className="card-text"><i className="bi bi-calendar-event"></i> Ends: {new Date(contest.end_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                      <p className="card-text time-remaining countdown-timer" data-seconds-remaining={contest.seconds_remaining}>
                        <i className="bi bi-hourglass-split"></i> Time Remaining: <span id={`timer-${contest.id}`}></span>
                      </p>
                      <button 
                        className="btn btn-danger w-100" 
                        onClick={() => showContestInfoModal(contest.id)}
                      >
                        <i className="bi bi-arrow-right-square"></i> Enter Contest
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col">
                <div className="alert alert-info"><i className="bi bi-info-circle"></i> No active contests at the moment. Check back soon!</div>
              </div>
            )}
          </div>
        </section>

        {/* Upcoming Contests */}
        <section className="contest-section mt-4" id="upcoming-contests">
          <h2><i className="bi bi-calendar-plus-fill text-success"></i> Upcoming Contests</h2>
          <div className="row">
            {upcomingContests.length > 0 ? (
              upcomingContests.map(contest => (
                <div key={contest.id} className="col-md-6 col-lg-4">
                  <div className="contest-card">
                    <div className="card-header bg-success">
                      {contest.title}
                      {contest.type === 'private' && (
                        <span className="badge bg-light text-dark float-end"><i className="bi bi-lock-fill"></i> Private</span>
                      )}
                    </div>
                    <div className="card-body">
                      <p className="card-text"><i className="bi bi-info-circle"></i> {contest.description.substring(0, 100)}...</p>
                      <p className="card-text"><i className="bi bi-calendar-event"></i> Starts: {new Date(contest.start_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                      <p className="card-text time-to-start countdown-timer" data-seconds-to-start={contest.seconds_to_start}>
                        <i className="bi bi-hourglass-bottom"></i> Starts In: <span id={`timer-upcoming-${contest.id}`}></span>
                      </p>
                      <button className="btn btn-success w-100" disabled><i className="bi bi-clock-history"></i> Not Started Yet</button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col">
                <div className="alert alert-info"><i className="bi bi-info-circle"></i> No upcoming contests scheduled yet.</div>
              </div>
            )}
          </div>
        </section>

        {/* Past Contests */}
        <section className="contest-section mt-4" id="past-contests">
          <h2><i className="bi bi-check-circle-fill text-secondary"></i> Past Contests</h2>
          <div className="row">
            {completedContests.length > 0 ? (
              completedContests.map(contest => (
                <div key={contest.id} className="col-md-6 col-lg-4">
                  <div className="contest-card">
                    <div className="card-header bg-secondary">
                      {contest.title}
                      {contest.type === 'private' && (
                        <span className="badge bg-light text-dark float-end"><i className="bi bi-lock-fill"></i> Private</span>
                      )}
                    </div>
                    <div className="card-body">
                      <p className="card-text"><i className="bi bi-info-circle"></i> {contest.description.substring(0, 100)}...</p>
                      <p className="card-text"><i className="bi bi-calendar-check"></i> Ended: {new Date(contest.end_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                      {contest.results_published ? (
                        <button 
                          className="btn btn-primary w-100"
                          onClick={() => navigate(`/student/results/${contest.id}`)}
                        >
                          <i className="bi bi-bar-chart-line"></i> View Results
                        </button>
                      ) : (
                        <button className="btn btn-outline-secondary w-100" disabled><i className="bi bi-hourglass"></i> Results Pending</button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col">
                <div className="alert alert-info"><i className="bi bi-info-circle"></i> No past contests to display.</div>
              </div>
            )}
          </div>
        </section>
      </div>

      <footer className="text-center py-4 bg-white mt-4 border-top">
        <img src="/react-codinger/images/lnct-logo-footer-300x106-1.png" alt="LNCT Footer Logo" style={{height: '40px'}} />
        <div className="mt-2 text-muted" style={{fontSize: '0.95rem'}}>
          © {new Date().getFullYear()} LNCT Group of Colleges. All rights reserved.
        </div>
      </footer>

      {/* Profile Modal */}
      <div className="modal fade" id="profileModal" tabIndex="-1" aria-labelledby="profileModalLabel" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header bg-primary text-white">
              <h5 className="modal-title" id="profileModalLabel"><i className="bi bi-person-badge me-2"></i>Student Profile</h5>
              <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body">
              <div className="text-center mb-4">
                <div className="d-inline-block bg-primary text-white rounded-circle p-3 mb-3" style={{width: '100px', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  <i className="bi bi-person-fill" style={{fontSize: '3rem'}}></i>
                </div>
                <h3>{userProfile.full_name}</h3>
                <p className="text-muted">{userProfile.enrollment_number}</p>
              </div>
              
              <div className="mb-3 p-3 border rounded">
                <div className="row mb-2">
                  <div className="col-md-6">
                    <strong>Enrollment:</strong> 
                    <div>{userProfile.enrollment_number}</div>
                  </div>
                  <div className="col-md-6">
                    <strong>Full Name:</strong>
                    <div>{userProfile.full_name}</div>
                  </div>
                </div>
                
                <div className="row mb-2">
                  <div className="col-md-6">
                    <label className="form-label"><strong>Email:</strong></label>
                    <input type="email" className="form-control" value={userProfile.email || ''} onChange={(e)=>updateProfileField('email', e.target.value)} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label"><strong>Mobile:</strong></label>
                    <input type="text" className="form-control" value={userProfile.mobile_number || ''} onChange={(e)=>updateProfileField('mobile_number', e.target.value)} />
                  </div>
                </div>
                <div className="row mb-2">
                  <div className="col-md-6">
                    <label className="form-label"><strong>College:</strong></label>
                    <input type="text" className="form-control" value={userProfile.college_name || ''} onChange={(e)=>updateProfileField('college_name', e.target.value)} />
                  </div>
                  <div className="col-md-6">
                    <strong>Joined On:</strong>
                    <div>{new Date(userProfile.created_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                  </div>
                </div>
                {profileError && <div className="alert alert-danger mt-2">{profileError}</div>}
                {profileSuccess && <div className="alert alert-success mt-2">{profileSuccess}</div>}
                <div className="text-end">
                  <button type="button" className="btn btn-primary" onClick={saveProfile} disabled={profileSaving}>
                    {profileSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
              
              <div className="text-center">
                <p className="text-muted small">View your personal information and statistics</p>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Close</button>
            </div>
          </div>
        </div>
      </div>

      {/* Contest Information Modal */}
      <div className="modal fade" id="contestInfoModal" tabIndex="-1" aria-labelledby="contestInfoModalLabel" aria-hidden="true">
        <div className="modal-dialog modal-lg modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header bg-primary text-white">
              <h5 className="modal-title" id="contestInfoModalLabel"><i className="bi bi-info-circle-fill me-2"></i>Important Contest Information</h5>
              <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body">
              <div className="p-2">
                <div className="alert alert-primary">
                  <h4 className="alert-heading"><i className="bi bi-star-fill text-warning"></i> Welcome to the Contest!</h4>
                  <p>Please read the following information carefully before proceeding.</p>
                </div>
                
                <div className="card mb-4">
                  <div className="card-header bg-info text-white">
                    <h5><i className="bi bi-trophy"></i> Scoring System</h5>
                  </div>
                  <div className="card-body">
                    <ul className="list-group list-group-flush">
                      <li className="list-group-item"><i className="bi bi-check-circle-fill text-success"></i> Each problem has a specific point value based on its difficulty.</li>
                      <li className="list-group-item"><i className="bi bi-check-circle-fill text-success"></i> Points are awarded only for solutions that pass all test cases.</li>
                      <li className="list-group-item"><i className="bi bi-check-circle-fill text-success"></i> Partial solutions (passing some test cases) may receive partial credits.</li>
                      <li className="list-group-item"><i className="bi bi-check-circle-fill text-success"></i> The final ranking is determined by total points earned.</li>
                      <li className="list-group-item"><i className="bi bi-check-circle-fill text-success"></i> In case of tied points, the contestant who completed challenges in less time will receive a higher rank.</li>
                    </ul>
                  </div>
                </div>
                
                <div className="card mb-4">
                  <div className="card-header bg-danger text-white">
                    <h5><i className="bi bi-exclamation-triangle"></i> Important Rules & Violations</h5>
                  </div>
                  <div className="card-body">
                    <div className="alert alert-danger">
                      <p><strong>The following actions are strictly prohibited and may result in disqualification:</strong></p>
                    </div>
                    <ul className="list-group list-group-flush">
                      <li className="list-group-item d-flex">
                        <div className="me-3 text-danger"><i className="bi bi-x-circle-fill"></i></div>
                        <div><strong>DO NOT</strong> switch tabs or navigate away from the contest window</div>
                      </li>
                      <li className="list-group-item d-flex">
                        <div className="me-3 text-danger"><i className="bi bi-x-circle-fill"></i></div>
                        <div><strong>DO NOT</strong> copy code from external sources or use AI tools</div>
                      </li>
                      <li className="list-group-item d-flex">
                        <div className="me-3 text-danger"><i className="bi bi-x-circle-fill"></i></div>
                        <div><strong>DO NOT</strong> communicate with others during the contest</div>
                      </li>
                      <li className="list-group-item d-flex">
                        <div className="me-3 text-danger"><i className="bi bi-x-circle-fill"></i></div>
                        <div><strong>DO NOT</strong> open browser developer tools</div>
                      </li>
                      <li className="list-group-item d-flex">
                        <div className="me-3 text-danger"><i className="bi bi-x-circle-fill"></i></div>
                        <div><strong>DO NOT</strong> attempt to bypass the system's security measures</div>
                      </li>
                    </ul>
                  </div>
                </div>
                
                <div className="card mb-4">
                  <div className="card-header bg-success text-white">
                    <h5><i className="bi bi-lightbulb"></i> Motivation</h5>
                  </div>
                  <div className="card-body">
                    <div className="p-4 text-center bg-light rounded">
                      <h4 className="mb-3">You've Got This!</h4>
                      <p className="lead">"Believe in yourself! With dedication and focus, every challenge becomes an opportunity to shine."</p>
                      <p>Remember that each problem you solve is a step toward mastery. Approach each challenge methodically, remain calm, and trust in your abilities.</p>
                      <div className="mt-3">
                        <i className="bi bi-stars text-warning" style={{fontSize: '2rem'}}></i>
                      </div>
                      <p className="mt-3"><strong>Good luck and enjoy the contest!</strong></p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
              <button type="button" id="proceedToContestBtn" className="btn btn-primary">I Understand, Proceed to Contest</button>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Termination Data Modal */}
      <div className="modal fade" id="clearTerminationDataModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header bg-warning">
              <h5 className="modal-title"><i className="bi bi-exclamation-triangle me-2"></i>Clear Contest Termination Data</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body">
              <p>This will clear any saved contest termination data from your browser. Use this only if you cannot access a contest even though it's currently active and you should have access to it.</p>
              <p className="text-danger"><strong>Note:</strong> This will only clear client-side data. If you were permanently terminated from a contest by the system, you'll still need to contact an administrator.</p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
              <button type="button" className="btn btn-danger" id="confirmClearTerminationData">Clear Termination Data</button>
            </div>
          </div>
        </div>
      </div>
      </div>
  )
}
