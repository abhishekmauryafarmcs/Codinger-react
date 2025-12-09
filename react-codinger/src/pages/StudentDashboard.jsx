  import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function StudentDashboard() {
  const [userData, setUserData] = useState(null)
  const [dashboardData, setDashboardData] = useState(null)
  const [contests, setContests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [nowTimestamp, setNowTimestamp] = useState(() => Date.now())
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [profileForm, setProfileForm] = useState({ email: '', mobile_number: '', college_name: '' })
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const interval = setInterval(() => {
      setNowTimestamp(Date.now())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const checkSessionAndLoadData = async () => {
      try {
        // Get current student from localStorage
        const stored = window.localStorage.getItem('codinger_student')
        if (!stored) {
          navigate('/login')
          return
        }

        const current = JSON.parse(stored)
        if (!current?.id) {
          window.localStorage.removeItem('codinger_student')
          navigate('/login')
          return
        }
        // Fetch latest profile so we have contact info, etc.
        const { data: profile, error: profileError } = await supabase
          .from('users')
          .select('id, full_name, enrollment_number, college_name, mobile_number, email, created_at')
          .eq('id', current.id)
          .single()

        if (profileError || !profile) {
          throw new Error('Unable to load your profile information')
        }
        setUserData(profile)
        setProfileForm({
          email: profile.email || '',
          mobile_number: profile.mobile_number || '',
          college_name: profile.college_name || ''
        })

        const [participantsRes, contestsRes, submissionsRes] = await Promise.all([
          supabase
            .from('contest_participants')
            .select('contest_id')
            .eq('enrollment_number', profile.enrollment_number),
          supabase
            .from('contests')
            .select('*'),
          supabase
            .from('submissions')
            .select('contest_id,status')
            .eq('user_id', profile.id)
        ])

        if (participantsRes.error || contestsRes.error || submissionsRes.error) {
          throw new Error('Failed to load dashboard data')
        }

        const allowedContestIds = new Set((participantsRes.data || []).map((row) => row.contest_id))
        const now = new Date()

        const decorateContest = (contest) => {
          const start = contest.start_time ? new Date(contest.start_time) : null
          const end = contest.end_time ? new Date(contest.end_time) : null
          const derivedStatus = contest.status
            ? contest.status
            : start && now < start
              ? 'upcoming'
              : end && now > end
                ? 'completed'
                : 'ongoing'
          const base = {
            ...contest,
            status: derivedStatus,
            description: contest.description || 'Details will be shared soon.',
            results_published:
              typeof contest.results_published !== 'undefined'
                ? contest.results_published
                : derivedStatus === 'completed'
          }
          return base
        }

        const filterAllowedContests = (contest) =>
          contest.type === 'public' || allowedContestIds.has(contest.id)

        const allowedContests = (contestsRes.data || [])
          .filter(filterAllowedContests)
          .map((c) => decorateContest(c))
        setContests(allowedContests)

        const submissionContestIds = new Set((submissionsRes.data || []).map((s) => s.contest_id))
        const successfulContestIds = new Set(
          (submissionsRes.data || [])
            .filter((s) => s.status === 'accepted')
            .map((s) => s.contest_id)
        )

        const totalContests = submissionContestIds.size
        const successfulContests = successfulContestIds.size
        const successRate = totalContests > 0 ? Math.round((successfulContests / totalContests) * 100) : 0

        setDashboardData({
          stats: {
            total_contests: totalContests,
            successful_contests: successfulContests,
            success_rate: successRate
          }
        })
      } catch (err) {
        setError(err.message || 'Failed to load dashboard')
      } finally {
        setLoading(false)
      }
    }

    checkSessionAndLoadData()
  }, [navigate])

  const formatTime = (seconds) => {
    if (seconds == null) return 'N/A'
    if (seconds < 0) return 'Ended'
    const days = Math.floor(seconds / (3600 * 24))
    const hours = Math.floor((seconds % (3600 * 24)) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)

    let timeString = ''
    if (days > 0) timeString += `${days}d `
    if (hours > 0 || days > 0) timeString += `${hours}h `
    if (minutes > 0 || hours > 0 || days > 0) timeString += `${minutes}m `
    timeString += `${secs}s`
    return timeString.trim()
  }

  const getSecondsToStart = (contest) => {
    if (!contest.start_time) return null
    return Math.max(0, Math.floor((new Date(contest.start_time).getTime() - nowTimestamp) / 1000))
  }

  const getSecondsRemaining = (contest) => {
    if (!contest.end_time) return null
    return Math.max(0, Math.floor((new Date(contest.end_time).getTime() - nowTimestamp) / 1000))
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const openProfileModal = (event) => {
    event?.preventDefault()
    if (!userData) return
    setProfileModalOpen(true)
    setProfileError('')
    setProfileSuccess('')
  }

  const closeProfileModal = () => {
    setProfileModalOpen(false)
  }

  const updateProfileField = (field, value) => {
    setProfileForm((prev) => ({ ...prev, [field]: value }))
  }

  const saveProfile = async () => {
    if (!userData) return
    setProfileSaving(true)
    setProfileError('')
    setProfileSuccess('')
    try {
      const { error: updateError } = await supabase
        .from('users')
        .update({
          email: profileForm.email || null,
          mobile_number: profileForm.mobile_number || null,
          college_name: profileForm.college_name || null
        })
        .eq('id', userData.id)

      if (updateError) throw updateError

      const updatedData = {
        ...userData,
        email: profileForm.email,
        mobile_number: profileForm.mobile_number,
        college_name: profileForm.college_name
      }
      setUserData(updatedData)
      window.localStorage.setItem('codinger_student', JSON.stringify(updatedData))
      setProfileSuccess('Profile updated successfully')
      setTimeout(() => setProfileSuccess(''), 3000)
    } catch (err) {
      setProfileError(err.message || 'Failed to save profile')
    } finally {
      setProfileSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mt-5">
        <div className="alert alert-danger" role="alert">
          <h4 className="alert-heading">Error</h4>
          <p>{error}</p>
          {error.includes('Session') && (
            <p className="mb-0">Redirecting to login page...</p>
          )}
        </div>
      </div>
    )
  }

  if (!dashboardData) {
    return (
      <div className="container mt-5">
        <div className="alert alert-warning" role="alert">
          No dashboard data available
        </div>
      </div>
    )
  }

  const getActiveContests = () =>
    contests
      .filter((c) => new Date(c.start_time) <= nowTimestamp && new Date(c.end_time) > nowTimestamp)
      .sort((a, b) => new Date(a.end_time) - new Date(b.end_time))

  const getUpcomingContests = () =>
    contests
      .filter((c) => new Date(c.start_time) > nowTimestamp)
      .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
      .slice(0, 5)

  const getCompletedContests = () =>
    contests
      .filter((c) => new Date(c.end_time) <= nowTimestamp)
      .sort((a, b) => new Date(b.end_time) - new Date(a.end_time))
      .slice(0, 5)

  return (
    <div>
      <style>{`
        body { padding-top: 70px; background-color: #f8f9fa; }
        .navbar { background: #1a1a1a !important; box-shadow: 0 2px 8px rgba(0,0,0,0.15); border-bottom: 1px solid rgba(255,255,255,0.05); }
        .navbar-brand img { height: 48px; }
        .navbar .nav-link, .navbar .navbar-brand, .navbar .navbar-text { color: rgba(255,255,255,0.9) !important; }
        .navbar .nav-link:hover { color: #fff !important; }
        .welcome-banner { background: linear-gradient(to right, #007bff, #0056b3); color: white; padding: 2rem 1.5rem; border-radius: 0.5rem; margin-bottom: 2rem; text-shadow: 1px 1px 2px rgba(0,0,0,0.2); }
        .welcome-banner h1 { font-weight: 300; }
        .stats-card { background-color: #ffffff; border-radius: 0.5rem; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 0.125rem 0.25rem rgba(0,0,0,0.075); display: flex; align-items: center; transition: transform 0.2s ease-in-out; }
        .stats-card:hover { transform: translateY(-5px); }
        .stats-card .icon { font-size: 2.5rem; margin-right: 1rem; color: #007bff; }
        .stats-card .stat-info h3 { font-size: 1rem; color: #6c757d; margin-bottom: 0.25rem; text-transform: uppercase; }
        .stats-card .stat-info p { font-size: 1.75rem; font-weight: 600; color: #343a40; margin-bottom: 0; }
        .contest-section h2 { margin-bottom: 1.5rem; font-weight: 500; color: #343a40; border-bottom: 2px solid #007bff; padding-bottom: 0.5rem; display: inline-block; }
        .contest-card { background-color: #ffffff; border: none; border-radius: 0.5rem; margin-bottom: 1.5rem; box-shadow: 0 0.125rem 0.25rem rgba(0,0,0,0.075); transition: box-shadow 0.2s ease-in-out; }
        .contest-card:hover { box-shadow: 0 0.5rem 1rem rgba(0,0,0,0.15); }
        .contest-card .card-header { background-color: #007bff; color: white; font-weight: 500; border-bottom: none; border-top-left-radius: 0.5rem; border-top-right-radius: 0.5rem; }
        .contest-card .card-header.bg-success { background-color: #28a745 !important; }
        .contest-card .card-header.bg-warning { background-color: #ffc107 !important; color: #212529 !important; }
        .contest-card .card-header.bg-secondary { background-color: #6c757d !important; }
        .contest-card .card-body { padding: 1.5rem; }
        .contest-card .card-title { font-weight: 500; margin-bottom: 0.5rem; }
        .contest-card .card-text { color: #6c757d; font-size: 0.9rem; margin-bottom: 0.25rem; }
        .contest-card .time-remaining, .contest-card .time-to-start { font-weight: 500; }
        .contest-card .time-remaining { color: #dc3545; }
        .contest-card .time-to-start { color: #198754; }
        .contest-card .btn { margin-top: 1rem; }
        .footer { text-align: center; padding: 1.5rem 0; margin-top: 2rem; background-color: #e9ecef; color: #6c757d; font-size: 0.9rem; }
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
                  <i className="bi bi-person-circle"></i> {userData?.full_name || 'Student'}
                </a>
                <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="navbarDropdown">
                  <li><a className="dropdown-item" href="#" onClick={openProfileModal}><i className="bi bi-person-fill"></i> My Profile</a></li>
                  <li><hr className="dropdown-divider" /></li>
                  <li><a className="dropdown-item" href="#" onClick={(e) => { e.preventDefault(); window.localStorage.removeItem('codinger_student'); navigate('/login') }}><i className="bi bi-box-arrow-right"></i> Logout</a></li>
                </ul>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <div className="container py-4">
        <div className="welcome-banner">
          <h1>Welcome back, {userData?.full_name || 'Student'}!</h1>
          <p className="lead">Ready to tackle some challenges? Your coding journey continues here.</p>
        </div>

        {/* Statistics */}
        <div className="row dashboard-stats">
          <div className="col-md-4">
            <div className="stats-card">
              <div className="icon"><i className="bi bi-journal-code"></i></div>
              <div className="stat-info">
                <h3>Total Contests</h3>
                <p>{dashboardData.stats.total_contests}</p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stats-card">
              <div className="icon"><i className="bi bi-check-circle-fill text-success"></i></div>
              <div className="stat-info">
                <h3>Successful Contests</h3>
                <p>{dashboardData.stats.successful_contests}</p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="stats-card">
              <div className="icon"><i className="bi bi-graph-up-arrow text-primary"></i></div>
              <div className="stat-info">
                <h3>Success Rate</h3>
                <p>{dashboardData.stats.success_rate}%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Active Contests */}
        <section className="contest-section" id="active-contests">
          <h2><i className="bi bi-play-circle-fill text-danger"></i> Active Contests</h2>
          <div className="row">
            {getActiveContests().length > 0 ? (
              getActiveContests().map((contest) => (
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
                      <p className="card-text"><i className="bi bi-calendar-event"></i> Ends: {formatDate(contest.end_time)}</p>
                      <p className="card-text time-remaining">
                        <i className="bi bi-hourglass-split"></i> Time Remaining: {formatTime(getSecondsRemaining(contest))}
                      </p>
                      <a href={`/react-codinger/student/contest/${contest.id}`} className="btn btn-danger w-100">
                        <i className="bi bi-arrow-right-square"></i> Enter Contest
                      </a>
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
            {getUpcomingContests().length > 0 ? (
              getUpcomingContests().map((contest) => (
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
                      <p className="card-text"><i className="bi bi-calendar-event"></i> Starts: {formatDate(contest.start_time)}</p>
                      <p className="card-text time-to-start">
                        <i className="bi bi-hourglass-bottom"></i> Starts In: {formatTime(getSecondsToStart(contest))}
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
            {getCompletedContests().length > 0 ? (
              getCompletedContests().map((contest) => (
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
                      <p className="card-text"><i className="bi bi-calendar-check"></i> Ended: {formatDate(contest.end_time)}</p>
                      {contest.results_published === 1 ? (
                        <a href={`/react-codinger/student/results/${contest.id}`} className="btn btn-primary w-100">
                          <i className="bi bi-bar-chart-line"></i> View Results
                        </a>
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
        <img src="/react-codinger/images/lnct-logo-footer-300x106-1.png" alt="LNCT Footer Logo" style={{ height: '40px' }} />
        <div className="mt-2 text-muted" style={{ fontSize: '.95rem' }}>
          © {new Date().getFullYear()} LNCT Group of Colleges. All rights reserved.
        </div>
      </footer>
    {profileModalOpen && (
      <div className="profile-modal-backdrop">
        <div className="profile-modal">
          <div className="profile-modal-header">
            <h5><i className="bi bi-person-badge me-2"></i>My Profile</h5>
            <button type="button" className="btn-close" onClick={closeProfileModal}></button>
          </div>
          <div className="profile-modal-body">
            <div className="text-center mb-3">
              <div className="profile-avatar">
                <i className="bi bi-person-fill"></i>
              </div>
              <h4>{userData?.full_name}</h4>
              <p className="text-muted mb-0">{userData?.enrollment_number}</p>
            </div>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  value={profileForm.email}
                  onChange={(e) => updateProfileField('email', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Mobile Number</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileForm.mobile_number}
                  onChange={(e) => updateProfileField('mobile_number', e.target.value)}
                />
              </div>
              <div className="col-md-12">
                <label className="form-label">College</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileForm.college_name}
                  onChange={(e) => updateProfileField('college_name', e.target.value)}
                />
              </div>
            </div>
            <div className="mt-3">
              <strong>Joined On:</strong> {userData?.created_at ? new Date(userData.created_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
            </div>
            {profileError && <div className="alert alert-danger mt-3">{profileError}</div>}
            {profileSuccess && <div className="alert alert-success mt-3">{profileSuccess}</div>}
          </div>
          <div className="profile-modal-footer">
            <button className="btn btn-secondary" onClick={closeProfileModal}>Close</button>
            <button className="btn btn-primary" onClick={saveProfile} disabled={profileSaving}>
              {profileSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    )}
    <style>{`
      .profile-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1050;
      }
      .profile-modal {
        background: #fff;
        border-radius: 12px;
        width: min(600px, 90%);
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        box-shadow: 0 20px 60px rgba(0,0,0,0.2);
        overflow: hidden;
      }
      .profile-modal-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 1rem 1.5rem;
        background: #0d6efd;
        color: #fff;
      }
      .profile-modal-body {
        padding: 1.5rem;
        overflow-y: auto;
      }
      .profile-modal-footer {
        padding: 1rem 1.5rem;
        display: flex;
        justify-content: flex-end;
        gap: 0.75rem;
        border-top: 1px solid #e9ecef;
      }
      .profile-avatar {
        width: 90px;
        height: 90px;
        border-radius: 50%;
        background: #e7f1ff;
        color: #0d6efd;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 2.5rem;
        margin: 0 auto 0.75rem;
      }
    `}</style>
    </div>
  )
}

