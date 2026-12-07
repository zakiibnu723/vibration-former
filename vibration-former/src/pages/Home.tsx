import type React from 'react'
import { useEffect, useState } from 'react'
import { useNavigate, Outlet } from 'react-router-dom'
import type { UserData } from '../features/Login/types/LoginTypes'
import Header from '../components/Home/Header'
import InnerContent from '../components/Home/InnerContent'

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

const Home: React.FC = () => {
  const [user, setUser] = useState<UserData | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    setUser(getAuthUserFromCookie())
  }, [])

  const initials = user?.EMPL_NAME
    ?.split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)

  const handleLogout = () => {
    document.cookie = 'auth_user=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/'
    navigate('/login', { replace: true })
  }

  return (
    <div className="h-screen bg-slate-950 text-slate-50 flex flex-col overflow-hidden">
      
      {/* Header */}
      <Header
        user={user}
        initials={initials || ''}
        onMenuClick={() => {}}
        onLogout={handleLogout}
      />

      {/* Page Content */}
      <InnerContent>
        <Outlet />
      </InnerContent>
    </div>
  )
}

export default Home
