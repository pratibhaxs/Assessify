import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navLinks = [
  { label: 'Dashboard',   to: '/dashboard',  roles: ['USER', 'ADMIN'] },
  { label: 'Take Test',   to: '/assessment', roles: ['USER', 'ADMIN'] },
  { label: 'History',     to: '/history',    roles: ['USER', 'ADMIN'] },
  { label: 'Analytics',   to: '/analytics',  roles: ['USER', 'ADMIN'] },
  { label: 'Bookmarks',   to: '/bookmarks',  roles: ['USER', 'ADMIN'] },
  { label: '📄 Syllabus', to: '/syllabus',   roles: ['USER', 'ADMIN'] },
  { label: 'Admin',       to: '/admin',      roles: ['ADMIN'] },
]

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const [open, setOpen] = useState(false)

  function handleLogout() { logout(); navigate('/login'); setOpen(false) }
  function handleNav()    { setOpen(false) }

  const links = navLinks.filter(l => l.roles.includes(user?.role))

  return (
    <>
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">

            {/* Logo */}
            <Link to="/dashboard" className="flex items-center gap-2 flex-shrink-0">
              <div className="w-7 h-7 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white text-xs font-bold">AQ</span>
              </div>
              <span className="font-semibold text-gray-900">AssessIQ</span>
            </Link>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-0.5">
              {links.map(link => (
                <Link key={link.to} to={link.to}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                    location.pathname.startsWith(link.to)
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}>
                  {link.label}
                </Link>
              ))}
            </div>

            {/* Desktop user */}
            <div className="hidden md:flex items-center gap-3 flex-shrink-0">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900 leading-none">{user?.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">{isAdmin ? 'Admin' : 'Student'}</p>
              </div>
              <button onClick={handleLogout}
                className="text-sm text-gray-500 hover:text-red-600 font-medium transition-colors">
                Logout
              </button>
            </div>

            {/* Mobile: avatar + hamburger */}
            <div className="flex md:hidden items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center
                              justify-center text-primary-700 font-semibold text-sm">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <button onClick={() => setOpen(o => !o)}
                className="w-9 h-9 flex flex-col items-center justify-center gap-1.5
                           rounded-lg hover:bg-gray-100 transition"
                aria-label="Toggle menu">
                <span className={`block w-5 h-0.5 bg-gray-600 transition-all duration-200 origin-center ${open ? 'rotate-45 translate-y-2' : ''}`} />
                <span className={`block w-5 h-0.5 bg-gray-600 transition-all duration-200 ${open ? 'opacity-0' : ''}`} />
                <span className={`block w-5 h-0.5 bg-gray-600 transition-all duration-200 origin-center ${open ? '-rotate-45 -translate-y-2' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden border-t border-gray-100 bg-white shadow-lg animate-in">
            <div className="px-4 py-3 border-b border-gray-100">
              <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
              <p className="text-xs text-gray-400 mt-0.5">{isAdmin ? 'Admin' : 'Student'}</p>
            </div>
            <nav className="py-1">
              {links.map(link => (
                <Link key={link.to} to={link.to} onClick={handleNav}
                  className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium transition-colors ${
                    location.pathname.startsWith(link.to)
                      ? 'bg-primary-50 text-primary-700 border-r-2 border-primary-600'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}>
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="px-4 py-3 border-t border-gray-100">
              <button onClick={handleLogout}
                className="w-full flex items-center gap-2 text-sm text-red-600 font-medium py-2">
                Logout
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 z-30 bg-black/20 md:hidden"
          onClick={() => setOpen(false)} />
      )}
    </>
  )
}
