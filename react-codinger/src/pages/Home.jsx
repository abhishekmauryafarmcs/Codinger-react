import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Home() {
  const navigate = useNavigate()
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const rocketContainerRef = useRef(null)
  const rocketRef = useRef(null)
  const brandTextRef = useRef(null)
  const loginBtnRef = useRef(null)
  const logoutBtnRef = useRef(null)

  useEffect(() => {
    const checkSession = () => {
      try {
        const stored = window.localStorage.getItem('codinger_student')
        setIsLoggedIn(!!stored)
      } catch {
        setIsLoggedIn(false)
      }
    }

    checkSession()
  }, [])

  useEffect(() => {
    const animateCountUp = (el, target, duration, prefix = '', suffix = '', decimals = 0) => {
      let start = 0
      let startTimestamp = null
      const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp
        const progress = Math.min((timestamp - startTimestamp) / duration, 1)
        let value = start + (target - start) * progress
        value = decimals > 0 ? value.toFixed(decimals) : Math.floor(value)
        el.textContent = `${prefix}${value}${suffix}`
        if (progress < 1) {
          window.requestAnimationFrame(step)
        } else {
          el.textContent = `${prefix}${target}${suffix}`
        }
      }
      window.requestAnimationFrame(step)
    }
    const els = document.querySelectorAll('.count-up')
    els.forEach((el) => {
      const target = parseFloat(el.getAttribute('data-target'))
      const prefix = el.getAttribute('data-prefix') || ''
      const suffix = el.getAttribute('data-suffix') || ''
      const decimals = target % 1 !== 0 ? 2 : 0
      animateCountUp(el, target, 1500, prefix, suffix, decimals)
    })
  }, [])

  useEffect(() => {
    if (isLoggedIn) {
      if (loginBtnRef.current) {
        loginBtnRef.current.style.display = 'block'
        setTimeout(() => loginBtnRef.current.classList.add('show'), 100)
      }
      if (logoutBtnRef.current) {
        logoutBtnRef.current.style.display = 'block'
        setTimeout(() => logoutBtnRef.current.classList.add('show'), 100)
      }
      return
    }
    const t = setTimeout(() => {
      const rocketContainer = rocketContainerRef.current
      const rocket = rocketRef.current
      const brandText = brandTextRef.current
      const loginBtn = loginBtnRef.current

      if (!rocketContainer || !rocket || !brandText || !loginBtn) return
      rocketContainer.style.opacity = '1'
      rocket.classList.add('rocket-fly')
      setTimeout(() => {
        brandText.classList.add('collision')
        rocketContainer.style.opacity = '0'
        setTimeout(() => {
          brandText.style.display = 'none'
        }, 500)
        loginBtn.style.display = 'block'
        setTimeout(() => loginBtn.classList.add('show'), 100)
      }, 2000)
    }, 1500)
    return () => clearTimeout(t)
  }, [isLoggedIn])

  return (
    <div>
      <style>{`
        body { background:#f5f7fa; font-family:'Inter',sans-serif; color:#222; line-height:1.6; }
        h1,h2,h3,h4,h5,h6 { font-family:'Playfair Display',serif; font-weight:700; }
        .nav-link,.navbar-brand { font-family:'Poppins',sans-serif; font-weight:500; }
        .lnct-navbar { background:#1a1a1a; box-shadow:0 2px 8px rgba(0,0,0,0.15); z-index:1000; border-bottom:1px solid rgba(255,255,255,0.05); }
        .lnct-navbar .navbar-brand img { height:48px; }
        .lnct-navbar .nav-link,.lnct-navbar .navbar-brand,.lnct-navbar .navbar-text { color:rgba(255,255,255,0.9)!important; }
        .lnct-navbar .nav-link:hover { color:#fff!important; }
        .hero-section { background:linear-gradient(120deg,rgb(57, 8, 81) 30%, #ff914d 100%); color:#fff; padding:4rem 0 2rem 0; position:relative; overflow:hidden; margin-bottom:30px; }
        .hero-section .hero-img-container { perspective:1000px; max-width:350px; margin:0 auto; }
        .hero-section .hero-img { max-width:100%; border-radius:1rem; box-shadow:0 8px 32px rgba(13,110,253,0.15); transition:transform .6s; transform-style:preserve-3d; backface-visibility:hidden; }
        .hero-section .hero-img-front { position:relative; z-index:2; }
        .hero-section .hero-img-back { position:absolute; top:0; left:0; transform:rotateY(180deg); }
        .hero-section .hero-img-container:hover .hero-img-front { transform:rotateY(180deg); }
        .hero-section .hero-img-container:hover .hero-img-back { transform:rotateY(0); }
        .hero-section h1 { font-size:2.8rem; font-weight:700; margin-bottom:1rem; letter-spacing:-1px; }
        .hero-section p { font-size:1.25rem; color:#e3e9f7; margin-bottom:2rem; }
        .stats-section { background:#eeebfb; padding:3rem 0 2rem 0; }
        .container, .container-fluid { max-width: 100% !important; }
        .hero-section .container-fluid, .stats-section .container-fluid, .why-lnct .container-fluid { padding-left: 1.25rem; padding-right: 1.25rem; }
        .stats-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(180px,1fr)); gap:2rem; margin:0 1rem; }
        .stat-item { background:#f0f6ff; border-radius:1rem; padding:2rem 1rem; text-align:center; box-shadow:0 2px 8px rgba(13,110,253,0.04); transition:transform .2s; }
        .stat-item:hover { transform:translateY(-6px) scale(1.03); }
        .stat-number { font-size:2.2rem; font-weight:700; color:#0d6efd; }
        .stat-label { color:#222; font-size:1.05rem; margin-top:.5rem; }
        .why-lnct { background:#f5f7fa; padding:3rem 0 2rem 0; }
        .why-lnct h2 { text-align:center; font-size:2.2rem; font-weight:700; color:#0d6efd; margin-bottom:2.5rem; }
        .features-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(280px,1fr)); gap:2rem; margin:0 1rem; }
        .feature-item { background:#fff; border-radius:1rem; box-shadow:0 2px 8px rgba(13,110,253,0.04); padding:2rem 1rem 1.5rem 1rem; text-align:center; transition:box-shadow .2s, transform .2s; }
        .feature-item:hover { box-shadow:0 8px 32px rgba(13,110,253,0.10); transform:translateY(-6px) scale(1.03); }
        .feature-image { width:100%; max-width:180px; height:120px; object-fit:cover; border-radius:.5rem; margin-bottom:1rem; box-shadow:0 2px 8px rgba(13,110,253,0.07); }
        .rocket-container { position:fixed; top:80px; right:-100px; z-index:9999; opacity:0; transition:opacity .5s ease; pointer-events:none; }
        .rocket { width:40px; height:60px; background:linear-gradient(45deg,#ff4757,#ff6b81); clip-path:polygon(50% 0%, 100% 100%, 0% 100%); position:relative; transform:rotate(45deg); filter:drop-shadow(0 0 10px rgba(255,71,87,.5)); }
        .rocket::before { content:''; position:absolute; bottom:-10px; left:50%; transform:translateX(-50%); width:20px; height:20px; background:#ff4757; border-radius:50%; }
        .smoke { position:absolute; bottom:-30px; left:50%; transform:translateX(-50%); width:8px; height:20px; background:rgba(255,255,255,.8); border-radius:50%; filter:blur(4px); animation:smoke .5s infinite; }
        .smoke::before,.smoke::after { content:''; position:absolute; width:8px; height:20px; background:rgba(255,255,255,.8); border-radius:50%; filter:blur(4px); }
        .smoke::before { left:-15px; animation:smoke .5s infinite .2s; }
        .smoke::after { right:-15px; animation:smoke .5s infinite .4s; }
        @keyframes smoke { 0%{ transform:translateY(0) scale(1); opacity:.8; } 100%{ transform:translateY(-20px) scale(2); opacity:0; } }
        .rocket-fly { animation:rocketFly 2s forwards; }
        @keyframes rocketFly { 0%{ transform:translateX(0) rotate(45deg); } 100%{ transform:translateX(-100vw) rotate(45deg); } }
        .navbar-brand { position:relative; transition:all .5s ease; }
        .navbar-brand.collision { animation:collision .5s ease; }
        @keyframes collision { 0%{ transform:scale(1); } 50%{ transform:scale(1.2); } 100%{ transform:scale(1); } }
        .login-btn { opacity:0; transform:scale(0); transition:all .5s ease; }
        .login-btn.show { opacity:1; transform:scale(1); }
      `}</style>

      <div className="rocket-container" ref={rocketContainerRef}>
        <div className="rocket" ref={rocketRef}>
          <div className="smoke"></div>
        </div>
      </div>

      <nav className="navbar lnct-navbar navbar-expand-lg navbar-light sticky-top">
        <div className="container">
          <a className="navbar-brand" href="#">
            <img src="/react-codinger/images/LNCT-Logo.png" alt="LNCT Logo" />
          </a>
          {!isLoggedIn && (
            <span className="navbar-text ms-2 fw-bold text-primary" ref={brandTextRef}>LNCT Group of Colleges</span>
          )}
          {isLoggedIn ? (
            <div className="ms-auto d-flex gap-2">
              <a href="/react-codinger/student/dashboard" className="btn btn-success login-btn" ref={loginBtnRef} style={{ display: 'none' }}>Dashboard</a>
              <button className="btn btn-danger login-btn" ref={logoutBtnRef} style={{ display: 'none' }} onClick={() => { window.localStorage.removeItem('codinger_student'); setIsLoggedIn(false); navigate('/login') }}>Logout</button>
            </div>
          ) : (
            <a href="/react-codinger/login" className="btn btn-primary login-btn ms-auto" ref={loginBtnRef} style={{ display: 'none' }}>Student Login</a>
          )}
        </div>
      </nav>

      <section className="hero-section">
        <div className="container-fluid">
          <div className="row align-items-center">
            <div className="col-lg-6">
              <h1>Central India's No.1 Engineering Institution</h1>
              <p>Synonymous with Excellence in Higher Education. 32+ Years of Academic Brilliance, Top Placements, and World-Class Infrastructure.</p>
              <a href="#why-lnct" className="btn btn-light btn-lg text-primary fw-bold shadow-sm">Why LNCT?</a>
            </div>
            <div className="col-lg-6 text-center">
              <div className="hero-img-container">
                <img src="/react-codinger/images/LNCT-Slider1-768x768.jpeg" alt="LNCT Campus" className="hero-img hero-img-front" />
                <img src="/react-codinger/images/LNCT-Slider2-768x768.jpeg" alt="LNCT Campus" className="hero-img hero-img-back" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="container-fluid">
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-number count-up" data-target="1.12" data-prefix="₹" data-suffix=" Cr.">0</div>
              <div className="stat-label">Offers For 2024 Batch</div>
            </div>
            <div className="stat-item">
              <div className="stat-number count-up" data-target="1600" data-suffix="+">0</div>
              <div className="stat-label">Total Offers in last 5 Years</div>
            </div>
            <div className="stat-item">
              <div className="stat-number count-up" data-target="9877" data-suffix="+">0</div>
              <div className="stat-label">Offers 10 Lakhs & Above</div>
            </div>
            <div className="stat-item">
              <div className="stat-number count-up" data-target="171">0</div>
              <div className="stat-label">NIRF All India Rank</div>
            </div>
            <div className="stat-item">
              <div className="stat-number count-up" data-target="500" data-suffix="+">0</div>
              <div className="stat-label">Top Recruiters</div>
            </div>
            <div className="stat-item">
              <div className="stat-number count-up" data-target="191" data-suffix="+">0</div>
              <div className="stat-label">Patent Publications</div>
            </div>
            <div className="stat-item">
              <div className="stat-number count-up" data-target="211" data-suffix="+">0</div>
              <div className="stat-label">Ph.D Faculties</div>
            </div>
          </div>
        </div>
      </section>

      <section className="why-lnct" id="why-lnct">
        <div className="container-fluid">
          <h2>WHY LNCT?</h2>
          <div className="features-grid">
            <div className="feature-item">
              <img src="/react-codinger/images/LNCT-Slider1-768x768.jpeg" alt="Infrastructure" className="feature-image" />
              <h3>State-of-the-Art Infrastructure</h3>
              <p>Best Infrastructure with State-of-the-Art laboratories, Latest Machines and Smart Classrooms with A/V facility.</p>
            </div>
            <div className="feature-item">
              <img src="/react-codinger/images/Side-Cover-1024x1024.jpeg" alt="Sports Facilities" className="feature-image" />
              <h3>Excellence in Sports</h3>
              <p>Producing National & International Players in Drop Row Ball, Base Ball, Throw Ball, Kabbaddi etc.</p>
            </div>
            <div className="feature-item">
              <img src="/react-codinger/images/32YRS-03-min-1024x1024.png" alt="Academic Excellence" className="feature-image" />
              <h3>32+ Years of Excellence</h3>
              <p>Highest Chancellor's Awards and Highest Placements in Central India.</p>
            </div>
            <div className="feature-item">
              <img src="/react-codinger/images/NBA-LOGO-2.png" alt="NBA Accreditation" className="feature-image" />
              <h3>NBA Accreditation</h3>
              <p>NBA Accreditation & 188+ Ph.D Faculties for Academic Excellence. 191+ Patents filed and published in last 3 years.</p>
            </div>
            <div className="feature-item">
              <img src="/react-codinger/images/Placment_2022.webp" alt="Placements" className="feature-image" />
              <h3>Unbeatable Placements</h3>
              <p>Unbeatable Record Placement of Central India with 1800+ Offers by 40 Companies Closed Campus only for LNCT Group of Colleges.</p>
            </div>
            <div className="feature-item">
              <img src="/react-codinger/images/LNCT-Slider2-768x768.jpeg" alt="Campus Life" className="feature-image" />
              <h3>World-Class Campus</h3>
              <p>Lush Green Campus with Boys & Girls Hostels, 24hr Security, Dispensary, Bank ATMs, GYM, Indoor and Outdoor Fields.</p>
            </div>
            <div className="feature-item">
              <a href="https://www.linkedin.com/posts/abhishek-maurya-707106158_futureofwork-employability-careerdevelopment-activity-7261072249518968833-N96d?utm_source=share&utm_medium=member_desktop&rcm=ACoAACW_OHcB17oGkEcPXYgbVqM4kaT8hBdwscg" target="_blank" rel="noopener noreferrer">
                <img src="/react-codinger/images/award image.jpeg" alt="Innovation Award" className="feature-image" />
              </a>
              <h3>Innovation Award</h3>
              <p>LNCT provides students a platform to develop ideas into reality through Idealab. Students participate and win many hackathons, showcasing their innovation and creativity.</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="text-center py-4 bg-white mt-4 border-top">
        <img src="/react-codinger/images/lnct-logo-footer-300x106-1.png" alt="LNCT Footer Logo" style={{ height: '40px' }} />
        <div className="mt-2 text-muted" style={{ fontSize: '.95rem' }}>
          © {new Date().getFullYear()} LNCT Group of Colleges. All rights reserved.
        </div>
      </footer>
    </div>
  )
}

