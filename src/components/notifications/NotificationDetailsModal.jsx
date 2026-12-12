import React from 'react'
import {
  XMarkIcon,
  CalendarIcon,
  UserIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ClockIcon,
  TagIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  FlagIcon,
  FolderIcon,
  InformationCircleIcon,
  ArrowTopRightOnSquareIcon
} from '@heroicons/react/24/outline'

/**
 * Unified, professional Notification Details modal for both Sent and Received notifications.
 */
const NotificationDetailsModal = ({
  notification,
  mode = 'received', // 'received' | 'sent'
  onClose,
  onMarkAsRead
}) => {
  if (!notification) return null

  const getTypeConfig = (type) => {
    switch (type) {
      case 'success':
        return {
          emoji: '✅',
          badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
          headerBg: 'bg-emerald-50/70',
          accent: 'border-t-4 border-t-emerald-500'
        }
      case 'warning':
        return {
          emoji: '⚠️',
          badge: 'bg-amber-100 text-amber-700 border-amber-200',
          headerBg: 'bg-amber-50/70',
          accent: 'border-t-4 border-t-amber-500'
        }
      case 'error':
        return {
          emoji: '❌',
          badge: 'bg-rose-100 text-rose-700 border-rose-200',
          headerBg: 'bg-rose-50/70',
          accent: 'border-t-4 border-t-rose-500'
        }
      default:
        return {
          emoji: '📌',
          badge: 'bg-blue-100 text-blue-700 border-blue-200',
          headerBg: 'bg-blue-50/60',
          accent: 'border-t-4 border-t-blue-500'
        }
    }
  }

  const getPriorityBadge = (priority) => {
    const p = (priority || '').toLowerCase()
    if (p === 'urgent') return 'bg-rose-100 text-rose-700 border-rose-200'
    if (p === 'high') return 'bg-amber-100 text-amber-700 border-amber-200'
    return 'bg-slate-100 text-slate-700 border-slate-200'
  }

  const formatDate = (date) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const formatEventDate = (dateStr) => {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return String(dateStr)
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const formatTargetGroup = () => {
    const group = notification.data?.targetGroup
    if (group === 'class_teachers') return 'Class Teachers'
    if (group === 'teachers') return 'Teachers'
    if (group === 'all_staff') return 'All Staff'
    if (group === 'standard_parents') return notification.data?.standardName ? `${notification.data.standardName} Parents` : 'Standard Parents'

    const role = notification.recipientDetails?.role || notification.userId?.role
    const className = notification.data?.className
    const subjectName = notification.data?.subjectName

    if (role === 'staff' || subjectName) {
      if (subjectName && className) return `${subjectName} Teacher (${className})`
      if (subjectName) return `${subjectName} Teacher`
      if (className) {
        return notification.recipientDetails?.isClassTeacher
          ? `Class Teacher (${className})`
          : `Staff (${className})`
      }
      return notification.recipientDetails?.isClassTeacher ? 'Class Teacher (Staff)' : 'Specific Staff'
    }

    if (className) return `Class Parents (${className})`
    if (notification.data?.classId) return 'Class Parents'
    if (role === 'parent') return 'Specific Parent'
    return mode === 'sent' ? 'Specific User' : 'Personal'
  }

  const typeCfg = getTypeConfig(notification.type)
  const dataObj = notification.data && typeof notification.data === 'object' ? notification.data : {}

  const recipientName =
    notification.recipientDetails?.name ||
    notification.userId?.name ||
    notification.userId?.fullName ||
    'User'

  const recipientRole = (() => {
    const staffRole = notification.recipientDetails?.staffRole
    const userRole = notification.recipientDetails?.role || notification.userId?.role || 'Unknown'
    return staffRole ? `${userRole} • ${staffRole.replace(/_/g, ' ')}` : userRole
  })()

  const senderName =
    notification.senderDetails?.name ||
    notification.senderId?.name ||
    notification.senderId?.fullName ||
    dataObj.from ||
    'System'

  const senderRole = (() => {
    const staffRole = notification.senderDetails?.staffRole
    const userRole = notification.senderDetails?.role || notification.senderId?.role || 'system'
    return staffRole ? `${userRole} • ${staffRole.replace(/_/g, ' ')}` : userRole
  })()

  // Any remaining custom data keys not already rendered explicitly
  const handledKeys = new Set([
    'link',
    'actionLabel',
    'attachmentUrl',
    'attachmentName',
    'from',
    'targetGroup',
    'standardName',
    'priority',
    'category',
    'eventDate',
    'eventTime',
    'expiresAt',
    'venue',
    'department',
    'contactPhone',
    'additionalNotes',
    'classId'
  ])
  const extraFields = Object.entries(dataObj)
    .filter(([key, val]) => !handledKeys.has(key) && val !== undefined && val !== null && val !== '')
    .map(([key, val]) => ({
      label: key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
      value: typeof val === 'object' ? JSON.stringify(val) : String(val)
    }))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-auto overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col ${typeCfg.accent}`}>
        {/* Header */}
        <div className={`px-6 py-4 border-b border-gray-100 flex justify-between items-center flex-shrink-0 ${typeCfg.headerBg}`}>
          <div className="flex items-center gap-2.5">
            <span className="text-xl">{typeCfg.emoji}</span>
            <h3 className="text-base font-bold text-gray-900 tracking-tight">Notification Details</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-white/80 transition-colors"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Title & Status Badges */}
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <h4 className="text-lg font-bold text-gray-900 leading-snug">{notification.title}</h4>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full flex-shrink-0 ${
                notification.isRead
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
              }`}>
                {notification.isRead ? (
                  <>
                    <CheckCircleIcon className="w-3.5 h-3.5" />
                    <span>Read</span>
                  </>
                ) : (
                  <>
                    <ClockIcon className="w-3.5 h-3.5" />
                    <span>Unread</span>
                  </>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`inline-flex px-2 py-0.5 text-[11px] font-medium rounded-md border capitalize ${typeCfg.badge}`}>
                {notification.type || 'info'}
              </span>
              {dataObj.priority && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md border capitalize ${getPriorityBadge(dataObj.priority)}`}>
                  <FlagIcon className="w-3 h-3" />
                  {dataObj.priority} Priority
                </span>
              )}
              {dataObj.category && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md border bg-indigo-50 text-indigo-700 border-indigo-200 capitalize">
                  <FolderIcon className="w-3 h-3" />
                  {String(dataObj.category).replace(/_/g, ' ')}
                </span>
              )}
            </div>
          </div>

          {/* Message Box */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/70">
            <p className="text-sm text-gray-800 whitespace-pre-wrap break-words leading-relaxed">
              {notification.message}
            </p>
          </div>

          {/* Single Unified Details Section */}
          <div className="rounded-xl border border-gray-200 divide-y divide-gray-100 bg-white overflow-hidden">
            {/* Person (Sender or Recipient) */}
            <div className="px-4 py-3 flex items-start justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
                <UserIcon className="w-4 h-4 text-gray-400" />
                <span>{mode === 'sent' ? 'Recipient' : 'From'}</span>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-gray-900">
                  {mode === 'sent' ? recipientName : senderName}
                </p>
                <p className="text-[11px] text-gray-500 capitalize">
                  {mode === 'sent' ? recipientRole : senderRole}
                </p>
                {mode === 'sent' && (notification.recipientDetails?.email || notification.recipientDetails?.phone) && (
                  <div className="flex flex-wrap justify-end gap-3 mt-1 text-[11px] text-gray-500">
                    {notification.recipientDetails?.email && (
                      <span className="inline-flex items-center gap-1">
                        <EnvelopeIcon className="w-3 h-3 text-gray-400" />
                        {notification.recipientDetails.email}
                      </span>
                    )}
                    {notification.recipientDetails?.phone && (
                      <span className="inline-flex items-center gap-1">
                        <PhoneIcon className="w-3 h-3 text-gray-400" />
                        {notification.recipientDetails.phone}
                      </span>
                    )}
                  </div>
                )}
                {mode === 'received' && notification.senderDetails?.email && (
                  <p className="inline-flex items-center gap-1 mt-0.5 text-[11px] text-gray-500">
                    <EnvelopeIcon className="w-3 h-3 text-gray-400" />
                    {notification.senderDetails.email}
                  </p>
                )}
              </div>
            </div>

            {/* Recipient Target */}
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
                <TagIcon className="w-4 h-4 text-gray-400" />
                Recipient Target
              </span>
              <span className="text-xs font-semibold text-gray-900 text-right">{formatTargetGroup()}</span>
            </div>

            {/* Event / Due Date & Time */}
            {(dataObj.eventDate || dataObj.eventTime) && (
              <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
                  <CalendarIcon className="w-4 h-4 text-gray-400" />
                  Event / Due Date
                </span>
                <span className="text-xs font-semibold text-gray-900 text-right">
                  {[dataObj.eventDate ? formatEventDate(dataObj.eventDate) : null, dataObj.eventTime].filter(Boolean).join(' • ')}
                </span>
              </div>
            )}

            {/* Venue */}
            {dataObj.venue && (
              <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
                  <MapPinIcon className="w-4 h-4 text-gray-400" />
                  Venue / Location
                </span>
                <span className="text-xs font-semibold text-gray-900 text-right">{dataObj.venue}</span>
              </div>
            )}

            {/* Department & Contact */}
            {(dataObj.department || dataObj.contactPhone) && (
              <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
                  <PhoneIcon className="w-4 h-4 text-gray-400" />
                  Department / Contact
                </span>
                <span className="text-xs font-semibold text-gray-900 text-right">
                  {[dataObj.department, dataObj.contactPhone].filter(Boolean).join(' • ')}
                </span>
              </div>
            )}

            {/* Valid Until */}
            {dataObj.expiresAt && (
              <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
                  <ClockIcon className="w-4 h-4 text-gray-400" />
                  Valid Until
                </span>
                <span className="text-xs font-semibold text-gray-900 text-right">
                  {formatEventDate(dataObj.expiresAt)}
                </span>
              </div>
            )}

            {/* Extra Metadata Fields */}
            {extraFields.map((item, idx) => (
              <div key={idx} className="px-4 py-2.5 flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
                  <InformationCircleIcon className="w-4 h-4 text-gray-400" />
                  {item.label}
                </span>
                <span className="text-xs font-medium text-gray-900 text-right break-all">{item.value}</span>
              </div>
            ))}

            {/* Additional Notes */}
            {dataObj.additionalNotes && (
              <div className="px-4 py-3 space-y-1 bg-slate-50/50">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500">
                  <DocumentTextIcon className="w-4 h-4 text-gray-400" />
                  Additional Notes
                </span>
                <p className="text-xs text-gray-800 whitespace-pre-wrap leading-relaxed pl-5.5">
                  {dataObj.additionalNotes}
                </p>
              </div>
            )}

            {/* Sent & Read Timestamps */}
            <div className="px-4 py-2.5 flex items-center justify-between gap-4 bg-gray-50/70">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
                <CalendarIcon className="w-4 h-4 text-gray-400" />
                Sent
              </span>
              <span className="text-xs font-medium text-gray-800">{formatDate(notification.createdAt)}</span>
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between gap-4 bg-gray-50/70">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-gray-500">
                <CheckCircleIcon className="w-4 h-4 text-gray-400" />
                Read Time
              </span>
              <span className={`text-xs font-medium ${notification.isRead ? 'text-emerald-700' : 'text-amber-600'}`}>
                {notification.isRead
                  ? (notification.readAt ? formatDate(notification.readAt) : 'Read')
                  : 'Not read yet'}
              </span>
            </div>
          </div>

          {/* Attached Circular / File */}
          {dataObj.attachmentUrl && (
            <a
              href={dataObj.attachmentUrl.startsWith('http') ? dataObj.attachmentUrl : `${(import.meta.env.VITE_API_URL || 'http://localhost:5055/api').replace(/\/api\/?$/, '')}${dataObj.attachmentUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50/60 text-blue-700 hover:bg-blue-100/70 transition-colors text-xs font-semibold"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <DocumentTextIcon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{dataObj.attachmentName || 'Download Attached Circular'}</span>
              </span>
              <ArrowTopRightOnSquareIcon className="w-4 h-4 flex-shrink-0 ml-2" />
            </a>
          )}

          {/* Attached Link */}
          {dataObj.link && (
            <a
              href={dataObj.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 text-emerald-700 hover:bg-emerald-100/70 transition-colors text-xs font-semibold"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <DocumentTextIcon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{dataObj.actionLabel || dataObj.link}</span>
              </span>
              <ArrowTopRightOnSquareIcon className="w-4 h-4 flex-shrink-0 ml-2" />
            </a>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-gray-50 border-t border-gray-100 flex justify-end gap-2.5 flex-shrink-0">
          {mode === 'received' && !notification.isRead && onMarkAsRead && (
            <button
              onClick={() => onMarkAsRead(notification._id || notification.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors shadow-sm"
            >
              <CheckCircleIcon className="w-4 h-4" />
              <span>Mark as Read</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default NotificationDetailsModal
