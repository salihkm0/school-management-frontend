// src/components/common/Sidebar.jsx
import React, { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  HomeIcon,
  UsersIcon,
  AcademicCapIcon,
  BookOpenIcon,
  CalendarIcon,
  ClipboardDocumentListIcon,
  UserGroupIcon,
  ChartBarIcon,
  BellIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  UserIcon,
  DocumentTextIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  ArchiveBoxIcon,
  TableCellsIcon,
} from '@heroicons/react/24/outline'
import { logout } from '../../store/slices/authSlice'
import { disconnectSocket } from '../../services/socketService'
import toast from 'react-hot-toast'

// Menu items organized into standalone links and collapsible categories
const menuSections = [
  // Common top-level route
  { id: 'dashboard', path: '/dashboard', name: 'Dashboard', icon: HomeIcon, roles: ['admin', 'staff', 'parent'] },

  // Admin Categories
  {
    id: 'admin-people',
    name: 'People & Users',
    icon: UsersIcon,
    roles: ['admin'],
    children: [
      { path: '/students', name: 'Students', icon: UsersIcon, roles: ['admin'] },
      { path: '/staff', name: 'Staff', icon: UserGroupIcon, roles: ['admin'] },
      { path: '/parents', name: 'Parents', icon: UserIcon, roles: ['admin'] },
    ],
  },
  {
    id: 'admin-academics',
    name: 'Academics',
    icon: AcademicCapIcon,
    roles: ['admin'],
    children: [
      { path: '/classes', name: 'Classes', icon: AcademicCapIcon, roles: ['admin'] },
      { path: '/subjects', name: 'Subjects', icon: BookOpenIcon, roles: ['admin'] },
      { path: '/attendance', name: 'Attendance', icon: CalendarIcon, roles: ['admin'] },
      { path: '/duties', name: 'Duties', icon: CalendarIcon, roles: ['admin'] },
    ],
  },
  {
    id: 'admin-exams',
    name: 'Exams & Marks',
    icon: ClipboardDocumentListIcon,
    roles: ['admin'],
    children: [
      { path: '/exams', name: 'Exams', icon: ClipboardDocumentListIcon, roles: ['admin'] },
      { path: '/admin/marks-entry', name: 'Mark Entry', icon: ClipboardDocumentListIcon, roles: ['admin'] },
      { path: '/admin/class-marks', name: 'Class Marks', icon: TableCellsIcon, roles: ['admin'] },
    ],
  },
  {
    id: 'admin-reports',
    name: 'Reports & Archive',
    icon: ChartBarIcon,
    roles: ['admin'],
    children: [
      { path: '/reports', name: 'Reports', icon: ChartBarIcon, roles: ['admin'] },
      { path: '/pdf-reports', name: 'PDF Reports', icon: DocumentTextIcon, roles: ['admin'] },
      { path: '/historical-records', name: 'Historical Records', icon: ArchiveBoxIcon, roles: ['admin'] },
    ],
  },

  // Staff Categories
  {
    id: 'staff-teaching',
    name: 'My Teaching',
    icon: AcademicCapIcon,
    roles: ['staff'],
    children: [
      { path: '/staff/my-classes', name: 'My Classes', icon: AcademicCapIcon, roles: ['staff'] },
      { path: '/staff/my-duties', name: 'My Duties', icon: ClipboardDocumentListIcon, roles: ['staff'] },
      { path: '/staff/attendance', name: 'Attendance', icon: CalendarIcon, roles: ['staff'] },
    ],
  },
  {
    id: 'staff-exams',
    name: 'Exams & Marks',
    icon: ClipboardDocumentListIcon,
    roles: ['staff'],
    children: [
      { path: '/staff/exams', name: 'Exams', icon: ClipboardDocumentListIcon, roles: ['staff'] },
      { path: '/staff/marks-entry', name: 'Mark Entry', icon: ClipboardDocumentListIcon, roles: ['staff'] },
      { path: '/staff/class-marks', name: 'Class Marks', icon: TableCellsIcon, roles: ['staff'] },
    ],
  },
  { id: 'staff-analytics', path: '/reports', name: 'Analytics', icon: ChartBarIcon, roles: ['staff'] },

  // Parent-specific routes
  { id: 'parent-children', path: '/my-children', name: 'My Children', icon: UserGroupIcon, roles: ['parent'] },
  { id: 'parent-attendance', path: '/my-child-attendance', name: 'Attendance', icon: CalendarIcon, roles: ['parent'] },
  { id: 'parent-results', path: '/my-child-results', name: 'Results', icon: ChartBarIcon, roles: ['parent'] },

  // Common bottom routes
  { id: 'notifications', path: '/notifications', name: 'Notifications', icon: BellIcon, roles: ['admin', 'staff', 'parent'] },
  { id: 'settings', path: '/settings', name: 'Settings', icon: Cog6ToothIcon, roles: ['admin', 'staff', 'parent'] },
]

