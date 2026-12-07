// src/layouts/MonitoringLayout.tsx
import { useState, useEffect } from 'react'
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { Activity, Cpu, GitCompare, ClipboardList, Home, User } from 'lucide-react'

import StatusSummary from '@/pages/StatusSummary'
import ButtonSummary from '@/pages/ButtonSummary'
import FormerOuput from '@/pages/FormerOuput'

const navItems = [
  { to: '/monitoring/cbstatus', label: 'CB Status', icon: Activity },
  { to: '/monitoring/cbcompare', label: 'Data Matching', icon: GitCompare },
  { to: '/monitoring/formeroutput', label: 'Former Output', icon: ClipboardList },
]

const KEEP_ALIVE_PATHS = [
  '/monitoring/cbstatus',
  '/monitoring/cbcompare',
  '/monitoring/formeroutput',
] as const

function getDisplayUser(): string {
  if (typeof window === 'undefined') return 'GUEST'
  const raw = localStorage.getItem('current_user')
  if (!raw) return 'GUEST'
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      return parsed.USER_IDXX || parsed.OPR_NAME || parsed.username || parsed.name || 'ADMIN'
    }
    return String(parsed)
  } catch {
    return raw
  }
}

const MonitoringLayout = () => {
  const { pathname } = useLocation()
  const currentUser = getDisplayUser()

  const [visitedTabs, setVisitedTabs] = useState<string[]>(() =>
    KEEP_ALIVE_PATHS.includes(pathname as any) ? [pathname] : []
  )

  useEffect(() => {
    if (KEEP_ALIVE_PATHS.includes(pathname as any)) {
      setVisitedTabs((prev) => (prev.includes(pathname) ? prev : [...prev, pathname]))
    }
  }, [pathname])

  const isKeepAliveRoute = KEEP_ALIVE_PATHS.includes(pathname as any)

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col">
      {/* Ambient top glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-500/10 via-transparent to-transparent z-0" />

      {/* Sticky Top Command Bar */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#090D16]/85 border-b border-white/[0.07]">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors group"
              title="Back to Home"
            >
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-sky-500/20 group-hover:scale-105 transition-transform">
                <Cpu className="w-4 h-4 text-slate-950 stroke-[2.5]" />
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-bold tracking-wider uppercase text-white">
                  Yongjin IoT
                </div>
                <div className="text-[10px] text-slate-400 font-medium">
                  Former Control Room
                </div>
              </div>
            </Link>

            <div className="h-5 w-px bg-white/10 hidden sm:block mx-1" />

            <Link
              to="/"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              Home
            </Link>
          </div>

          {/* Center Quick Switcher */}
          <nav className="flex items-center gap-1 bg-slate-900/90 border border-white/[0.07] p-1 rounded-xl">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30 shadow-sm shadow-sky-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Right Status & User */}
          <div className="flex items-center gap-2.5">
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                System Online
              </span>
            </div>
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.07] text-xs text-slate-300"
              title={currentUser}
            >
              <User className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="font-mono text-[11px] font-semibold max-w-[140px] truncate">
                {currentUser}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content (Keep-Alive for 3 core tabs so data never resets on switch) */}
      <main className="relative z-10 flex-1 max-w-[1800px] w-full mx-auto px-4 sm:px-6 py-6">
        {visitedTabs.includes('/monitoring/cbstatus') && (
          <div className={pathname === '/monitoring/cbstatus' ? 'block' : 'hidden'}>
            <StatusSummary />
          </div>
        )}
        {visitedTabs.includes('/monitoring/cbcompare') && (
          <div className={pathname === '/monitoring/cbcompare' ? 'block' : 'hidden'}>
            <ButtonSummary />
          </div>
        )}
        {visitedTabs.includes('/monitoring/formeroutput') && (
          <div className={pathname === '/monitoring/formeroutput' ? 'block' : 'hidden'}>
            <FormerOuput />
          </div>
        )}
        {!isKeepAliveRoute && <Outlet />}
      </main>
    </div>
  )
}

export default MonitoringLayout
