import React, { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import CodeMirror from '@uiw/react-codemirror'
import { python } from '@codemirror/lang-python'
import { cpp } from '@codemirror/lang-cpp'
import { java } from '@codemirror/lang-java'
import { dracula } from '@uiw/codemirror-theme-dracula'

export default function AdminViewCode() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [submission, setSubmission] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  const [currentPage] = useState('view_code')

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    })
  }

  const getNavLinkClass = (page) => {
    return currentPage === page ? 'nav-link active' : 'nav-link'
  }

  const handleLogout = () => {
    navigate('/')
  }

  const calculateTimeTaken = (contestStart, submissionTime) => {
    const start = new Date(contestStart)
    const end = new Date(submissionTime)
    const diff = end - start
    
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)
    
    let timeTaken = ''
    if (hours > 0) {
      timeTaken += `${hours} hour${hours > 1 ? 's' : ''} `
    }
    if (minutes > 0) {
      timeTaken += `${minutes} minute${minutes > 1 ? 's' : ''} `
    }
    timeTaken += `${seconds} second${seconds !== 1 ? 's' : ''}`
    
    return timeTaken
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

  const getStatusBadge = (submission) => {
    const totalCases = Number(submission.total_test_cases) || 0
    const passedCases = Number(submission.test_cases_passed) || 0
    
    if (passedCases === 0) {
      return { class: 'status-wrong', text: 'Wrong Answer' }
    } else if (passedCases === totalCases) {
      return { class: 'status-accepted', text: 'All Accepted' }
    } else {
      return { class: 'status-pending', text: 'Partially Accepted' }
    }
  }

  const getLanguageExtension = (language) => {
    switch (language) {
      case 'cpp':
        return [cpp()]
      case 'java':
        return [java()]
      case 'python':
        return [python()]
      default:
        return [cpp()]
    }
  }

  const getLanguageMode = (language) => {
    switch (language) {
      case 'cpp':
        return 'text/x-c++src'
      case 'java':
        return 'text/x-java'
      case 'python':
        return 'text/x-python'
      default:
        return 'text/x-c++src'
    }
  }

  useEffect(() => {
    const loadSubmission = async () => {
      setLoading(true)
      setError('')
      
      try {
        // Get submission details with user and problem info
        const { data: submissionData, error: submissionError } = await supabase
          .from('submissions')
          .select(`
            *,
            users!inner(id, full_name),
            problems!inner(id, title, points),
            contests!inner(id, title, start_time)
          `)
          .eq('id', Number(id))
          .single()
        
        if (submissionError) throw submissionError
        
        // Get test case details
        const { data: testCaseData } = await supabase
          .from('test_cases')
          .select('count')
          .eq('problem_id', submissionData.problems.id)
        
        const totalTestCases = testCaseData?.length || 0
        
        setSubmission({
          ...submissionData,
          contest_id: submissionData.contest_id,
          contest_title: submissionData.contests.title,
          problem_title: submissionData.problems.title,
          problem_points: submissionData.problems.points,
          contest_start_time: submissionData.contests.start_time,
          total_test_cases: totalTestCases
        })
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (id) loadSubmission()
  }, [id])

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

  if (!submission) {
    return (
      <div className="container mt-5">
        <div className="alert alert-warning" role="alert">
          <h4 className="alert-heading">Submission Not Found</h4>
          <p>The requested submission could not be found.</p>
        </div>
      </div>
    )
  }

  const score = calculateScore(submission)
  const statusBadge = getStatusBadge(submission)
  const totalTestCases = Number(submission.total_test_cases) || 0
  const passedTestCases = Number(submission.test_cases_passed) || 0
  const testCasePercentage = totalTestCases > 0 
    ? Math.round((passedTestCases / totalTestCases) * 100) 
    : 0
  const timeTaken = calculateTimeTaken(submission.contest_start_time, submission.submitted_at)

  return (
    <>
      <style>{`
        .admin-view-code .navbar {
          background: #1a1a1a !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .admin-view-code .navbar-brand img {
          height: 48px;
        }
        .admin-view-code .navbar .nav-link,
        .admin-view-code .navbar .navbar-brand,
        .admin-view-code .navbar .navbar-text {
          color: rgba(255,255,255,0.9) !important;
        }
        .admin-view-code .navbar .nav-link:hover {
          color: #fff !important;
        }
        .admin-view-code .navbar .nav-link.active {
          color: #fff !important;
          font-weight: bold;
        }
        .submission-info {
          background: #f8f9fa;
          padding: 20px;
          border-radius: 8px;
          margin-bottom: 20px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }
        .status-badge {
          font-size: 1rem;
          padding: 8px 15px;
          border-radius: 50px;
          color: white;
          font-weight: 500;
          display: inline-block;
        }
        .status-accepted { background-color: #198754; }
        .status-wrong { background-color: #dc3545; }
        .status-pending { background-color: #ffc107; color: black; }
        
        .submission-info h5 {
          margin-bottom: 1rem;
          font-weight: 600;
          color: #333;
        }
        .submission-info p {
          line-height: 1.7;
          margin-bottom: 0;
        }
        .submission-info strong {
          color: #495057;
        }
        .score-badge {
          background-color: #0d6efd;
          color: white;
          font-weight: 500;
          padding: 5px 10px;
          border-radius: 20px;
          margin-bottom: 10px;
          display: inline-block;
        }
        .test-cases-bar {
          height: 8px;
          border-radius: 4px;
          background-color: #e9ecef;
          margin-top: 5px;
          overflow: hidden;
        }
        .test-cases-progress {
          height: 100%;
          background-color: #198754;
        }
        .container-fluid {
          max-width: 100% !important;
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
      `}</style>

      <div className="admin-view-code">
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

        <div className="container-fluid mt-4">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h1>View Submission</h1>
            <Link to={`/admin/contest/${submission.contest_id}/submissions`} className="btn btn-secondary">Back to Submissions</Link>
          </div>

          <div className="row">
            <div className="col-md-8">
              <div className="submission-info">
                <div className="row mb-3">
                  <div className="col-md-6">
                    <h5>Submission Details</h5>
                    <p>
                      <strong>Student:</strong> {submission.users.full_name}<br />
                      <strong>Contest:</strong> {submission.contest_title}<br />
                      <strong>Problem:</strong> {submission.problem_title}<br />
                      <strong>Language:</strong> {submission.language}<br />
                      <strong>Submitted:</strong> {formatDate(submission.submitted_at)}
                    </p>
                  </div>
                  <div className="col-md-6">
                    <div className="text-md-end">
                      <span className="score-badge">
                        Score: {score.toFixed(1)}/100
                      </span>
                      <p>
                        <strong>Time Taken:</strong> {timeTaken} <small className="text-muted">(from contest start)</small>
                      </p>
                      <span className={`status-badge ${statusBadge.class}`}>
                        {statusBadge.text}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="mt-3">
                  <strong>Test Cases:</strong> 
                  {passedTestCases} / {totalTestCases} passed 
                  ({testCasePercentage}%)
                  <div className="test-cases-bar">
                    <div className="test-cases-progress" style={{width: `${testCasePercentage}%`}}></div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-header">
                  <h5 className="card-title mb-0">Submitted Code</h5>
                </div>
                <div className="card-body">
                  <CodeMirror
                    value={submission.code}
                    theme={dracula}
                    extensions={getLanguageExtension(submission.language)}
                    readOnly={true}
                    height="auto"
                    minHeight="500px"
                  />
                </div>
              </div>
            </div>
            
            <div className="col-md-4">
              <div className="card">
                <div className="card-header">
                  <h5 className="card-title mb-0">Submission Analysis</h5>
                </div>
                <div className="card-body">
                  <div className="mb-3">
                    <strong>Status:</strong>
                    <span className={`${
                      statusBadge.class === 'status-wrong' ? 'text-danger' :
                      statusBadge.class === 'status-accepted' ? 'text-success' :
                      'text-warning'
                    } ms-2`}>
                      {statusBadge.text}
                    </span>
                  </div>
                  
                  <div className="mb-3">
                    <strong>Test Cases:</strong>
                    <div className="d-flex justify-content-between">
                      <span>Passed: <span className="text-success">{passedTestCases}</span></span>
                      <span>Failed: <span className="text-danger">{totalTestCases - passedTestCases}</span></span>
                      <span>Total: {totalTestCases}</span>
                    </div>
                  </div>
                  
                  <div className="mb-3">
                    <strong>Submission Time:</strong>
                    <div>{formatDate(submission.submitted_at)}</div>
                  </div>
                  
                  <div>
                    <strong>Time Taken:</strong>
                    <div>
                      {timeTaken} <small className="text-muted">(from contest start)</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
