import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider }  from './context/AuthContext'
import ProtectedRoute    from './components/ProtectedRoute'
import AdminRoute        from './components/AdminRoute'
import Navbar            from './components/Navbar'
import { useAuth }       from './context/AuthContext'

import Login    from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard     from './pages/dashboard/Dashboard'
import TopicSelector from './pages/assessment/TopicSelector'
import Quiz          from './pages/assessment/Quiz'
import Result        from './pages/assessment/Result'
import History       from './pages/assessment/History'
import Analytics   from './pages/analytics/Analytics'
import Bookmarks   from './pages/bookmarks/Bookmarks'
import AiQuestionGenerator from './pages/ai/AiQuestionGenerator'
import AiRoadmap           from './pages/ai/AiRoadmap'
import SyllabusUpload      from './pages/syllabus/SyllabusUpload'
import AdminDashboard  from './pages/admin/AdminDashboard'
import ManageSubjects  from './pages/admin/ManageSubjects'
import ManageTopics    from './pages/admin/ManageTopics'
import ManageQuestions from './pages/admin/ManageQuestions'

function AppLayout({ children }) {
  const { user } = useAuth()
  return <>{user && <Navbar />}{children}</>
}

function AppRoutes() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard"      element={<Dashboard />} />
          <Route path="/assessment"     element={<TopicSelector />} />
          <Route path="/quiz/:testId"   element={<Quiz />} />
          <Route path="/result/:testId" element={<Result />} />
          <Route path="/history"        element={<History />} />
          <Route path="/analytics"      element={<Analytics />} />
          <Route path="/bookmarks"      element={<Bookmarks />} />
          <Route path="/ai/generate"    element={<AiQuestionGenerator />} />
          <Route path="/ai/roadmap"     element={<AiRoadmap />} />
          <Route path="/syllabus"       element={<SyllabusUpload />} />
        </Route>

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboard />}>
            <Route index          element={<Navigate to="subjects" replace />} />
            <Route path="subjects"  element={<ManageSubjects />} />
            <Route path="topics"    element={<ManageTopics />} />
            <Route path="questions" element={<ManageQuestions />} />
          </Route>
        </Route>

        <Route path="/"  element={<Navigate to="/dashboard" replace />} />
        <Route path="*"  element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppLayout>
  )
}

export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>
}
