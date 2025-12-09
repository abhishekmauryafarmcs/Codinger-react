import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import StudentDashboard from './pages/StudentDashboard.jsx'
import StudentProfile from './pages/StudentProfile.jsx'
import StudentContest from './pages/StudentContest.jsx'
import StudentResults from './pages/StudentResults.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import AdminManageContests from './pages/admin/AdminManageContests.jsx'
import AdminCreateContest from './pages/admin/AdminCreateContest.jsx'
import AdminManageProblems from './pages/admin/AdminManageProblems.jsx'
import AdminBulkUpload from './pages/admin/AdminBulkUpload.jsx'
import AdminStudents from './pages/admin/AdminStudents.jsx'
import AdminContestResults from './pages/AdminContestResults.jsx'
import AdminViewSubmissions from './pages/AdminViewSubmissions.jsx'
import AdminViewCode from './pages/AdminViewCode.jsx'
import AdminViewContest from './pages/admin/AdminViewContest.jsx'
import AdminEditContest from './pages/admin/AdminEditContest.jsx'

export default function App() {
  return (
    <div>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/profile" element={<StudentProfile />} />
        <Route path="/student/contest/:id" element={<StudentContest />} />
        <Route path="/student/results/:id" element={<StudentResults />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/contests" element={<AdminManageContests />} />
        <Route path="/admin/contests/create" element={<AdminCreateContest />} />
        <Route path="/admin/contests/:id" element={<AdminViewContest />} />
        <Route path="/admin/contests/:id/edit" element={<AdminEditContest />} />
        <Route path="/admin/problems" element={<AdminManageProblems />} />
        <Route path="/admin/bulk-upload" element={<AdminBulkUpload />} />
        <Route path="/admin/students" element={<AdminStudents />} />
        <Route path="/admin/contest/:id/results" element={<AdminContestResults />} />
        <Route path="/admin/contest/:id/submissions" element={<AdminViewSubmissions />} />
        <Route path="/admin/submission/:id/code" element={<AdminViewCode />} />
      </Routes>
    </div>
  )
}
