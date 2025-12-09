import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export default function AdminLogin() {
  const navigate = useNavigate()

  useEffect(() => {
    // No special body class required; keep global CSS
  }, [])

  return (
    <div>
      <style>{`
        .login-container { max-width: 400px; margin: 50px auto; padding: 20px; background:#fff; border-radius:8px; box-shadow:0 2px 10px rgba(0,0,0,0.1); }
        .error-message { animation: fadeIn .5s ease-in-out; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(-10px); } to { opacity:1; transform:translateY(0); } }
        .navbar { background:#1a1a1a!important; box-shadow:0 2px 8px rgba(0,0,0,0.15); border-bottom:1px solid rgba(255,255,255,0.05); }
        .navbar-brand img { height:48px; }
        .navbar .nav-link, .navbar .navbar-brand, .navbar .navbar-text { color:rgba(255,255,255,0.9)!important; }
        .navbar .nav-link:hover { color:#fff!important; }
      `}</style>

      <nav className="navbar navbar-expand-lg navbar-dark">
        <div className="container-fluid">
          <a className="navbar-brand" href="/react-codinger/">
            <img src="/react-codinger/images/LNCT-Logo.png" alt="LNCT Logo" />
          </a>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav ms-auto">
              <li className="nav-item">
                <a className="nav-link" href="/react-codinger/">Home</a>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <div className="container-fluid">
        <div className="login-container">
          <h2 className="text-center mb-4">Admin Login</h2>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              // Simple redirect without authentication for demo purposes
              navigate('/admin')
            }}
          >
            <div className="mb-3">
              <label htmlFor="username" className="form-label">Username</label>
              <input type="text" className="form-control" id="username" name="username" required />
            </div>
            <div className="mb-3">
              <label htmlFor="password" className="form-label">Password</label>
              <input type="password" className="form-control" id="password" name="password" required />
            </div>
            <button type="submit" className="btn btn-primary w-100">Login</button>
          </form>

          <div className="text-center mt-3">
            <small className="text-muted">Default credentials: admin / admin123</small>
          </div>
          <div className="emergency-login text-center mt-2">
            <a href="/codinger/cadmin/login_direct.php">Having trouble? Try emergency login</a>
          </div>
        </div>
      </div>
    </div>
  )
}

