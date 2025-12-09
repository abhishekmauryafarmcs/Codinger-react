import { useNavigate, Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'

export default function AdminManageProblems() {
  const navigate = useNavigate()
  
  const [problems, setProblems] = useState([])
  const [loading, setLoading] = useState(true)
  
  const [categories] = useState(['Array', 'Tree', 'Dynamic Programming', 'Graph', 'String', 'Sorting', 'Searching'])
  const [searchTerm, setSearchTerm] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [activeTab, setActiveTab] = useState('basic')
  const [editingProblem, setEditingProblem] = useState(null)
  const [newProblem, setNewProblem] = useState({
    title: '',
    description: '',
    input_format: '',
    output_format: '',
    constraints: '',
    points: 10,
    category: '',
    difficulty: 'Easy',
    problem_type: 'algorithm',
    time_limit: 1,
    memory_limit: 256
  })
  const [testCases, setTestCases] = useState([
    { id: 1, input: 'Sample input', expected_output: 'Sample output', is_visible: true }
  ])
  const [errors, setErrors] = useState([])
  const [success, setSuccess] = useState('')
  const [currentPage] = useState('manage_problems')

  // Fetch problems from Supabase
  useEffect(() => {
    fetchProblems()
  }, [])

  const fetchProblems = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('problems')
        .select('*')
        .order('created_at', { ascending: false })
      
      if (error) throw error
      setProblems(data || [])
    } catch (error) {
      setErrors(['Error fetching problems: ' + error.message])
      setTimeout(() => setErrors([]), 5000)
    } finally {
      setLoading(false)
    }
  }

  const handleEditProblem = async (problem) => {
    setEditingProblem(problem)
    setNewProblem({
      title: problem.title || '',
      description: problem.description || '',
      input_format: problem.input_format || '',
      output_format: problem.output_format || '',
      constraints: problem.constraints || '',
      points: problem.points || 10,
      category: problem.category || '',
      difficulty: problem.difficulty || 'Easy',
      problem_type: problem.problem_type || 'algorithm',
      time_limit: problem.time_limit || 1,
      memory_limit: problem.memory_limit || 256
    })
    
    // Fetch test cases for this problem
    try {
      const { data: testCasesData, error } = await supabase
        .from('test_cases')
        .select('*')
        .eq('problem_id', problem.id)
        .order('id', { ascending: true })
      
      if (error) throw error
      
      if (testCasesData && testCasesData.length > 0) {
        setTestCases(testCasesData.map(tc => ({
          id: tc.id,
          input: tc.input,
          expected_output: tc.expected_output,
          is_visible: tc.is_visible
        })))
      } else {
        setTestCases([
          { id: 1, input: 'Sample input', expected_output: 'Sample output', is_visible: true }
        ])
      }
    } catch (error) {
      console.error('Error fetching test cases:', error)
      setTestCases([
        { id: 1, input: 'Sample input', expected_output: 'Sample output', is_visible: true }
      ])
    }
    
    setActiveTab('basic')
    setShowAddModal(true)
  }

  const handleAddProblem = async (e) => {
    e.preventDefault()
    setErrors([])
    
    const newErrors = []
    if (!newProblem.title) newErrors.push("Title is required")
    if (!newProblem.description) newErrors.push("Description is required")
    if (!newProblem.input_format) newErrors.push("Input format is required")
    if (!newProblem.output_format) newErrors.push("Output format is required")
    if (!newProblem.constraints) newErrors.push("Constraints are required")
    if (newProblem.points <= 0) newErrors.push("Points must be greater than 0")
    if (newProblem.time_limit <= 0) newErrors.push("Time limit must be greater than 0")
    if (newProblem.memory_limit <= 0) newErrors.push("Memory limit must be greater than 0")
    
    // Validate test cases
    const validTestCases = testCases.filter(tc => tc.input.trim() && tc.expected_output.trim())
    if (validTestCases.length === 0) {
      newErrors.push("At least one test case with input and output is required")
    }
    
    if (newErrors.length > 0) {
      setErrors(newErrors)
      return
    }
    
    try {
      let problemData, problemError
      
      if (editingProblem) {
        // Update existing problem
        const { data, error } = await supabase
          .from('problems')
          .update({
            title: newProblem.title,
            description: newProblem.description,
            input_format: newProblem.input_format,
            output_format: newProblem.output_format,
            constraints: newProblem.constraints,
            points: newProblem.points,
            category: newProblem.category,
            difficulty: newProblem.difficulty,
            problem_type: newProblem.problem_type,
            time_limit: newProblem.time_limit,
            memory_limit: newProblem.memory_limit
          })
          .eq('id', editingProblem.id)
          .select()
        
        problemData = data
        problemError = error
      } else {
        // Insert new problem
        const { data, error } = await supabase
          .from('problems')
          .insert([{
            title: newProblem.title,
            description: newProblem.description,
            input_format: newProblem.input_format,
            output_format: newProblem.output_format,
            constraints: newProblem.constraints,
            points: newProblem.points,
            category: newProblem.category,
            difficulty: newProblem.difficulty,
            problem_type: newProblem.problem_type,
            time_limit: newProblem.time_limit,
            memory_limit: newProblem.memory_limit,
            created_at: new Date().toISOString()
          }])
          .select()
        
        problemData = data
        problemError = error
      }
      
      if (problemError) throw problemError
      
      // Handle test cases
      const validTestCases = testCases.filter(tc => tc.input.trim() && tc.expected_output.trim())
      
      if (editingProblem) {
        // Delete old test cases first
        const { error: deleteError } = await supabase
          .from('test_cases')
          .delete()
          .eq('problem_id', editingProblem.id)
        
        if (deleteError) throw deleteError
      }
      
      // Insert new test cases
      if (validTestCases.length > 0) {
        const testCasesData = validTestCases.map(tc => ({
          problem_id: problemData[0].id,
          input: tc.input,
          expected_output: tc.expected_output,
          is_visible: tc.is_visible
        }))
        
        const { error: testCasesError } = await supabase
          .from('test_cases')
          .insert(testCasesData)
        
        if (testCasesError) throw testCasesError
      }
      
      // Refresh problems list
      await fetchProblems()
      
      setSuccess(editingProblem ? 'Problem updated successfully!' : 'Problem added successfully!')
      setShowAddModal(false)
      setActiveTab('basic')
      setEditingProblem(null)
      setNewProblem({
        title: '',
        description: '',
        input_format: '',
        output_format: '',
        constraints: '',
        points: 10,
        category: '',
        difficulty: 'Easy',
        problem_type: 'algorithm',
        time_limit: 1,
        memory_limit: 256
      })
      setTestCases([
        { id: 1, input: 'Sample input', expected_output: 'Sample output', is_visible: true }
      ])
      setTimeout(() => setSuccess(''), 3000)
    } catch (error) {
      setErrors(['Error adding problem: ' + error.message])
    }
  }
  
  const handleTabNavigation = (tabName) => {
    setActiveTab(tabName)
  }
  
  const addTestCase = () => {
    const newId = Math.max(...testCases.map(tc => tc.id), 0) + 1
    setTestCases(prev => [...prev, {
      id: newId,
      input: '',
      expected_output: '',
      is_visible: false
    }])
  }
  
  const removeTestCase = (id) => {
    if (testCases.length > 1) {
      setTestCases(prev => prev.filter(tc => tc.id !== id))
    }
  }
  
  const updateTestCase = (id, field, value) => {
    setTestCases(prev => prev.map(tc => 
      tc.id === id ? { ...tc, [field]: value } : tc
    ))
  }
  
  const handleDeleteProblem = async (problemId) => {
    if (window.confirm('Are you sure you want to delete this problem? This action cannot be undone.')) {
      try {
        // Delete test cases first (foreign key constraint)
        const { error: testCasesError } = await supabase
          .from('test_cases')
          .delete()
          .eq('problem_id', problemId)
        
        if (testCasesError) throw testCasesError
        
        // Delete the problem
        const { error: problemError } = await supabase
          .from('problems')
          .delete()
          .eq('id', problemId)
        
        if (problemError) throw problemError
        
        // Refresh problems list
        await fetchProblems()
        
        setSuccess('Problem deleted successfully!')
        setTimeout(() => setSuccess(''), 3000)
      } catch (error) {
        setErrors(['Error deleting problem: ' + error.message])
        setTimeout(() => setErrors([]), 5000)
      }
    }
  }
  
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setNewProblem(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }
  
  const getNavLinkClass = (path) => {
    return currentPage === path ? 'nav-link active' : 'nav-link'
  }

  const handleLogout = () => {
    // Clear any authentication state
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    // Navigate to home page
    navigate('/')
  }

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'Easy': return 'success'
      case 'Medium': return 'warning'
      case 'Hard': return 'danger'
      default: return 'secondary'
    }
  }
  
  // Filter problems based on search and filters
  const filteredProblems = problems.filter(problem => {
    const matchesSearch = problem.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         problem.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesDifficulty = !difficultyFilter || problem.difficulty === difficultyFilter
    const matchesCategory = !categoryFilter || problem.category === categoryFilter
    
    return matchesSearch && matchesDifficulty && matchesCategory
  })
  const problemItems = filteredProblems.map((problem) => (
    <div key={problem.id} className="col-md-6 col-lg-4">
      <div className="problem-card">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <h5 className="problem-title">{problem.title}</h5>
          <span className={`badge bg-${getDifficultyColor(problem.difficulty)}`}>
            {problem.difficulty}
          </span>
        </div>

        <p className="problem-description">{problem.description}</p>

        <div className="problem-meta">
          <div className="meta-item">
            <i className="bi bi-tag"></i> {problem.category}
          </div>
          <div className="meta-item">
            <i className="bi bi-star"></i> {problem.points} points
          </div>
          <div className="meta-item">
            <i className="bi bi-clock"></i> {problem.time_limit}s
          </div>
          <div className="meta-item">
            <i className="bi bi-memory"></i> {problem.memory_limit}MB
          </div>
        </div>

        <div className="problem-actions">
          <button className="btn btn-sm btn-primary" onClick={() => handleEditProblem(problem)}>
            <i className="bi bi-pencil"></i> Edit
          </button>
          <button className="btn btn-sm btn-info">
            <i className="bi bi-list-check"></i> Test Cases
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDeleteProblem(problem.id)}
          >
            <i className="bi bi-trash"></i> Delete
          </button>
        </div>
      </div>
    </div>
  ))
  
  return (
    <>
      <style>{`
        .admin-manage-problems .navbar {
          background: #1a1a1a !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          border-bottom: 1px solid rgba(255,255,255,0.05);
        }
        .admin-manage-problems .navbar-brand img {
          height: 48px;
        }
        .admin-manage-problems .navbar .nav-link,
        .admin-manage-problems .navbar .navbar-brand,
        .admin-manage-problems .navbar .navbar-text {
          color: rgba(255,255,255,0.9) !important;
        }
        .admin-manage-problems .navbar .nav-link:hover {
          color: #fff !important;
        }
        .admin-manage-problems .navbar .nav-link.active {
          color: #fff !important;
          font-weight: bold;
        }
        .admin-manage-problems .problem-card {
          background: #fff;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          margin-bottom: 20px;
          padding: 20px;
          border: 1px solid #e9ecef;
          transition: transform 0.2s;
        }
        .admin-manage-problems .problem-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0,0,0,0.1);
        }
        .admin-manage-problems .problem-title {
          font-weight: bold;
          color: #333;
          margin-bottom: 10px;
        }
        .admin-manage-problems .problem-description {
          color: #666;
          margin-bottom: 15px;
        }
        .admin-manage-problems .problem-meta {
          display: flex;
          gap: 15px;
          flex-wrap: wrap;
          margin-bottom: 15px;
        }
        .admin-manage-problems .meta-item {
          color: #666;
          font-size: 0.9rem;
        }
        .admin-manage-problems .problem-actions {
          display: flex;
          gap: 10px;
        }
        .admin-manage-problems .add-problem-form {
          background: #fff;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          padding: 20px;
          margin-bottom: 20px;
        }
        .admin-manage-problems .test-case {
          border-bottom: 1px solid #dee2e6;
          padding-bottom: 1.5rem;
          margin-bottom: 1.5rem;
        }
        .admin-manage-problems .test-case:last-child {
          border-bottom: none;
        }
        .admin-manage-problems .modal-xl {
          max-width: 1200px;
        }
        .admin-manage-problems .nav-tabs .nav-link {
          cursor: pointer;
        }
        .admin-manage-problems .nav-tabs .nav-link:hover {
          border-color: #e9ecef #e9ecef #dee2e6;
        }
        /* Full width styles from home page */
        .admin-manage-problems .container-fluid {
          max-width: 100% !important;
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
        .admin-manage-problems .hero-section .container-fluid,
        .admin-manage-problems .stats-section .container-fluid,
        .admin-manage-problems .why-lnct .container-fluid {
          padding-left: 1.25rem;
          padding-right: 1.25rem;
        }
      `}</style>
      
      <div className="admin-manage-problems">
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
          <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
            <h1 className="mb-0">Manage Problems</h1>
            <div className="d-flex gap-2">
              <button 
                className="btn btn-outline-secondary"
                onClick={() => navigate('/admin/bulk-upload')}
              >
                <i className="bi bi-upload"></i> Upload JSON
              </button>
              <button 
                className="btn btn-primary" 
                onClick={() => setShowAddModal(true)}
              >
                Add New Problem
              </button>
            </div>
          </div>
          
          {/* Search and Filter Section */}
          <div className="card mb-4">
            <div className="card-body">
              <div className="row">
                <div className="col-md-4">
                  <label className="form-label">Search Problems</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search by title or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Filter by Difficulty</label>
                  <select
                    className="form-select"
                    value={difficultyFilter}
                    onChange={(e) => setDifficultyFilter(e.target.value)}
                  >
                    <option value="">All Difficulties</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Filter by Category</label>
                  <select
                    className="form-select"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <option value="">All Categories</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
          
          {success && (
            <div className="alert alert-success alert-dismissible fade show" role="alert">
              {success}
              <button type="button" className="btn-close" onClick={() => setSuccess('')}></button>
            </div>
          )}
          
          {showAddModal && (
            <div className="add-problem-modal-backdrop">
              <div className="add-problem-modal">
                <div className="add-problem-modal-header">
                  <h5>{editingProblem ? 'Edit Problem' : 'Add New Problem'}</h5>
                  <button 
                    type="button" 
                    className="btn-close" 
                    onClick={() => {
                      setShowAddModal(false)
                      setActiveTab('basic')
                      setEditingProblem(null)
                      setErrors([])
                    }}
                  ></button>
                </div>
                <div className="add-problem-modal-body">
                  {errors.length > 0 && (
                    <div className="alert alert-danger alert-dismissible fade show" role="alert">
                      {errors.map((error, index) => (
                        <div key={index}>{error}</div>
                      ))}
                      <button type="button" className="btn-close" onClick={() => setErrors([])}></button>
                    </div>
                  )}
                  
                  {/* Tab Navigation */}
                  <ul className="nav nav-tabs mb-4" id="problemTabs" role="tablist">
                    <li className="nav-item" role="presentation">
                      <button 
                        className={`nav-link ${activeTab === 'basic' ? 'active' : ''}`}
                        onClick={() => handleTabNavigation('basic')}
                        type="button"
                      >
                        Basic Info
                      </button>
                    </li>
                    <li className="nav-item" role="presentation">
                      <button 
                        className={`nav-link ${activeTab === 'details' ? 'active' : ''}`}
                        onClick={() => handleTabNavigation('details')}
                        type="button"
                      >
                        Problem Details
                      </button>
                    </li>
                    <li className="nav-item" role="presentation">
                      <button 
                        className={`nav-link ${activeTab === 'test-cases' ? 'active' : ''}`}
                        onClick={() => handleTabNavigation('test-cases')}
                        type="button"
                      >
                        Test Cases
                      </button>
                    </li>
                  </ul>
                  
                  <form onSubmit={handleAddProblem}>
                    {/* Tab Content */}
                    <div className="tab-content" id="problemTabsContent">
                      {/* Basic Info Tab */}
                      {activeTab === 'basic' && (
                        <div className="row" >
                          <div className="col-md-6">
                            <div className="mb-3">
                              <label className="form-label">Problem Title</label>
                              <input
                                type="text"
                                className="form-control"
                                name="title"
                                value={newProblem.title}
                                onChange={handleInputChange}
                                required
                              />
                            </div>
                            <div className="mb-3">
                              <label className="form-label">Problem Description</label>
                              <textarea
                                className="form-control"
                                name="description"
                                rows="6"
                                value={newProblem.description}
                                onChange={handleInputChange}
                                required
                              />
                              <div className="form-text">Explain the problem clearly. You can use simple HTML formatting if needed.</div>
                            </div>
                          </div>
                          <div className="col-md-6">
                            <div className="row">
                              <div className="col-md-6">
                                <div className="mb-3">
                                  <label className="form-label">Difficulty Level</label>
                                  <select
                                    className="form-select"
                                    name="difficulty"
                                    value={newProblem.difficulty}
                                    onChange={handleInputChange}
                                    required
                                  >
                                    <option value="Easy">Easy</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Hard">Hard</option>
                                  </select>
                                </div>
                              </div>
                              <div className="col-md-6">
                                <div className="mb-3">
                                  <label className="form-label">Points</label>
                                  <input
                                    type="number"
                                    className="form-control"
                                    name="points"
                                    min="1"
                                    max="1000"
                                    value={newProblem.points}
                                    onChange={handleInputChange}
                                    required
                                  />
                                </div>
                              </div>
                            </div>
                            
                            <div className="row">
                              <div className="col-md-6">
                                <div className="mb-3">
                                  <label className="form-label">Problem Type</label>
                                  <select
                                    className="form-select"
                                    name="problem_type"
                                    value={newProblem.problem_type}
                                    onChange={handleInputChange}
                                  >
                                    <option value="algorithm">Algorithm</option>
                                    <option value="data_structure">Data Structure</option>
                                    <option value="string">String Manipulation</option>
                                    <option value="math">Mathematical</option>
                                    <option value="dynamic_programming">Dynamic Programming</option>
                                    <option value="greedy">Greedy</option>
                                    <option value="graph">Graph Theory</option>
                                    <option value="sorting">Sorting & Searching</option>
                                    <option value="other">Other</option>
                                  </select>
                                </div>
                              </div>
                              <div className="col-md-6">
                                <div className="mb-3">
                                  <label className="form-label">Category</label>
                                  <input
                                    type="text"
                                    className="form-control"
                                    name="category"
                                    value={newProblem.category}
                                    onChange={handleInputChange}
                                    list="category-list"
                                  />
                                  <datalist id="category-list">
                                    {categories.map(cat => (
                                      <option key={cat} value={cat} />
                                    ))}
                                  </datalist>
                                </div>
                              </div>
                            </div>
                            
                            <div className="row">
                              <div className="col-md-6">
                                <div className="mb-3">
                                  <label className="form-label">Time Limit (seconds)</label>
                                  <input
                                    type="number"
                                    className="form-control"
                                    name="time_limit"
                                    min="1"
                                    max="10"
                                    value={newProblem.time_limit}
                                    onChange={handleInputChange}
                                    required
                                  />
                                </div>
                              </div>
                              <div className="col-md-6">
                                <div className="mb-3">
                                  <label className="form-label">Memory Limit (MB)</label>
                                  <input
                                    type="number"
                                    className="form-control"
                                    name="memory_limit"
                                    min="16"
                                    max="512"
                                    value={newProblem.memory_limit}
                                    onChange={handleInputChange}
                                    required
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* Problem Details Tab */}
                      {activeTab === 'details' && (
                        <div className="row">
                          <div className="col-md-6">
                            <div className="mb-3">
                              <label className="form-label">Input Format</label>
                              <textarea
                                className="form-control"
                                name="input_format"
                                rows="5"
                                value={newProblem.input_format}
                                onChange={handleInputChange}
                                required
                              />
                              <div className="form-text">Describe the format of the input that contestants will receive.</div>
                            </div>
                          </div>
                          <div className="col-md-6">
                            <div className="mb-3">
                              <label className="form-label">Output Format</label>
                              <textarea
                                className="form-control"
                                name="output_format"
                                rows="5"
                                value={newProblem.output_format}
                                onChange={handleInputChange}
                                required
                              />
                              <div className="form-text">Describe the expected format of the output that contestants should produce.</div>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {activeTab === 'details' && (
                        <div className="mb-3">
                          <label className="form-label">Constraints</label>
                          <textarea
                            className="form-control"
                            name="constraints"
                            rows="3"
                            value={newProblem.constraints}
                            onChange={handleInputChange}
                            required
                          />
                          <div className="form-text">Specify the constraints on input values, time and space complexity, etc.</div>
                        </div>
                      )}
                      
                      {/* Test Cases Tab */}
                      {activeTab === 'test-cases' && (
                        <div>
                          <div className="alert alert-info">
                            <i className="bi bi-info-circle"></i> The sample input/output is automatically added as a visible test case.
                            Add additional test cases below for more thorough testing.
                          </div>
                          
                          <div id="test-cases-container">
                            {testCases.map((testCase, index) => (
                              <div key={testCase.id} className="test-case mb-4 pb-4 border-bottom">
                                <input type="hidden" name="test_case_id[]" value={testCase.id} />
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                  <h5>Test Case #{index + 1}</h5>
                                  <div className="d-flex align-items-center">
                                    <div className="form-check me-3">
                                      <input
                                        className="form-check-input"
                                        type="checkbox"
                                        name="test_case_visible[]"
                                        checked={testCase.is_visible}
                                        onChange={(e) => updateTestCase(testCase.id, 'is_visible', e.target.checked)}
                                        id={`visible_${testCase.id}`}
                                      />
                                      <label className="form-check-label" htmlFor={`visible_${testCase.id}`}>
                                        Visible to contestants
                                      </label>
                                    </div>
                                    {testCases.length > 1 && (
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-danger"
                                        onClick={() => removeTestCase(testCase.id)}
                                      >
                                        <i className="bi bi-trash"></i> Remove
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <div className="row">
                                  <div className="col-md-6">
                                    <div className="mb-3">
                                      <label className="form-label">Input</label>
                                      <textarea
                                        className="form-control"
                                        name="test_case_input[]"
                                        rows="4"
                                        value={testCase.input}
                                        onChange={(e) => updateTestCase(testCase.id, 'input', e.target.value)}
                                        required
                                      />
                                    </div>
                                  </div>
                                  <div className="col-md-6">
                                    <div className="mb-3">
                                      <label className="form-label">Expected Output</label>
                                      <textarea
                                        className="form-control"
                                        name="test_case_output[]"
                                        rows="4"
                                        value={testCase.expected_output}
                                        onChange={(e) => updateTestCase(testCase.id, 'expected_output', e.target.value)}
                                        required
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={addTestCase}
                          >
                            <i className="bi bi-plus-circle"></i> Add Test Case
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <div className="d-flex justify-content-between mt-4">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setShowAddModal(false)
                          setActiveTab('basic')
                          setEditingProblem(null)
                          setErrors([])
                        }}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary">
                        {editingProblem ? 'Update Problem' : 'Add Problem'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
        
        <div className="row">
          {loading && (
            <div className="col-12 text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="mt-3 text-muted">Loading problems...</p>
            </div>
          )}

          {!loading && filteredProblems.length === 0 && (
            <div className="col-12">
              <div className="text-center py-5">
                <i className="bi bi-search" style={{ fontSize: '3rem', color: '#ccc' }}></i>
                <p className="text-muted mt-3">No problems found matching your criteria.</p>
              </div>
            </div>
          )}

          {!loading && filteredProblems.length > 0 && problemItems}
        </div>
      </div>
    </>
  )
}

