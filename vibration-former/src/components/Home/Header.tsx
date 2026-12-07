import type React from 'react'
import { useState } from 'react'
import { Menu, LogOut, ChevronDown } from 'lucide-react'
import type { UserData } from '../../features/Login/types/LoginTypes'

interface HeaderProps {
  user: UserData | null
  initials: string
  onMenuClick: () => void
  onLogout: () => void
}

const Header: React.FC<HeaderProps> = ({ user, initials, onMenuClick, onLogout }) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)

  const handleAvatarClick = () => {
    setIsProfileMenuOpen((prev) => !prev)
  }

  const handleLogoutClick = () => {
    setIsProfileMenuOpen(false)
    onLogout()
  }

  return (
    <header className="h-16 sm:h-20 flex items-center justify-between px-4 sm:px-6 lg:px-8 bg-slate-900/80 backdrop-blur-md border-b border-slate-800/50 sticky top-0 z-20">
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          onClick={onMenuClick}
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800/50 border border-slate-700/50 text-slate-300 hover:bg-slate-800 hover:text-slate-100 hover:border-slate-600 active:scale-95 transition-all duration-200"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-base sm:text-lg md:text-xl font-semibold text-slate-100">
            Welcome{user?.EMPL_NAME ? `, ${user.EMPL_NAME}` : ''}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">Vibration Former Monitoring</p>
        </div>
      </div>

      <div className="relative flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          className="flex items-center gap-3 cursor-pointer group hover:opacity-90 transition-opacity"
          onClick={handleAvatarClick}
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-slate-100 truncate max-w-[180px]">{user?.EMPL_NAME || 'Guest User'}</p>
            <p className="text-xs text-slate-400">{user?.OFFICECODE || 'No office assigned'} • {user?.EMPL_NMBR}</p>
          </div>
          <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-tr from-sky-500 to-violet-500 text-white flex items-center justify-center text-sm sm:text-base font-semibold shadow-lg shadow-sky-900/30 ring-2 ring-slate-800/50 group-hover:ring-sky-500/50 transition-all duration-300">
            {initials || 'YJ'}
          </div>
          <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
        </button>

        {isProfileMenuOpen && (
          <div className="absolute right-0 top-14 sm:top-16 w-48 bg-slate-900/95 backdrop-blur-md border border-slate-700/50 rounded-xl shadow-xl shadow-slate-950/50 py-2 text-sm z-30 animate-in fade-in slide-in-from-top-2 duration-200">
            <button
              type="button"
              className="w-full text-left px-4 py-2.5 text-slate-300 hover:bg-slate-800/50 hover:text-slate-100 flex items-center gap-3 transition-colors duration-200"
              onClick={handleLogoutClick}
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

export default Header

