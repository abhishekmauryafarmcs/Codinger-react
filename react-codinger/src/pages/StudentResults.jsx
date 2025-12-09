import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function StudentResults() {
  const { id } = useParams()
  const contestId = parseInt(id, 10)
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      const enrollment = localStorage.getItem('enrollment_number')
      if (!enrollment) { navigate('/login'); return }
      const { data: users } = await supabase
        .from('users')
        .select('id,enrollment_number')
        .eq('enrollment_number', enrollment)
        .limit(1)
      const u = users && users.length ? users[0] : null
      if (!u) { navigate('/login'); return }
      setUser(u)
      const { data: subs } = await supabase
        .from('submissions')
        .select('id,problem_id,language,status,submitted_at')
        .eq('contest_id', contestId)
        .eq('user_id', u.id)
        .order('submitted_at', { ascending: false })
      setSubmissions(subs || [])
      setLoading(false)
    }
    if (!Number.isNaN(contestId)) load()
  }, [contestId, navigate])

  return (
    <div className="container py-4">
      {loading && <div className="alert alert-secondary">Loading...</div>}
      {error && <div className="alert alert-danger">{error}</div>}
      {!loading && (
        <div className="card">
          <div className="card-header">My Submissions</div>
          <div className="card-body">
            {submissions.length ? (
              <div className="table-responsive">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>ID</th><th>Problem</th><th>Language</th><th>Status</th><th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map(s => (
                      <tr key={s.id}>
                        <td>{s.id}</td>
                        <td>{s.problem_id}</td>
                        <td>{s.language}</td>
                        <td>{s.status}</td>
                        <td>{new Date(s.submitted_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <div className="text-muted">No submissions</div>}
          </div>
        </div>
      )}
    </div>
  )
}
