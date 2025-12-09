import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../../supabaseClient'

export default function AdminBulkUpload() {
  const navigate = useNavigate()
  
  const [bulkFileName, setBulkFileName] = useState('')
  const [bulkProblems, setBulkProblems] = useState([])
  const [bulkSummary, setBulkSummary] = useState(null)
  const [bulkErrors, setBulkErrors] = useState([])
  const [bulkUploading, setBulkUploading] = useState(false)
  const [success, setSuccess] = useState('')
  const [errors, setErrors] = useState([])

  const requiredProblemFields = [
    'title',
    'description',
    'input_format',
    'output_format',
    'constraints',
    'points',
    'category',
    'difficulty',
    'time_limit',
    'memory_limit'
  ]

  const parseBulkJson = (rawData) => {
    const parsed = Array.isArray(rawData?.problems)
      ? rawData.problems
      : Array.isArray(rawData)
        ? rawData
        : null

    if (!parsed) {
      return { problems: [], errors: ['JSON must be an array of problems or an object with a "problems" array.'] }
    }

    const errors = []
    const sanitized = parsed.map((problem, index) => {
      const missing = requiredProblemFields.filter(field => !problem || problem[field] === undefined || problem[field] === null || String(problem[field]).trim() === '')
      if (missing.length) {
        errors.push(`Problem #${index + 1}: Missing required field(s): ${missing.join(', ')}`)
      }

      const normalizedDifficulty = typeof problem?.difficulty === 'string'
        ? problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1).toLowerCase()
        : 'Easy'

      const normalized = {
        title: problem?.title?.trim() || '',
        description: problem?.description || '',
        input_format: problem?.input_format || '',
        output_format: problem?.output_format || '',
        constraints: problem?.constraints || '',
        points: Number(problem?.points) || 10,
        category: problem?.category || '',
        difficulty: ['Easy', 'Medium', 'Hard'].includes(normalizedDifficulty) ? normalizedDifficulty : 'Easy',
        problem_type: problem?.problem_type || 'algorithm',
        time_limit: Number(problem?.time_limit) || 1,
        memory_limit: Number(problem?.memory_limit) || 256,
        test_cases: Array.isArray(problem?.test_cases)
          ? problem.test_cases
              .filter(tc => tc && tc.input !== undefined && tc.expected_output !== undefined)
              .map(tc => ({
                input: String(tc.input),
                expected_output: String(tc.expected_output),
                is_visible: Boolean(tc.is_visible)
              }))
          : []
      }

      return normalized
    })

    return { problems: sanitized, errors }
  }

  const handleBulkFileChange = async (event) => {
    const file = event.target.files?.[0]
    setBulkErrors([])
    setBulkSummary(null)
    setBulkProblems([])
    setBulkFileName(file ? file.name : '')

    if (!file) {
      return
    }

    try {
      const text = await file.text()
      const json = JSON.parse(text)
      const { problems: parsedProblems, errors: parseErrors } = parseBulkJson(json)

      if (parseErrors.length) {
        setBulkErrors(parseErrors)
      }

      const validProblems = parsedProblems.filter(problem => requiredProblemFields.every(field => problem[field] !== '' && problem[field] !== null))
      setBulkProblems(validProblems)
      setBulkSummary({
        total: parsedProblems.length,
        valid: validProblems.length,
        testCases: validProblems.reduce((sum, p) => sum + (p.test_cases?.length || 0), 0)
      })
    } catch (error) {
      setBulkErrors([`Failed to parse JSON file: ${error.message}`])
    }
  }

  const uploadBulkProblems = async () => {
    if (!bulkProblems.length) {
      setBulkErrors(['No valid problems to upload. Please check your JSON file.'])
      return
    }

    setBulkUploading(true)
    setBulkErrors([])
    const failures = []
    let successCount = 0

    for (let i = 0; i < bulkProblems.length; i++) {
      const problem = bulkProblems[i]
      const { test_cases, ...problemFields } = problem
      try {
        const { data: problemData, error: problemError } = await supabase
          .from('problems')
          .insert([{ ...problemFields, created_at: new Date().toISOString() }])
          .select()

        if (problemError) throw problemError

        const createdProblem = problemData?.[0]
        if (createdProblem && test_cases?.length) {
          const { error: tcError } = await supabase
            .from('test_cases')
            .insert(test_cases.map(tc => ({
              problem_id: createdProblem.id,
              input: tc.input,
              expected_output: tc.expected_output,
              is_visible: tc.is_visible
            })))

          if (tcError) throw tcError
        }

        successCount += 1
      } catch (error) {
        failures.push(`Problem #${i + 1} (${problem.title || 'Untitled'}): ${error.message}`)
      }
    }

    if (successCount > 0) {
      setSuccess(`${successCount} problem${successCount === 1 ? '' : 's'} uploaded successfully!`)
    }

    if (failures.length) {
      setBulkErrors(failures)
    } else {
      setBulkErrors([])
      // Reset form after successful upload
      setBulkFileName('')
      setBulkProblems([])
      setBulkSummary(null)
    }

    setBulkUploading(false)
  }

  const getNavLinkClass = (page) => {
    return page === 'bulk_upload' ? 'nav-link active' : 'nav-link'
  }

  const handleLogout = () => {
    navigate('/')
  }

  return (
    <>
      <style>{`
        .admin-bulk-upload .navbar {
          background: #1a1a1a !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .admin-bulk-upload .navbar-brand {
          font-weight: 600;
          color: #fff !important;
        }
        .admin-bulk-upload .navbar-nav .nav-link {
          color: rgba(255,255,255,0.8) !important;
          transition: color 0.3s ease;
          padding: 0.5rem 1rem;
        }
        .admin-bulk-upload .navbar-nav .nav-link:hover {
          color: #fff !important;
        }
        .admin-bulk-upload .navbar-nav .nav-link.active {
          color: #0d6efd !important;
          background: rgba(13, 110, 253, 0.1);
          border-radius: 6px;
        }
        .upload-container {
          max-width: 800px;
          margin: 0 auto;
          padding: 2rem;
        }
        .upload-card {
          background: #fff;
          border-radius: 12px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.08);
          padding: 2rem;
          margin-bottom: 2rem;
        }
        .upload-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        .upload-header h1 {
          color: #1a1a1a;
          margin-bottom: 0.5rem;
        }
        .upload-header p {
          color: #6c757d;
          font-size: 1.1rem;
        }
        .json-example {
          background: #f8f9fa;
          padding: 1rem;
          border-radius: 0.375rem;
          font-size: 0.875rem;
          max-height: 300px;
          overflow-y: auto;
          border: 1px solid #e9ecef;
        }
        .file-upload-area {
          border: 2px dashed #dee2e6;
          border-radius: 8px;
          padding: 2rem;
          text-align: center;
          transition: border-color 0.3s ease;
        }
        .file-upload-area:hover {
          border-color: #0d6efd;
        }
        .file-upload-area.has-file {
          border-color: #28a745;
          background: rgba(40, 167, 69, 0.05);
        }
      `}</style>

      <div className="admin-bulk-upload">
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
                  <Link className={getNavLinkClass('bulk_upload')} to="/admin/bulk-upload">Bulk Upload</Link>
                </li>
              </ul>
              <ul className="navbar-nav ms-3">
                <li className="nav-item">
                  <button className="btn btn-outline-light btn-sm" onClick={handleLogout}>
                    <i className="bi bi-box-arrow-right"></i> Logout
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </nav>

        <div className="container-fluid py-4">
          <div className="upload-container">
            <div className="upload-header">
              <h1><i className="bi bi-upload me-2"></i>Bulk Problem Upload</h1>
              <p>Upload multiple problems at once using a JSON file</p>
            </div>

            {success && (
              <div className="alert alert-success alert-dismissible fade show" role="alert">
                {success}
                <button type="button" className="btn-close" onClick={() => setSuccess('')}></button>
              </div>
            )}

            {errors.length > 0 && (
              <div className="alert alert-danger alert-dismissible fade show" role="alert">
                {errors.map((error, index) => (
                  <div key={index}>{error}</div>
                ))}
                <button type="button" className="btn-close" onClick={() => setErrors([])}></button>
              </div>
            )}

            <div className="upload-card">
              <h5 className="mb-3">JSON Format Instructions</h5>
              <p className="text-muted mb-3">
                Upload a JSON file containing an array of problems (or an object with <code>"problems"</code> array).
                Each problem should include the required fields shown below. Optional <code>test_cases</code> array lets you specify
                inputs/outputs per problem.
              </p>
              
              <pre className="json-example">
{`{
  "problems": [
    {
      "title": "Sum of Numbers",
      "description": "Find the sum of N numbers...",
      "input_format": "First line contains N, followed by N numbers",
      "output_format": "Single integer representing the sum",
      "constraints": "1 <= N <= 1e5, 1 <= number <= 1e9",
      "points": 20,
      "category": "Array",
      "difficulty": "Easy",
      "problem_type": "algorithm",
      "time_limit": 1,
      "memory_limit": 256,
      "test_cases": [
        { 
          "input": "3\\n1 2 3", 
          "expected_output": "6", 
          "is_visible": true 
        }
      ]
    }
  ]
}`}
              </pre>

              <div className="file-upload-area mt-4">
                <label className="form-label fw-bold">Select JSON File</label>
                <input
                  type="file"
                  className="form-control"
                  accept="application/json,.json"
                  onChange={handleBulkFileChange}
                />
                {bulkFileName && (
                  <div className="mt-2">
                    <small className="text-success">
                      <i className="bi bi-check-circle"></i> Loaded file: {bulkFileName}
                    </small>
                  </div>
                )}
              </div>

              {bulkSummary && (
                <div className="alert alert-info mt-4">
                  <h6><i className="bi bi-info-circle me-2"></i>Upload Summary</h6>
                  <div className="mb-2">
                    <strong>Problems:</strong> {bulkSummary.valid} / {bulkSummary.total} valid problems
                  </div>
                  <div className="mb-2">
                    <strong>Test Cases:</strong> {bulkSummary.testCases} total test cases
                  </div>
                  {bulkSummary.valid === 0 && (
                    <div className="text-danger">
                      Please fix the errors below before uploading.
                    </div>
                  )}
                </div>
              )}

              {bulkErrors.length > 0 && (
                <div className="alert alert-danger mt-4" role="alert">
                  <h6><i className="bi bi-exclamation-triangle me-2"></i>Issues Found</h6>
                  <ul className="mb-0">
                    {bulkErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="d-flex justify-content-between mt-4">
                <Link to="/admin/problems" className="btn btn-secondary">
                  <i className="bi bi-arrow-left me-2"></i>Back to Manage Problems
                </Link>
                <button
                  className="btn btn-primary"
                  onClick={uploadBulkProblems}
                  disabled={bulkUploading || bulkProblems.length === 0}
                >
                  {bulkUploading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-upload me-2"></i>
                      Upload {bulkProblems.length || ''} Problems
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
