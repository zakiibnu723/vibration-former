import { useNavigate } from 'react-router-dom'
import { Activity, CalendarClock, BarChart2, Gauge, ArrowRight, ClipboardList, SettingsIcon } from 'lucide-react'

const modules = [
  {
    key: 'daily',
    title: 'Daily Monitoring',
    description:
      'Monitor daily production performance, CB vibration and key metrics for each machine.',
    badge: 'Real-time',
    badgeColor: 'emerald',
    icon: Activity,
    to: '/monitoring/daily',
  },
  {
    key: 'weekly',
    title: 'Historical Monitoring',
    description:
      'Analyze historical production data, explore trends across custom date ranges, and compare line performance over time.',
    badge: 'Real-time',
    badgeColor: 'emerald',
    icon: CalendarClock,
    to: '/monitoring/weekly',
  },
  {
    key: 'summary',
    title: 'Data Matching Rate',
    description:
      'Compare manual input with vibration data to evaluate accuracy, detect inconsistencies, and measure matching rates across users or lines.',
    badge: 'Overview',
    badgeColor: 'sky',
    icon: BarChart2,
    to: '/monitoring/summary',
  },
  {
    key: 'cbstatus',
    title: 'CB Status Summary',
    description:
      'View summary of CB operational conditions including active and running, active but not operating, and inactive units.',
    badge: 'Status',
    badgeColor: 'amber',
    icon: Gauge,
    to: '/monitoring/cbstatus',
  },
  {
    key: 'cbcompare',
    title: 'Data Matching by Button',
    description:
      'Compare Vibration data with Button data to evaluate accuracy, detect inconsistencies, and measure matching rates across users or lines.',
    badge: 'Overview',
    badgeColor: 'sky',
    icon: Gauge,
    to: '/monitoring/cbcompare',
  },
  {
    key: 'qccompare',
    title: 'Compare to QC Output',
    description:
      'Compare imported QC output data with Former production data to evaluate accuracy and detect discrepancies.',
    badge: 'Analysis',
    badgeColor: 'violet',
    icon: BarChart2,
    to: '/monitoring/qccompare',
  },
  {
    key: 'formeroutput',
    title: 'Former Output Manual',
    description:
      'Information about Former Output, start from output, machine, and productifity',
    badge: 'Overview',
    badgeColor: 'sky',
    icon: ClipboardList,
    to: '/monitoring/formeroutput',
  },
  {
    key: 'rfidwriter',
    title: 'RFID WRITER',
    description:
      'Intended to embed information into a card using an RFID machine',
    badge: 'Setting Card',
    badgeColor: 'red',
    icon: SettingsIcon,
    to: 'https://rfidwriter.yongjin.co.id', 
    external: true,
  },
]

const getBadgeColor = (color: string) => {
  const colors = {
    emerald: 'bg-emerald-500/10 border-emerald-500/60 text-emerald-300',
    sky: 'bg-sky-500/10 border-sky-500/60 text-sky-300',
    amber: 'bg-amber-500/10 border-amber-500/60 text-amber-300',
    violet: 'bg-violet-500/10 border-violet-500/60 text-violet-300',
    red: 'bg-red-500/10 border-red-500/60 text-red-300',
  }
  return colors[color as keyof typeof colors] || colors.sky
}

const getBadgeDotColor = (color: string) => {
  const colors = {
    emerald: 'bg-emerald-400',
    sky: 'bg-sky-400',
    amber: 'bg-amber-400',
    violet: 'bg-violet-400',
    red: 'bg-red-400',
  }
  return colors[color as keyof typeof colors] || colors.sky
}

const getIconBgColor = (color: string) => {
  const colors = {
    emerald: 'bg-emerald-500/90 shadow-emerald-900/50',
    sky: 'bg-sky-500/90 shadow-sky-900/50',
    amber: 'bg-amber-500/90 shadow-amber-900/50',
    violet: 'bg-violet-500/90 shadow-violet-900/50',
    red: 'bg-red-500/90 shadow-red-900/50',
  }
  return colors[color as keyof typeof colors] || colors.sky
}

const DashboardHome = () => {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Main content container */}
      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        
        {/* Header section */}
        <div className="text-center mb-10 sm:mb-14">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4 bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            Welcome Back
          </h1>
          <p className="text-slate-400 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Select a monitoring module to view real-time production data, track
            performance metrics, and analyze operational insights.
          </p>
        </div>

        {/* Cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {modules.map((m) => {
            const Icon = m.icon
            const badgeColorClass = getBadgeColor(m.badgeColor)
            const badgeDotColorClass = getBadgeDotColor(m.badgeColor)
            const iconBgColorClass = getIconBgColor(m.badgeColor)

            return (
              <button
                key={m.key}
                onClick={() => {
                  if ((m as any).external) {
                    window.open(m.to, '_blank', 'noopener,noreferrer')
                  } else {
                    navigate(m.to)
                  }
                }}
                className="group relative flex flex-col items-start rounded-2xl bg-slate-900/50 border border-slate-800/50 p-6 text-left shadow-lg shadow-slate-950/30 hover:border-slate-700/70 hover:bg-slate-900/80 hover:shadow-xl hover:shadow-slate-950/50 hover:-translate-y-1 transition-all duration-300"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className={`h-14 w-14 rounded-2xl flex items-center justify-center shadow-md ${iconBgColorClass} flex-shrink-0`}>
                    <Icon className="w-7 h-7 text-white" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col items-start gap-1 mb-2">
                      <h2 className="font-semibold text-base sm:text-lg text-slate-100 leading-tight">
                        {m.title}
                      </h2>

                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badgeColorClass}`}>
                        <span className={`h-1.5 w-1.5 rounded-full mr-1.5 ${badgeDotColorClass}`} />
                        {m.badge}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed line-clamp-3">
                      {m.description}
                    </p>
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-slate-800/50">
                  <div className="text-xs font-medium text-slate-500 group-hover:text-sky-400 flex items-center gap-1.5 transition-colors">
                    {m.badge === 'Setting Card' ? 'Go To Site' : 'View Module'}
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-slate-800/50 bg-slate-950/30 backdrop-blur-sm">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-[11px] sm:text-xs text-slate-500 text-center">
            <span>© 2025 PT Yongjin Javasuka Garment (Hojeon Limited). All rights reserved.</span>
            <span className="hidden sm:inline text-slate-700">•</span>
            <span>System under development by Yongjin IT Team.</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DashboardHome
