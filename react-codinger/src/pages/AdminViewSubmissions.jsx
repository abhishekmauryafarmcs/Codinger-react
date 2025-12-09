import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function AdminViewSubmissions() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [contest, setContest] = useState(null)
  const [students, setStudents] = useState([])
  const [filteredStudents, setFilteredStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchEnrollment, setSearchEnrollment] = useState('')
  
  const [currentPage] = useState('view_submissions')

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

  const calculateScore = (submission) => {
    const totalCases = Number(submission.total_test_cases) || 0
    const passedCases = Number(submission.test_cases_passed) || 0
    
    // Score is out of 100 (not problem_points)
    let score = 0
    if (totalCases > 0) {
      score = (passedCases / totalCases) * 100
    }
    return score
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError('')
      
      try {
        // Get contest details
        const { data: contestData, error: contestError } = await supabase
          .from('contests')
          .select('*')
          .eq('id', Number(id))
          .single()
        
        if (contestError) throw contestError
        setContest(contestData)

        // Get all submissions with user and problem info
        const { data: submissionsData, error: submissionsError } = await supabase
          .from('submissions')
          .select(`
            *,
            users!inner(id, full_name, enrollment_number),
            problems!inner(id, title, points)
          `)
          .eq('contest_id', Number(id))
          .order('submitted_at', { ascending: false })
        
        if (submissionsError) throw submissionsError

        // Group submissions by student and get latest per problem
        const studentsMap = {}
        
        submissionsData.forEach(submission => {
          const userId = submission.users.id
          
          if (!studentsMap[userId]) {
            studentsMap[userId] = {
              id: userId,
              name: submission.users.full_name,
              enrollment: submission.users.enrollment_number,
              total_score: 0,
              total_submissions: 0,
              latest_submission_time: submission.submitted_at,
              submissions: []
            }
          }
          
          // Calculate score for this submission
          const score = calculateScore(submission)
          
          // Check if this is a newer submission for the same problem
          const existingSubmission = studentsMap[userId].submissions.find(s => s.problem_id === submission.problem_id)
          if (!existingSubmission || new Date(submission.submitted_at) > new Date(existingSubmission.submitted_at)) {
            // Remove old submission if exists
            studentsMap[userId].submissions = studentsMap[userId].submissions.filter(s => s.problem_id !== submission.problem_id)
            // Add new submission
            studentsMap[userId].submissions.push({
              ...submission,
              score: score,
              user_name: submission.users.full_name,
              problem_title: submission.problems.title,
              problem_points: submission.problems.points
            })
            studentsMap[userId].total_score = studentsMap[userId].submissions.reduce((sum, s) => sum + s.score, 0)
          }
          
          // Update latest submission time
          if (new Date(submission.submitted_at) > new Date(studentsMap[userId].latest_submission_time)) {
            studentsMap[userId].latest_submission_time = submission.submitted_at
          }
          
          studentsMap[userId].total_submissions++
        })

        // Convert to array and sort by total score (highest first)
        const studentsArray = Object.values(studentsMap).sort((a, b) => b.total_score - a.total_score)
        
        setStudents(studentsArray)
        setFilteredStudents(studentsArray)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (id) loadData()
  }, [id])

  useEffect(() => {
    // Filter students based on enrollment search
    if (searchEnrollment.trim() === '') {
      setFilteredStudents(students)
    } else {
      const filtered = students.filter(student => 
        student.enrollment.toLowerCase().includes(searchEnrollment.toLowerCase())
      )
      setFilteredStudents(filtered)
    }
  }, [searchEnrollment, students])

  const handleSearch = (e) => {
    e.preventDefault()
    // Search is handled by useEffect
  }

  const clearSearch = () => {
    setSearchEnrollment('')
  }

  const viewCode = (submissionId) => {
    // Navigate to code view page
    navigate(`/admin/submission/${submissionId}/code`)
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
        </div>
      </div>
    )
  }

  return (
    <>
      <style>{`
        .admin-view-submissions .navbar {
          background: #1a1a1a !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .admin-view-submissions .navbar-brand img {
          height: 48px;
        }
        .admin-view-submissions .navbar .nav-link,
        .admin-view-submissions .navbar .navbar-brand,
        .admin-view-submissions .navbar .navbar-text {
          color: rgba(255,255,255,0.9) !important;
        }
        .admin-view-submissions .navbar .nav-link:hover {
          color: #fff !important;
        }
        .admin-view-submissions .navbar .nav-link.active {
          color: #fff !important;
          font-weight: bold;
        }
        .student-card {
          background: #fff;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          margin-bottom: 20px;
          transition: all 0.2s ease;
        }
        .student-card:hover {
          box-shadow: 0 4px 8px rgba(0,0,0,0.15);
        }
        .student-header {
          padding: 15px;
          border-bottom: 1px solid #eee;
          background-color: #f8f9fa;
          border-radius: 8px 8px 0 0;
        }
        .submission-item {
          padding: 12px 15px;
          border-bottom: 1px solid #eee;
        }
        .submission-item:last-child {
          border-bottom: none;
        }
        .student-name {
          font-size: 1.2rem;
          font-weight: 600;
          margin-bottom: 0;
        }
        .score-badge {
          background-color: #0d6efd;
          color: white;
          font-weight: 500;
          padding: 5px 10px;
          border-radius: 20px;
          display: inline-block;
        }
        .text-muted {
          font-size: 0.9rem;
        }
        .btn-sm {
          padding: 0.25rem 0.5rem;
          font-size: 0.875rem;
        }
        .container-fluid {
          max-width: 100% !important;
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
      `}</style>

      <div className="admin-view-submissions">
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

        <div className="container py-4">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h1>{contest?.title} - Submissions</h1>
              <p className="text-muted">
                Created by: {contest?.created_by || 'Administrator'}<br />
                Duration: {contest?.start_time ? formatDate(contest.start_time) : ''} - 
                {contest?.end_time ? formatDate(contest.end_time) : ''}
              </p>
              <div className="alert alert-info">
                <small><i className="bi bi-info-circle"></i> Only showing the latest submission for each student per problem. Rankings are determined based on these latest submissions.</small>
              </div>
            </div>
            <Link to="/admin/contests" className="btn btn-secondary">Back to Contests</Link>
          </div>

          {/* Search Filter */}
          <div className="card mb-4">
            <div className="card-body">
              <form onSubmit={handleSearch} className="row g-3">
                <div className="col-md-4">
                  <label htmlFor="enrollment_search" className="form-label">Search by Enrollment Number</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    id="enrollment_search" 
                    value={searchEnrollment}
                    onChange={(e) => setSearchEnrollment(e.target.value)}
                    placeholder="Enter enrollment number" 
                  />
                </div>
                <div className="col-md-4 d-flex align-items-end">
                  <button type="submit" className="btn btn-primary me-2">Search</button>
                  {searchEnrollment && (
                    <button type="button" className="btn btn-secondary" onClick={clearSearch}>Clear</button>
                  )}
                </div>
              </form>
            </div>
          </div>

          {filteredStudents.length > 0 ? (
            filteredStudents.map((student) => (
              <div key={student.id} className="student-card">
                <div className="student-header">
                  <div className="row align-items-center">
                    <div className="col-md-4">
                      <h4 className="student-name">{student.name}</h4>
                      <p className="text-muted mb-0">{student.enrollment}</p>
                    </div>
                    <div className="col-md-2">
                      <span className="score-badge">
                        Total Score: {student.total_score.toFixed(1)}
                      </span>
                    </div>
                    <div className="col-md-2">
                      <p className="mb-0">
                        <strong>Total Submissions:</strong> {student.total_submissions}
                      </p>
                    </div>
                    <div className="col-md-4">
                      <p className="mb-0 text-muted">
                        Latest Activity: {formatDate(student.latest_submission_time)}
                      </p>
                    </div>
                  </div>
                </div>
                
                {student.submissions.map((submission) => (
                  <div key={submission.id} className="submission-item">
                    <div className="row align-items-center">
                      <div className="col-md-4">
                        <p className="mb-0"><strong>Problem:</strong> {submission.problem_title}</p>
                      </div>
                      <div className="col-md-3">
                        <p className="mb-0">
                          Score: {submission.score.toFixed(1)}/100
                        </p>
                      </div>
                      <div className="col-md-3">
                        <p className="mb-0 text-muted">
                          Submitted: {formatDate(submission.submitted_at)}
                        </p>
                      </div>
                      <div className="col-md-2 text-end">
                        <button 
                          className="btn btn-primary btn-sm"
                          onClick={() => viewCode(submission.id)}
                        >
                          View Code
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))
          ) : (
            <div className="alert alert-info">
              {searchEnrollment ? 
                `No students found matching enrollment number "${searchEnrollment}".` :
                'No submissions found for this contest.'
              }
            </div>
          )}
        </div>
      </div>
    </>
  )
}