const Sidebar = ({ isOpen, setIsOpen, isMobile }) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useSelector((state) => state.auth)
  const userRole = user?.role || 'parent'

  const filteredSections = menuSections
    .filter(section => section.roles.includes(userRole))
    .map(section =>
      section.children
        ? { ...section, children: section.children.filter(child => child.roles.includes(userRole)) }
        : section
    )
    .filter(section => !section.children || section.children.length > 0)

  const isPathActive = (path) =>
    location.pathname === path || (path !== '/' && location.pathname.startsWith(`${path}/`))

  // Auto-open the category containing the current route
  const [openCategories, setOpenCategories] = useState(() => {
    const initial = {}
    menuSections.forEach(section => {
      if (section.children?.some(child => isPathActive(child.path))) {
        initial[section.id] = true
      }
    })
    return initial
  })

  useEffect(() => {
    setOpenCategories(prev => {
      let changed = false
      const next = { ...prev }
      filteredSections.forEach(section => {
        if (section.children?.some(child => isPathActive(child.path)) && !next[section.id]) {
          next[section.id] = true
          changed = true
        }
      })
      return changed ? next : prev
    })
  }, [location.pathname])

  const toggleCategory = (id) => {
    setOpenCategories(prev => ({ ...prev, [id]: !prev[id] }))
  }

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isMobile && isOpen && !event.target.closest('.sidebar-container')) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isMobile, isOpen, setIsOpen])

  const handleLogout = async () => {
    try {
      disconnectSocket()
      await dispatch(logout()).unwrap()
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
      sessionStorage.clear()
      toast.success('Logged out successfully')
      navigate('/login')
    } catch (error) {
      console.error('Logout error:', error)
      toast.error('Failed to logout')
    }
  }

  const handleLinkClick = () => {
    if (isMobile) setIsOpen(false)
  }

  if (isMobile && !isOpen) return null

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && isOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-20 lg:hidden" onClick={() => setIsOpen(false)} />
      )}
      
      <div
        className={`sidebar-container fixed left-0 top-0 h-full bg-white border-r border-gray-200 transition-all duration-300 z-30 flex flex-col ${
          isOpen ? 'w-64' : 'w-20'
        } ${isMobile && !isOpen ? '-translate-x-full' : 'translate-x-0'} ${!isMobile ? 'lg:translate-x-0' : ''}`}
      >
        {/* Logo Section */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200">
          <div className={`flex items-center gap-2.5 ${!isOpen ? 'justify-center w-full' : ''}`}>
            {/* <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
              PPM
            </div> */}
            <div className='w-10 h-10'>
            <img src="https://res.cloudinary.com/dmjqgjcut/image/upload/v1777479500/school_logo-Photoroom_xcljv5.png" alt="" />
            </div>
            {isOpen && (
              <div className="flex flex-col">
                <span className="font-semibold text-gray-800 text-sm">PPM HSS</span>
                <span className="text-[10px] text-gray-400">KOTTUKKARA</span>
              </div>
            )}
          </div>
          {!isMobile && isOpen && (
            <button onClick={() => setIsOpen(false)} className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
          )}
          {!isMobile && !isOpen && (
            <button onClick={() => setIsOpen(true)} className="absolute -right-3 top-20 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center shadow-md hover:bg-emerald-700 transition-colors">
              <ChevronRightIcon className="w-3 h-3 text-white" />
            </button>
          )}
        </div>

        {/* User Profile (Collapsed) */}
        {/* {!isOpen && !isMobile && (
          <div className="flex justify-center py-4">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-700 font-semibold text-sm">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          </div>
        )} */}

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {filteredSections.map((section) => {
            if (!section.children) {
              return (
                <NavLink
                  key={section.id}
                  to={section.path}
                  onClick={handleLinkClick}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 font-semibold'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    } ${!isOpen ? 'justify-center' : ''}`
                  }
                >
                  <section.icon className="w-5 h-5 flex-shrink-0" />
                  {isOpen && <span className="text-sm font-medium">{section.name}</span>}
                  {!isOpen && !isMobile && (
                    <div className="absolute left-full ml-2 px-2.5 py-1 bg-gray-800 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                      {section.name}
                    </div>
                  )}
                </NavLink>
              )
            }

            const hasActiveChild = section.children.some(child => isPathActive(child.path))
            const isExpanded = !!openCategories[section.id]

            return (
              <div key={section.id} className="relative group/cat">
                <button
                  type="button"
                  onClick={() => {
                    if (!isOpen && !isMobile) {
                      setIsOpen(true)
                      setOpenCategories(prev => ({ ...prev, [section.id]: true }))
                    } else {
                      toggleCategory(section.id)
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 ${
                    hasActiveChild
                      ? 'text-emerald-700 bg-emerald-50/60 font-semibold'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  } ${!isOpen ? 'justify-center' : ''}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <section.icon className="w-5 h-5 flex-shrink-0" />
                    {isOpen && (
                      <span className="text-sm font-medium truncate">{section.name}</span>
                    )}
                  </div>
                  {isOpen && (
                    <ChevronDownIcon
                      className={`w-4 h-4 flex-shrink-0 text-gray-400 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180 text-emerald-600' : ''
                      }`}
                    />
                  )}
                </button>

                {/* Expanded Subcategories */}
                {isOpen && isExpanded && (
                  <div className="mt-1 ml-4 pl-3 border-l border-gray-200 space-y-0.5">
                    {section.children.map((child) => (
                      <NavLink
                        key={child.path}
                        to={child.path}
                        onClick={handleLinkClick}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-all duration-150 ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 font-semibold'
                              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100 font-medium'
                          }`
                        }
                      >
                        <child.icon className="w-4 h-4 flex-shrink-0" />
                        <span className="truncate">{child.name}</span>
                      </NavLink>
                    ))}
                  </div>
                )}

                {/* Collapsed Icon Hover Flyout */}
                {!isOpen && !isMobile && (
                  <div className="hidden group-hover/cat:block absolute left-full top-0 ml-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1.5 z-50">
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400 border-b border-gray-100">
                      {section.name}
                    </div>
                    <div className="py-1 space-y-0.5">
                      {section.children.map((child) => (
                        <NavLink
                          key={child.path}
                          to={child.path}
                          onClick={handleLinkClick}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 px-3 py-1.5 text-xs transition-colors ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-700 font-semibold'
                                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                            }`
                          }
                        >
                          <child.icon className="w-4 h-4 flex-shrink-0" />
                          <span>{child.name}</span>
                        </NavLink>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Logout Section */}
        <div className="p-3 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className={`group flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 text-gray-600 hover:text-rose-600 hover:bg-rose-50 w-full ${
              !isOpen ? 'justify-center' : ''
            }`}
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5" />
            {isOpen && <span className="text-sm font-medium">Logout</span>}
            {!isOpen && !isMobile && (
              <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                Logout
              </div>
            )}
          </button>
        </div>

        {/* Version Info */}
        {isOpen && (
          <div className="px-4 py-3 border-t border-gray-200">
            <p className="text-[10px] text-gray-400 text-center">v2.0.1</p>
          </div>
        )}
      </div>
    </>
  )
}

export default Sidebar