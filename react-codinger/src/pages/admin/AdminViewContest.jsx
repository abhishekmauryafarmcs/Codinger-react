import { useNavigate, Link, useParams } from 'react-router-dom'
import React, { useEffect, useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function AdminViewContest() {
  const navigate = useNavigate()
  const { id } = useParams()
  const contestId = parseInt(id, 10)

  const [contest, setContest] = useState(null)
  const [problems, setProblems] = useState([])
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const { data: cdata, error: cerr } = await supabase
          .from('contests')
          .select('*')
          .eq('id', contestId)
        if (cerr) throw cerr
        const c = (cdata || [])[0]
        setContest(c || null)

        const { data: cps } = await supabase
          .from('contest_problems')
          .select('problem_id')
          .eq('contest_id', contestId)
        const problemIds = (cps || []).map(r => r.problem_id)
        if (problemIds.length > 0) {
          const { data: p } = await supabase
            .from('problems')
            .select('id,title,points,difficulty,category')
            .in('id', problemIds)
          setProblems(p || [])
        } else {
          setProblems([])
        }

        const { data: parts } = await supabase
          .from('contest_participants')
          .select('user_id,enrollment_number')
          .eq('contest_id', contestId)
        const userIds = (parts || []).map(r => r.user_id).filter(Boolean)
        if (userIds.length > 0) {
          const { data: users } = await supabase
            .from('users')
            .select('id,full_name,enrollment_number,email,college_name')
            .in('id', userIds)
          setParticipants(users || [])
        } else {
          setParticipants([])
        }
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    if (!Number.isNaN(contestId)) load()
  }, [contestId])

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
    })
  }

  const handleLogout = () => {
    navigate('/')
  }

  const handleEdit = () => navigate(`/admin/contests/${contestId}/edit`)
  const handleSubmissions = () => navigate(`/admin/contest/${contestId}/submissions`)

  return (
    <>
      <div className="admin-view-contest">
        <nav className="navbar navbar-expand-lg navbar-dark" style={{ background: '#1a1a1a' }}>
          <div className="container-fluid">
            <a className="navbar-brand" href="/react-codinger">
              <img src="/react-codinger/images/LNCT-Logo.png" alt="LNCT Logo" style={{ height: 48 }} />
            </a>
            <div className="collapse navbar-collapse">
              <ul className="navbar-nav ms-auto">
                <li className="nav-item"><Link className="nav-link" to="/admin">Dashboard</Link></li>
                <li className="nav-item"><Link className="nav-link" to="/admin/contests">Manage Contests</Link></li>
                <li className="nav-item"><span className="nav-link">Welcome, Administrator</span></li>
                <li className="nav-item"><Link className="nav-link" to="/" onClick={handleLogout}>Logout</Link></li>
              </ul>
            </div>
          </div>
        </nav>

        <div className="container-fluid py-4">
          {loading && <div className="alert alert-secondary">Loading...</div>}
          {error && <div className="alert alert-danger">Failed to load contest: {error}</div>}
          {!loading && !error && contest && (
            <div className="card mb-4">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h2 className="mb-2">{contest.title}</h2>
                    <div className="text-muted">{contest.description}</div>
                    <div className="mt-2">Start: {formatDate(contest.start_time)} | End: {formatDate(contest.end_time)}</div>
                  </div>
                  <div className="d-flex gap-2">
                    <button className="btn btn-warning" onClick={handleEdit}>Edit</button>
                    <button className="btn btn-info" onClick={handleSubmissions}>Submissions</button>
                    <Link className="btn btn-secondary" to="/admin/contests">Back</Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!loading && !error && (
            <div className="row">
              <div className="col-md-6">
                <div className="card mb-4">
                  <div className="card-header"><strong>Problems</strong></div>
                  <div className="card-body">
                    {problems.length ? (
                      problems.map(p => (
                        <div key={p.id} className="d-flex justify-content-between align-items-center border-bottom py-2">
                          <div>
                            <div className="fw-semibold">{p.title}</div>
                            <div className="text-muted small">{p.category} • {p.difficulty}</div>
                          </div>
                          <span className="badge bg-primary">{p.points} pts</span>
                        </div>
                      ))
                    ) : <div className="text-muted">No problems linked</div>}
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="card mb-4">
                  <div className="card-header"><strong>Participants</strong></div>
                  <div className="card-body">
                    {participants.length ? (
                      <div className="table-responsive">
                        <table className="table table-sm">
                          <thead>
                            <tr>
                              <th>Name</th><th>Enrollment</th><th>College</th><th>Email</th>
                            </tr>
                          </thead>
                          <tbody>
                            {participants.map(u => (
                              <tr key={u.id}>
                                <td>{u.full_name}</td>
                                <td>{u.enrollment_number}</td>
                                <td>{u.college_name}</td>
                                <td>{u.email}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : <div className="text-muted">No participants</div>}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
