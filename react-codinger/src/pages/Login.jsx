import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Login() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    document.body.classList.add('auth-page')
    return () => document.body.classList.remove('auth-page')
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const enrollment = document.getElementById('enrollment')?.value?.trim()
    const password = document.getElementById('password')?.value?.trim()

    console.log('LOGIN attempt', { enrollment, password })

    if (!enrollment || !password) {
      console.warn('LOGIN missing fields', { enrollment, password })
      setError('Please enter both enrollment number and password')
      setLoading(false)
      return
    }

    if (password !== enrollment) {
      console.warn('LOGIN password mismatch', { enrollment, password })
      setError('Password must match your enrollment number')
      setLoading(false)
      return
    }

    try {
      // Check if user exists in DB
      const { data: users, error: userErr } = await supabase
        .from('users')
        .select('id,enrollment_number,full_name,email')
        .eq('enrollment_number', enrollment)
        .limit(1)

      console.log('LOGIN users query result', { users, userErr })

      if (userErr) { 
        setError('Login failed: ' + userErr.message); 
        setLoading(false)
        return 
      }
      
      const user = users && users.length ? users[0] : null
      if (!user) { 
        console.warn('LOGIN no user found for enrollment', enrollment)
        setError('No student found. Contact admin.'); 
        setLoading(false)
        return 
      }

      // Check if user is enrolled in contests
      const { data: enrollments, error: enrollErr } = await supabase
        .from('contest_participants')
        .select('id')
        .eq('enrollment_number', enrollment)
        .limit(1)

      console.log('LOGIN enrollments query result', { enrollments, enrollErr })

      if (enrollErr) { 
        setError('Login failed: ' + enrollErr.message); 
        setLoading(false)
        return 
      }
      
      if (!enrollments || enrollments.length === 0) { 
        console.warn('LOGIN user not enrolled in any contest', enrollment)
        setError('You are not enrolled in any contest. Contact admin.'); 
        setLoading(false)
        return 
      }

      // Pure DB login: store minimal user info in localStorage
      const sessionUser = {
        id: user.id,
        enrollment_number: user.enrollment_number,
        full_name: user.full_name,
        email: user.email || `${enrollment}@lnct.ac.in`
      }
      console.log('LOGIN success, storing sessionUser', sessionUser)
      window.localStorage.setItem('codinger_student', JSON.stringify(sessionUser))

      console.log('LOGIN navigating to student/dashboard route')
      navigate('/student/dashboard')
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
      console.error('LOGIN unexpected error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <style>{`
        .navbar { background:#1a1a1a!important; box-shadow:0 2px 8px rgba(0,0,0,0.15); border-bottom:1px solid rgba(255,255,255,0.05); }
        .navbar-brand img { height:48px; }
        .navbar .nav-link, .navbar .navbar-brand, .navbar .navbar-text { color:rgba(255,255,255,0.9)!important; }
        .navbar .nav-link:hover { color:#fff!important; }
        .auth-container { max-width:600px; margin:40px auto; }
        .auth-card { border:none; box-shadow:0 4px 6px rgba(0,0,0,0.1); border-radius:10px; }
        .auth-header { display:flex; align-items:center; gap:.75rem; padding:1.5rem; border-bottom:1px solid #eee; }
        .auth-header h2 { margin:0; }
        .form-control-icon { position:absolute; right:12px; top:50%; transform:translateY(-50%); color:#6c757d; }
      `}</style>

      <nav className="navbar navbar-expand-lg navbar-dark auth-navbar">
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
                <span className="nav-link active">Student Login</span>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <div className="container auth-container">
        <div className="card auth-card">
          <div className="auth-header">
            <i className="bi bi-box-arrow-in-right icon"></i>
            <h2>Student Login</h2>
          </div>
          <div className="p-4">
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}
            
            <form onSubmit={handleLogin}>
              <div className="form-floating mb-3 position-relative">
                <input 
                  type="text" 
                  className="form-control" 
                  id="enrollment" 
                  name="enrollment" 
                  placeholder="Enrollment Number" 
                  required 
                  disabled={loading}
                />
                <label htmlFor="enrollment">Enrollment Number</label>
                <span className="form-control-icon"><i className="bi bi-person-badge"></i></span>
              </div>
              
              <div className="form-floating mb-4 position-relative">
                <input 
                  type="password" 
                  className="form-control" 
                  id="password" 
                  name="password" 
                  placeholder="Password" 
                  required 
                  disabled={loading}
                />
                <label htmlFor="password">Password</label>
                <span className="form-control-icon"><i className="bi bi-lock"></i></span>
              </div>
              
              <button 
                type="submit" 
                className="btn btn-primary w-100 py-2" 
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Logging in...
                  </>
                ) : (
                  'Login'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      <footer className="text-center py-4 bg-white mt-4 border-top">
        <img src="/react-codinger/images/lnct-logo-footer-300x106-1.png" alt="LNCT Footer Logo" style={{ height: '40px' }} />
        <div className="mt-2 text-muted" style={{ fontSize: '.95rem' }}>
          © {new Date().getFullYear()} LNCT Group of Colleges. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
