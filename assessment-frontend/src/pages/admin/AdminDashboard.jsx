import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'

const links = [
  { to: '/admin/subjects',  icon: '📚', label: 'Subjects'  },
  { to: '/admin/topics',    icon: '🗂',  label: 'Topics'    },
  { to: '/admin/questions', icon: '❓', label: 'Questions' },
]

export default function AdminDashboard() {
  const [mobileTab, setMobileTab] = useState(false)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-5">Admin panel</h1>

      {/* Mobile tab bar */}
      <div className="flex sm:hidden gap-1 mb-5 bg-gray-100 rounded-xl p-1">
        {links.map(link => (
          <NavLink key={link.to} to={link.to}
            className={({ isActive }) =>
              `flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs
               font-medium transition ${
              isActive ? 'bg-white shadow text-gray-900' : 'text-gray-500'
            }`}>
            <span>{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </div>

      <div className="flex gap-6">
        {/* Desktop sidebar */}
        <aside className="hidden sm:block w-44 flex-shrink-0">
          <nav className="card p-2 space-y-0.5 sticky top-20">
            {links.map(link => (
              <NavLink key={link.to} to={link.to}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium
                   transition-colors ${
                  isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-100'
                }`}>
                <span>{link.icon}</span>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
