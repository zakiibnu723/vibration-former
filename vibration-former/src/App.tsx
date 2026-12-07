// src/App.tsx
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import type { JSX } from 'react'

import Login from './pages/Login'
import DashboardHome from './pages/DashboardHome'
import DailyMonitoring from './pages/DailyMonitoring'
import SummaryMonitoring from './pages/SummaryMonitoring'
import DashboardLayout from './layouts/DashboardLayout'
import MonitoringLayout from './layouts/MonitoringLayout'
import HistoricalMonitoring from './pages/HistoricalMonitoring'
import TimeSMVMonitoring from './pages/TimeMonitoring'
import ButtonSummary from './pages/ButtonSummary'
import StatusSummary from './pages/StatusSummary'
import QCCompare from './pages/QCcompare'
import FormerOuput from './pages/FormerOuput'


import type { UserData } from './features/Login/types/LoginTypes'

function getAuthUserFromCookie(): UserData | null {
  const cookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith('auth_user='))

  if (!cookie) return null

  try {
    const value = cookie.split('=')[1]
    const parsed = JSON.parse(decodeURIComponent(value)) as UserData
    return parsed
  } catch {
    return null
  }
}

// ---------- ProtectedRoute ----------
function ProtectedRoute({ children }: { children: JSX.Element }) {
  const location = useLocation()
  const user = getAuthUserFromCookie()

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

// ---------- LoginRoute ----------
function LoginRoute() {
  const navigate = useNavigate()

  const handleLogin = (user: UserData) => {
    console.log('Logged in user:', user)
    navigate('/', { replace: true })
  }

  return <Login onLogin={handleLogin} />
}

function App() {
  return (
    <Routes>
      {/* Dashboard (Home) */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardHome />} />
      </Route>
      <Route
        path="/monitoring"
        element={
          <ProtectedRoute>
            <MonitoringLayout />
          </ProtectedRoute>
        }
      >
        <Route path="summary" element={<SummaryMonitoring />} />
        <Route path="daily" element={<DailyMonitoring />} />
        <Route path="weekly" element={<HistoricalMonitoring />} />
        <Route path="timesmv" element={<TimeSMVMonitoring />} />
        <Route path="cbcompare" element={<ButtonSummary />} />
        <Route path="cbstatus" element={<StatusSummary />} />
        <Route path="qccompare" element={<QCCompare />} />
        <Route path="formeroutput" element={<FormerOuput />} />
        {/* nanti tinggal tambah:
            <Route path="weekly" element={<WeeklyMonitoring />} />
            <Route path="monthly" element={<MonthlyMonitoring />} />
            <Route path="summary" element={<SummaryMonitoring />} />
        */}
      </Route>

      {/* Login */}
      <Route path="/login" element={<LoginRoute />} />

      {/* fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
