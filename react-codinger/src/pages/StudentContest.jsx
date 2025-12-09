import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import CodeMirror from '@uiw/react-codemirror'
import { python } from '@codemirror/lang-python'
import { cpp } from '@codemirror/lang-cpp'
import { java } from '@codemirror/lang-java'
import { dracula } from '@uiw/codemirror-theme-dracula'
import axios from 'axios'
import confetti from 'canvas-confetti'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'

const PISTON_API_URL = 'https://emkc.org/api/v2/piston/execute'

const starterCode = {
  cpp: `#include <iostream>
using namespace std;

int main() {
    // Your code here
    return 0;
}`,
  java: `public class Solution {
    public static void main(String[] args) {
        // Your code here
    }
}`,
  python: `# Your code here
`
}

export default function StudentContest() {
  const { id } = useParams()
  const contestId = parseInt(id, 10)
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [contest, setContest] = useState(null)
  const [problems, setProblems] = useState([])
  const [selectedProblem, setSelectedProblem] = useState(null)
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('cpp')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  // Timer state
  const [timeRemaining, setTimeRemaining] = useState(null)
  const [contestEnded, setContestEnded] = useState(false)
  
  // Editor and output states
  const [running, setRunning] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [testResults, setTestResults] = useState([])
  const [customInput, setCustomInput] = useState('')
  const [customOutput, setCustomOutput] = useState('')
  const [activeTab, setActiveTab] = useState('testcases')
  const [editorFontSize, setEditorFontSize] = useState(16)
  
  // Test cases state
  const [testCases, setTestCases] = useState([])
  
  // Submission limits
  const [submissionLimit, setSubmissionLimit] = useState({ maxSubmissions: 0, submissionsUsed: 0 })
  const [splitPosition, setSplitPosition] = useState(() => {
    const saved = localStorage.getItem('contest_split_position')
    const value = saved ? parseFloat(saved) : 40
    return Number.isFinite(value) ? value : 40
  })
  
  const timerRef = useRef(null)
  const splitContainerRef = useRef(null)
  const isDraggingSplitter = useRef(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      
      // Check session
      const enrollment = localStorage.getItem('enrollment_number')
      if (!enrollment) { navigate('/login'); return }
      
      const { data: users } = await supabase
        .from('users')
        .select('id,full_name,enrollment_number')
        .eq('enrollment_number', enrollment)
        .limit(1)
      const u = users && users.length ? users[0] : null
      if (!u) { navigate('/login'); return }
      setUser(u)

      // Load contest
      const { data: cdata } = await supabase
        .from('contests')
        .select('*')
        .eq('id', contestId)
        .single()
      
      if (!cdata) {
        setError('Contest not found')
        setLoading(false)
        return
      }
      
      setContest(cdata)
      
      // Check contest status
      const now = new Date()
      const startTime = new Date(cdata.start_time)
      const endTime = new Date(cdata.end_time)
      
      if (now < startTime) {
        setError('Contest has not started yet')
        setLoading(false)
        return
      }
      
      if (now > endTime) {
        setContestEnded(true)
        setError('Contest has ended')
        setLoading(false)
        return
      }
      
      // Load problems
      const { data: cps } = await supabase
        .from('contest_problems')
        .select('problem_id')
        .eq('contest_id', contestId)
      const pids = (cps || []).map(r => r.problem_id)
      
      if (pids.length) {
        const { data: ps } = await supabase
          .from('problems')
          .select('*')
          .in('id', pids)
          .order('points')
        
        setProblems(ps || [])
        if (ps && ps.length) {
          setSelectedProblem(ps[0])
          setCode(starterCode[language])
        }
      } else {
        setProblems([])
      }
      
      setLoading(false)
    }
    
    if (!Number.isNaN(contestId)) load()
  }, [contestId, navigate, language])

  useEffect(() => {
    if (contest && !contestEnded) {
      const endTime = new Date(contest.end_time).getTime()
      
      const updateTimer = () => {
        const now = new Date().getTime()
        const distance = endTime - now
        
        if (distance < 0) {
          setContestEnded(true)
          setTimeRemaining('Contest Ended')
          if (timerRef.current) clearInterval(timerRef.current)
          setTimeout(() => navigate('/student/dashboard'), 3000)
        } else {
          const hours = Math.floor(distance / (1000 * 60 * 60))
          const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60))
          const seconds = Math.floor((distance % (1000 * 60)) / 1000)
          setTimeRemaining(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`)
        }
      }
      
      updateTimer()
      timerRef.current = setInterval(updateTimer, 1000)
      
      return () => {
        if (timerRef.current) clearInterval(timerRef.current)
      }
    }
  }, [contest, contestEnded, navigate])

  useEffect(() => {
    if (selectedProblem) {
      loadTestCases()
      loadSubmissionLimit()
      // Load saved code from localStorage
      const storageKey = `problem-${selectedProblem.id}-contest-${contestId}-user-${user?.id}-language-${language}-code`
      const savedCode = localStorage.getItem(storageKey)
      if (savedCode) {
        setCode(savedCode)
      } else {
        setCode(starterCode[language])
      }
    }
  }, [selectedProblem, contestId, user, language])

  const loadTestCases = async () => {
    if (!selectedProblem) return
    
    // Mock test cases - replace with actual API call
    setTestCases([
      {
        input: "5\n1 2 3 4 5",
        output: "15"
      }
    ])
  }

  const loadSubmissionLimit = async () => {
    if (!selectedProblem || !user) return
    
    // Mock submission limits - replace with actual API call
    setSubmissionLimit({
      maxSubmissions: 3,
      submissionsUsed: 0
    })
  }

  const saveCodeToStorage = () => {
    if (!selectedProblem || !user) return
    const storageKey = `problem-${selectedProblem.id}-contest-${contestId}-user-${user.id}-language-${language}-code`
    localStorage.setItem(storageKey, code)
  }

  const increaseFontSize = () => {
    setEditorFontSize((prev) => Math.min(prev + 1, 28))
  }

  const decreaseFontSize = () => {
    setEditorFontSize((prev) => Math.max(prev - 1, 12))
  }

  const clampSplit = (value) => Math.min(70, Math.max(25, value))

  const handleMouseMove = useCallback((event) => {
    if (!isDraggingSplitter.current || !splitContainerRef.current) return
    const containerRect = splitContainerRef.current.getBoundingClientRect()
    const relativeX = event.clientX - containerRect.left
    const percentage = (relativeX / containerRect.width) * 100
    const clamped = clampSplit(percentage)
    setSplitPosition((prev) => {
      if (Math.abs(prev - clamped) < 0.1) return prev
      return clamped
    })
  }, [])

  const stopDragging = useCallback(() => {
    if (isDraggingSplitter.current) {
      isDraggingSplitter.current = false
    }
  }, [])

  const startDragging = () => {
    isDraggingSplitter.current = true
  }

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', stopDragging)
    window.addEventListener('mouseleave', stopDragging)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', stopDragging)
      window.removeEventListener('mouseleave', stopDragging)
    }
  }, [handleMouseMove, stopDragging])

  useEffect(() => {
    localStorage.setItem('contest_split_position', String(splitPosition))
  }, [splitPosition])

  useEffect(() => {
    saveCodeToStorage()
  }, [code])

  const runCode = async () => {
    setRunning(true)
    setError('')
    
    try {
      // Updated language mappings - using commonly available Piston API versions
      const languageMap = {
        cpp: { language: 'cpp', version: '10.2.0' },
        java: { language: 'java', version: '15.0.2' },
        python: { language: 'python', version: '3.10.0' }
      }
      
      const config = languageMap[language]
      
      const requestData = {
        language: config.language,
        version: config.version,
        files: [{ name: 'main', content: code }],
        compile_timeout: 10000,
        run_timeout: 3000,
        compile_memory_limit: -1,
        run_memory_limit: -1
      }
      
      if (activeTab === 'custom') {
        // Run with custom input
        requestData.stdin = customInput
        const response = await axios.post(PISTON_API_URL, requestData)
        
        const result = response.data
        const output = result.run ? result.run.output : (result.stderr || 'No output')
        setCustomOutput(output)
        
        if (result.run && result.run.stderr) {
          setError(`Compilation/Runtime Error: ${result.run.stderr}`)
        }
      } else {
        // Run with test cases
        const results = []
        for (const testCase of testCases) {
          requestData.stdin = testCase.input
          const response = await axios.post(PISTON_API_URL, requestData)
          
          const result = response.data
          const output = result.run ? result.run.output : ''
          const error = result.run ? result.run.stderr : ''
          const executionTime = result.run ? result.run.time || 0 : 0
          
          // Normalize outputs for comparison (trim whitespace and newlines)
          const normalizedOutput = output.trim()
          const normalizedExpected = testCase.output.trim()
          const passed = normalizedOutput === normalizedExpected && !error
          
          results.push({
            testCase,
            output: normalizedOutput,
            error,
            executionTime,
            passed
          })
        }
        
        setTestResults(results)
      }
    } catch (err) {
      if (err.response && err.response.status === 400) {
        const errorData = err.response.data
        if (errorData.message) {
          setError(`API Error: ${errorData.message}`)
        } else {
          setError('Invalid language version or API request format. Please try again.')
        }
      } else if (err.response && err.response.status === 429) {
        setError('Too many requests. Please wait a moment and try again.')
      } else {
        setError(err.message || 'Error running code. Please check your code and try again.')
      }
    } finally {
      setRunning(false)
    }
  }

  const submitCode = async () => {
    if (!user || !selectedProblem) return
    
    const submissionsRemaining = submissionLimit.maxSubmissions - submissionLimit.submissionsUsed
    if (submissionLimit.maxSubmissions > 0 && submissionsRemaining <= 0) {
      setError('You have reached the maximum number of submissions for this problem')
      return
    }
    
    setSubmitting(true)
    setError('')
    
    try {
      // Updated language mappings - using commonly available Piston API versions
      const languageMap = {
        cpp: { language: 'cpp', version: '10.2.0' },
        java: { language: 'java', version: '15.0.2' },
        python: { language: 'python', version: '3.10.0' }
      }
      
      const config = languageMap[language]
      const results = []
      
      for (const testCase of testCases) {
        const requestData = {
          language: config.language,
          version: config.version,
          files: [{ name: 'main', content: code }],
          stdin: testCase.input,
          compile_timeout: 10000,
          run_timeout: 3000,
          compile_memory_limit: -1,
          run_memory_limit: -1
        }
        
        const response = await axios.post(PISTON_API_URL, requestData)
        
        const result = response.data
        const output = result.run ? result.run.output : ''
        const error = result.run ? result.run.stderr : ''
        const executionTime = result.run ? result.run.time || 0 : 0
        
        // Normalize outputs for comparison (trim whitespace and newlines)
        const normalizedOutput = output.trim()
        const normalizedExpected = testCase.output.trim()
        const passed = normalizedOutput === normalizedExpected && !error
        
        results.push({
          testCase,
          output: normalizedOutput,
          error,
          executionTime,
          passed
        })
      }
      
      setTestResults(results)
      
      const allPassed = results.every(r => r.passed)
      
      // Save submission to database
      const { error: submitError } = await supabase
        .from('submissions')
        .insert([{
          user_id: user.id,
          problem_id: selectedProblem.id,
          contest_id: contestId,
          code,
          language,
          status: allPassed ? 'accepted' : 'wrong_answer'
        }])
      
      if (submitError) throw submitError
      
      setSuccess(allPassed ? 'All test cases passed! 🎉' : 'Some test cases failed')
      
      // Update submission limit
      setSubmissionLimit(prev => ({
        ...prev,
        submissionsUsed: prev.submissionsUsed + 1
      }))
      
      // Trigger celebration if all passed
      if (allPassed) {
        triggerCelebration()
      }
      
    } catch (err) {
      if (err.response && err.response.status === 400) {
        const errorData = err.response.data
        if (errorData.message) {
          setError(`API Error: ${errorData.message}`)
        } else {
          setError('Invalid language version or API request format. Please try again.')
        }
      } else if (err.response && err.response.status === 429) {
        setError('Too many requests. Please wait a moment and try again.')
      } else {
        setError(err.message || 'Error submitting code. Please check your code and try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const triggerCelebration = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    })
    
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0 }
      })
    }, 250)
    
    setTimeout(() => {
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1 }
      })
    }, 400)
    
    setTimeout(() => {
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 }
      })
    }, 600)
  }

  const exitContest = () => {
    if (window.confirm('Are you sure you want to exit this contest? Once you exit, you will NOT be able to re-enter!')) {
      navigate('/student/dashboard')
    }
  }

  const getLanguageExtension = () => {
    switch (language) {
      case 'python': return python()
      case 'cpp': return cpp()
      case 'java': return java()
      default: return python()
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

  if (error && !contest) {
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
    <div>
      <style>{`
        body { padding-top: 70px; background-color: #f8f9fa; }
        .contest-navbar { background: #1a1a1a !important; box-shadow: 0 2px 8px rgba(0,0,0,0.15); border-bottom: 1px solid rgba(255,255,255,0.05); }
        .contest-navbar .contest-navbar-inner { display: flex; align-items: center; gap: 1rem; position: relative; }
        .contest-navbar .contest-logo-link img { height: 48px; object-fit: contain; }
        .contest-navbar .contest-logo-link { display: inline-flex; align-items: center; }
        .contest-navbar .contest-actions { display: inline-flex; align-items: center; gap: 1rem; color: rgba(255,255,255,0.9); }
        .contest-navbar .contest-actions .nav-link { color: rgba(255,255,255,0.9) !important; margin-bottom: 0; }
        .contest-navbar .contest-actions .nav-link:hover { color: #fff !important; }
        .problem-section { height: calc(100vh - 156px); overflow-y: auto; position: relative; scroll-behavior: smooth; }
        .problem-content { padding: 20px; background: #fff; border-radius: 8px; min-height: calc(100vh - 156px); }
        .problems-navigation-wrapper { position: sticky; top: 0; z-index: 100; background: #f8f9fa; padding: 10px; border-bottom: 1px solid #dee2e6; box-shadow: 0 2px 4px rgba(0,0,0,0.1); max-height: calc(100vh - 156px); overflow-y: auto; }
        .problems-navigation-wrapper .list-group { margin-bottom: 0; }
        .list-group-item { border: 1px solid #dee2e6; margin-bottom: 4px; transition: all 0.3s ease; }
        .list-group-item:hover { background-color: #e9ecef; transform: translateX(5px); }
        .list-group-item.active { background-color: #0d6efd; border-color: #0d6efd; color: white; transform: translateX(10px); }
        .problem-title { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
        .section-title { color: #2c3e50; margin: 20px 0 10px 0; font-weight: 600; }
        .example-section { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; }
        .example-box { background: white; padding: 15px; border-radius: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
        .example-pre { background: #f8f9fa; padding: 10px; border-radius: 4px; margin: 10px 0; border: 1px solid #e9ecef; }
        .test-case { margin: 10px 0; padding: 15px; border-radius: 5px; border: 1px solid #ddd; }
        .test-case.passed { background-color: #d4edda; border-color: #c3e6cb; }
        .test-case.failed { background-color: #f8d7da; border-color: #f5c6cb; }
        .custom-input { height: 100px; font-family: monospace; }
        .output-section { background: #1e1e1e; color: #fff; padding: 15px; border-radius: 4px; font-family: monospace; min-height: 100px; max-height: 200px; overflow-y: auto; }
        .error-output { color: #721c24; background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 10px 0; }
        .success-output { color: #69db7c; }
        .format-box { background: #f8f9fa; padding: 15px; border-radius: 6px; font-family: monospace; white-space: pre-wrap; border: 1px solid #e9ecef; }
        .navbar-timer { color: rgba(255,255,255,0.9); }
        .timer-warning { color: #ffc107 !important; }
        .timer-danger { color: #dc3545 !important; animation: blink 1s infinite; }
        @keyframes blink { 50% { opacity: 0.5; } }
        .overall-result { margin: 20px 0; padding: 15px; border-radius: 5px; text-align: center; font-size: 1.2em; }
        .overall-result.passed { background-color: #d4edda; border-color: #c3e6cb; color: #155724; }
        .overall-result.failed { background-color: #f8d7da; border-color: #f5c6cb; color: #721c24; }
        .contest-split-container { display: flex; flex-wrap: nowrap; min-height: calc(100vh - 156px); }
        .contest-split-container .split-panel { min-width: 0; }
        .splitter-handle { width: 14px; cursor: col-resize; display: flex; align-items: center; justify-content: center; user-select: none; }
        .splitter-handle button { border: none; background: transparent; color: #6c757d; cursor: inherit; padding: 0; }
        .splitter-handle:hover button { color: #0d6efd; }
        @media (max-width: 991px) {
          .contest-split-container { flex-direction: column; }
          .splitter-handle { width: 100%; height: 12px; cursor: row-resize; }
        }
      `}</style>

      <nav className="contest-navbar navbar navbar-dark fixed-top">
        <div className="container-fluid px-4 contest-navbar-inner">
          <a className="contest-logo-link" href="/react-codinger/">
            <img src="/react-codinger/images/LNCT-Logo.png" alt="LNCT Logo" />
          </a>

          <div className="navbar-timer flex-grow-1 d-flex justify-content-center">
            <div id="contestTimer" className={`text-warning ${timeRemaining && timeRemaining.includes('00:') ? 'timer-danger' : timeRemaining && timeRemaining.includes('00:0') ? 'timer-warning' : ''}`}>
              Time Remaining: <span id="timer">{timeRemaining || 'Loading...'}</span>
            </div>
          </div>

          <div className="contest-actions ms-auto">
            <span className="nav-link">Welcome, {user?.full_name || 'Student'}</span>
            <button className="btn btn-outline-danger" onClick={exitContest}>
              <i className="bi bi-box-arrow-right"></i> Exit Contest
            </button>
          </div>
        </div>
      </nav>

      <div className="container-fluid py-4">
        <div
          className="contest-split-container"
          ref={splitContainerRef}
        >
          {/* Problem Description Section (Left Side) */}
          <div
            className="split-panel"
            style={{ flexBasis: `${splitPosition}%`, maxWidth: `${splitPosition}%` }}
          >
            <div className="card problem-section">
              <div className="card-body p-0">
                {/* Problems Navigation */}
                <div className="problems-navigation-wrapper">
                  <div className="list-group">
                    {problems.map((problem, index) => (
                      <button
                        key={problem.id}
                        className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center ${selectedProblem?.id === problem.id ? 'active' : ''}`}
                        onClick={() => setSelectedProblem(problem)}
                      >
                        <div className="d-flex align-items-center">
                          <span className="me-2">{index + 1}.</span>
                          <span>{problem.title}</span>
                        </div>
                        <span className="badge bg-primary rounded-pill">{problem.points} points</span>
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* Problem Details */}
                <div className="problem-content">
                  {selectedProblem && (
                    <>
                      <h3 className="problem-title mb-4">{selectedProblem.title}</h3>
                      
                      <div className="problem-section-content">
                        <h5 className="section-title">Problem Statement</h5>
                        <div className="mb-4" dangerouslySetInnerHTML={{ __html: selectedProblem.description || 'No description available' }} />
                        
                        <h5 className="section-title">Input Format</h5>
                        <div className="format-box mb-4" dangerouslySetInnerHTML={{ __html: selectedProblem.input_format || 'No input format specified' }} />
                        
                        <h5 className="section-title">Output Format</h5>
                        <div className="format-box mb-4" dangerouslySetInnerHTML={{ __html: selectedProblem.output_format || 'No output format specified' }} />
                        
                        <h5 className="section-title">Constraints</h5>
                        <div className="format-box mb-4" dangerouslySetInnerHTML={{ __html: selectedProblem.constraints || 'No constraints specified' }} />
                        
                        <div className="example-section">
                          <h5 className="section-title">Examples</h5>
                          {testCases.map((testCase, index) => (
                            <div key={index} className="example-box mb-3">
                              <div className="d-flex justify-content-between">
                                <h6 className="mb-2">Test Case {index + 1}</h6>
                              </div>
                              <div className="example-input">
                                <strong>Input:</strong>
                                <pre className="example-pre">{testCase.input}</pre>
                              </div>
                              <div className="example-output">
                                <strong>Output:</strong>
                                <pre className="example-pre">{testCase.output}</pre>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div
            className="splitter-handle"
            role="separator"
            aria-label="Resize panels"
            title="Drag to resize problem and editor panels"
            onMouseDown={startDragging}
          >
            <button
              type="button"
              title="Drag to resize problem and editor panels"
              aria-label="Drag to resize problem and editor panels"
            >
              <i className="bi bi-arrow-bar-left"></i>
              <i className="bi bi-arrow-bar-right"></i>
            </button>
          </div>

          {/* Code Editor Section (Right Side) */}
          <div
            className="split-panel"
            style={{ flexBasis: `${100 - splitPosition}%`, maxWidth: `${100 - splitPosition}%` }}
          >
            <div className="card">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <select className="form-select" value={language} onChange={(e) => setLanguage(e.target.value)}>
                      <option value="cpp">C++</option>
                      <option value="java">Java</option>
                      <option value="python">Python</option>
                    </select>
                    {language === 'java' && (
                      <div className="text-muted mt-1" style={{ fontSize: '0.8rem' }}>
                        <i className="bi bi-info-circle"></i> Java submissions must use <code>public class Solution</code>
                      </div>
                    )}
                  </div>
                  <div className="d-flex align-items-center flex-wrap justify-content-end">
                    <div className="btn-group me-2" role="group" aria-label="Editor font size controls">
                      <button className="btn btn-outline-secondary" onClick={decreaseFontSize} title="Decrease font size">
                        <i className="bi bi-dash"></i>
                      </button>
                      <span className="btn btn-outline-secondary disabled" style={{ minWidth: '60px' }}>
                        {editorFontSize}px
                      </span>
                      <button className="btn btn-outline-secondary" onClick={increaseFontSize} title="Increase font size">
                        <i className="bi bi-plus"></i>
                      </button>
                    </div>
                    <button className="btn btn-primary me-2" onClick={runCode} disabled={running}>
                      {running ? 'Running...' : 'Run Code'}
                    </button>
                    <button className="btn btn-success" onClick={submitCode} disabled={submitting || !selectedProblem}>
                      {submitting ? 'Submitting...' : 'Submit'}
                    </button>
                    <div className="ms-3 small mt-2 mt-lg-0 text-nowrap">
                      {submissionLimit.maxSubmissions === 0 ? (
                        <span><i className="bi bi-infinity"></i> Unlimited submissions allowed</span>
                      ) : (
                        <span className={submissionLimit.submissionsUsed >= submissionLimit.maxSubmissions ? 'text-danger' : 'text-success'}>
                          <i className="bi bi-check-circle"></i> {submissionLimit.submissionsUsed} of {submissionLimit.maxSubmissions} submissions used
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="code-editor-container">
                  <CodeMirror
                    value={code}
                    height="400px"
                    theme={dracula}
                    extensions={[getLanguageExtension()]}
                    style={{ fontSize: `${editorFontSize}px` }}
                    onChange={(value) => setCode(value)}
                  />
                </div>

                <ul className="nav nav-tabs mt-3" role="tablist">
                  <li className="nav-item">
                    <a className={`nav-link ${activeTab === 'testcases' ? 'active' : ''}`} onClick={() => setActiveTab('testcases')}>
                      Test Cases
                    </a>
                  </li>
                  <li className="nav-item">
                    <a className={`nav-link ${activeTab === 'custom' ? 'active' : ''}`} onClick={() => setActiveTab('custom')}>
                      Custom Input
                    </a>
                  </li>
                </ul>

                <div className="tab-content">
                  {activeTab === 'testcases' && (
                    <div className="tab-pane active">
                      {testResults.length > 0 ? (
                        <div>
                          <div className={`overall-result ${testResults.every(r => r.passed) ? 'passed' : 'failed'}`}>
                            <h4>{testResults.every(r => r.passed) ? '✅ All Test Cases Passed!' : '❌ Some Test Cases Failed'}</h4>
                            <div className="mt-3">
                              <strong>Test Cases:</strong> {testResults.filter(r => r.passed).length} / {testResults.length} passed
                            </div>
                          </div>
                          {testResults.map((result, index) => (
                            <div key={index} className={`test-case ${result.passed ? 'passed' : 'failed'}`}>
                              <strong>Test Case {index + 1}</strong>
                              <div>Status: {result.passed ? 'Passed ✅' : 'Failed ❌'}</div>
                              <div>Input:</div>
                              <pre>{result.testCase.input}</pre>
                              {!result.passed && (
                                <>
                                  <div>Expected Output:</div>
                                  <pre>{result.testCase.output}</pre>
                                  <div>Your Output:</div>
                                  <pre>{result.output || '(no output)'}</pre>
                                </>
                              )}
                              {result.error && <div className="error-output">Error: {result.error}</div>}
                              <div>Time: {result.executionTime}ms</div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center text-muted">
                          <i className="bi bi-info-circle"></i> Click "Run Code" to test your solution
                        </div>
                      )}
                    </div>
                  )}
                  
                  {activeTab === 'custom' && (
                    <div className="tab-pane active">
                      <textarea 
                        className="form-control custom-input mb-3" 
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        placeholder="Enter your input here..."
                      />
                      <div className="output-section">
                        {customOutput || <span className="text-muted">Output will appear here...</span>}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {error && (
        <div className="alert alert-danger position-fixed" style={{ top: '80px', right: '20px', zIndex: 9999, maxWidth: '400px' }}>
          <i className="bi bi-exclamation-triangle-fill"></i> {error}
        </div>
      )}
      
      {success && (
        <div className="alert alert-success position-fixed" style={{ top: '80px', right: '20px', zIndex: 9999, maxWidth: '400px' }}>
          <i className="bi bi-check-circle-fill"></i> {success}
        </div>
      )}
    </div>
  )
}
