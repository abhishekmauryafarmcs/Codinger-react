import React from 'react'
import { useParams } from 'react-router-dom'
import IframePage from '../components/IframePage.jsx'

export default function AdminContestResults() {
  const { id } = useParams()
  return <IframePage src={`http://localhost/codinger/cadmin/contest_results.php?id=${id}`} />
}

