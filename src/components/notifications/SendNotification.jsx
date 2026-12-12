// src/components/notifications/SendNotification.jsx
import React, { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import notificationService from '../../services/notificationService'
import { fetchClasses } from '../../store/slices/classSlice'
import {
  ArrowLeftIcon,
  AcademicCapIcon,
  UserIcon,
  CheckIcon,
  ShieldCheckIcon,
  MagnifyingGlassIcon,
  UserGroupIcon,
  UsersIcon,
  BriefcaseIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  PaperClipIcon,
  SparklesIcon,
  EyeIcon,
  Square3Stack3DIcon
} from '@heroicons/react/24/outline'
import UserSearchSelect from '../common/UserSearchSelect'
import toast from 'react-hot-toast'
import LoadingSpinner from '../common/LoadingSpinner'

const NOTICE_TEMPLATES = [
  {
    id: 'pta',
    label: 'PTA Meeting',
    type: 'info',
    priority: 'high',
    category: 'event',
    title: 'PTA General Body Meeting Notice',
    message: 'Dear Parents,\n\nA PTA meeting is scheduled to discuss student academic progress and upcoming school activities. Your presence is highly appreciated.',
    venue: 'School Auditorium',
    department: "Principal's Office",
    actionLabel: 'View Schedule'
  },
  {
    id: 'exam',
    label: 'Exam Schedule',
    type: 'info',
    priority: 'high',
    category: 'exam',
    title: 'Upcoming Examination Timetable Released',
    message: 'Dear Parents & Students,\n\nThe examination timetable has been finalized. Please ensure students prepare well and arrive 15 minutes before the scheduled start time.',
    department: 'Exam Cell',
    actionLabel: 'Download Timetable'
  },
  {
    id: 'holiday',
    label: 'Holiday / Rain Leave',
    type: 'warning',
    priority: 'urgent',
    category: 'announcement',
    title: 'School Holiday Announcement',
    message: 'Dear Parents & Staff,\n\nPlease note that the school will remain closed on the mentioned date due to official holiday / weather advisory. Regular classes will resume the next working day.',
    department: "Principal's Office"
  },
  {
    id: 'fee',
    label: 'Fee Reminder',
    type: 'warning',
    priority: 'normal',
    category: 'general',
    title: 'Term Fee Payment Reminder',
    message: 'Dear Parents,\n\nThis is a gentle reminder to clear any pending school/PTA fees before the due date to avoid late inconvenience. Please ignore if already paid.',
    department: 'School Office',
    actionLabel: 'Pay / View Details'
  },
  {
    id: 'staff_meeting',
    label: 'Staff Meeting',
    type: 'info',
    priority: 'high',
    category: 'duty',
    title: 'Urgent Staff Briefing',
    message: 'Dear Teachers,\n\nAll teaching staff are requested to attend a brief meeting in the staff room regarding upcoming exam duties and academic schedules.',
    venue: 'Main Staff Room',
    department: "Principal's Office"
  }
]

const SendNotification = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const { classes } = useSelector((state) => state.classes)
  const { currentStaff } = useSelector((state) => state.staff)
  
  const [recipientType, setRecipientType] = useState('class') // 'class' | 'standard' | 'class_teachers' | 'teachers' | 'all_staff' | 'user'
  const [sendMode, setSendMode] = useState('all') // 'all' or 'selected'
  const [classParents, setClassParents] = useState([])
  const [selectedParentIds, setSelectedParentIds] = useState([])
  const [isLoadingParents, setIsLoadingParents] = useState(false)
  const [parentSearch, setParentSearch] = useState('')
  const [selectedStandard, setSelectedStandard] = useState('')
  const [standardParents, setStandardParents] = useState([])
  const [selectedStandardParentIds, setSelectedStandardParentIds] = useState([])
  const [isLoadingStandardParents, setIsLoadingStandardParents] = useState(false)
  const [standardSendMode, setStandardSendMode] = useState('all')
  const [standardParentSearch, setStandardParentSearch] = useState('')
  const [staffRecipients, setStaffRecipients] = useState([])
  const [selectedStaffIds, setSelectedStaffIds] = useState([])
  const [isLoadingStaff, setIsLoadingStaff] = useState(false)
  const [staffSendMode, setStaffSendMode] = useState('all') // 'all' or 'selected'
  const [staffSearch, setStaffSearch] = useState('')
  const [attachment, setAttachment] = useState(null) // { url, originalName }
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [showMoreDetails, setShowMoreDetails] = useState(false)

  const isStaffGroupType = ['class_teachers', 'teachers', 'all_staff'].includes(recipientType)

  const standardsList = useMemo(() => {
    const set = new Set()
    classes.forEach((c) => {
      if (c.name) set.add(String(c.name).trim())
    })
    return Array.from(set).sort((a, b) => {
      const na = parseInt(a, 10)
      const nb = parseInt(b, 10)
      if (!isNaN(na) && !isNaN(nb)) return na - nb
      return a.localeCompare(b, undefined, { numeric: true })
    })
  }, [classes])
  
  const userRole = user?.role || 'parent'
  const isStaff = userRole === 'staff'
  
  useEffect(() => {
    if (userRole !== 'admin' && userRole !== 'staff') {
      toast.error('You do not have permission to send notifications')
      navigate('/notifications')
    }
  }, [userRole, navigate])

  const { register, handleSubmit, watch, reset, setValue, formState: { errors } } = useForm({
    defaultValues: {
      type: 'info',
      priority: 'normal',
      category: 'announcement',
      from: user?.name || ''
    }
  })

  const selectedClass = watch('classId')
  const previewValues = watch()

  useEffect(() => {
    dispatch(fetchClasses({ limit: 100 }))
  }, [dispatch])

  // When selected class changes, fetch connected parents
  useEffect(() => {
    if (selectedClass) {
      setIsLoadingParents(true)
      notificationService.getClassParents(selectedClass)
        .then((res) => {
          const parents = res.data || res || []
          setClassParents(parents)
          const allIds = parents.map((p) => p._id || p.id).filter(Boolean)
          setSelectedParentIds(allIds)
        })
        .catch(() => toast.error('Failed to load class parents'))
        .finally(() => setIsLoadingParents(false))
    } else {
      setClassParents([])
      setSelectedParentIds([])
    }
  }, [selectedClass])

  // When a staff group target is selected, fetch its recipients
  useEffect(() => {
    if (isStaffGroupType) {
      setIsLoadingStaff(true)
      setStaffSearch('')
      notificationService.getStaffRecipients(recipientType)
        .then((res) => {
          const list = res.data || []
          setStaffRecipients(list)
          setSelectedStaffIds(list.map((s) => s._id).filter(Boolean))
        })
        .catch(() => toast.error('Failed to load staff recipients'))
        .finally(() => setIsLoadingStaff(false))
    } else {
      setStaffRecipients([])
      setSelectedStaffIds([])
    }
  }, [recipientType, isStaffGroupType])

  // When a standard is selected, fetch parents across all divisions of that standard
  useEffect(() => {
    if (recipientType === 'standard' && selectedStandard) {
      setIsLoadingStandardParents(true)
      setStandardParentSearch('')
      notificationService.getStandardParents(selectedStandard)
        .then((res) => {
          const list = res.data || []
          setStandardParents(list)
          setSelectedStandardParentIds(list.map((p) => p._id).filter(Boolean))
        })
        .catch(() => toast.error('Failed to load standard parents'))
        .finally(() => setIsLoadingStandardParents(false))
    } else {
      setStandardParents([])
      setSelectedStandardParentIds([])
    }
  }, [recipientType, selectedStandard])

  const handleApplyTemplate = (tpl) => {
    setValue('type', tpl.type)
    setValue('priority', tpl.priority)
    setValue('category', tpl.category)
    setValue('title', tpl.title)
    setValue('message', tpl.message)
    if (tpl.venue) setValue('venue', tpl.venue)
    if (tpl.department) setValue('department', tpl.department)
    if (tpl.actionLabel) setValue('actionLabel', tpl.actionLabel)
    if (tpl.venue || tpl.department) setShowMoreDetails(true)
    toast.success(`Applied "${tpl.label}" template`)
  }

  const handleAttachmentUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploadingAttachment(true)
    try {
      const res = await notificationService.uploadAttachment(file)
      if (res.success && res.data) {
        setAttachment(res.data)
        toast.success(`Attached: ${res.data.originalName}`)
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload attachment')
    } finally {
      setIsUploadingAttachment(false)
    }
  }

  const handleToggleSelectAllStandard = () => {
    if (selectedStandardParentIds.length === standardParents.length) {
      setSelectedStandardParentIds([])
    } else {
      setSelectedStandardParentIds(standardParents.map((p) => p._id).filter(Boolean))
    }
  }

  const handleToggleStandardParent = (id) => {
    if (!id) return
    setSelectedStandardParentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleToggleSelectAll = () => {
    if (selectedParentIds.length === classParents.length) {
      setSelectedParentIds([])
    } else {
      const allIds = classParents.map((p) => p._id || p.id).filter(Boolean)
      setSelectedParentIds(allIds)
    }
  }

  const handleToggleParent = (id) => {
    if (!id) return
    setSelectedParentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleToggleSelectAllStaff = () => {
    if (selectedStaffIds.length === staffRecipients.length) {
      setSelectedStaffIds([])
    } else {
      setSelectedStaffIds(staffRecipients.map((s) => s._id).filter(Boolean))
    }
  }

  const handleToggleStaff = (id) => {
    if (!id) return
    setSelectedStaffIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const onSubmit = async (data) => {
    if (recipientType === 'class' && !data.classId) {
      toast.error('Please select a class')
      return
    }
    if (recipientType === 'class' && sendMode === 'selected' && selectedParentIds.length === 0) {
      toast.error('Please select at least one parent')
      return
    }
    if (recipientType === 'standard' && !selectedStandard) {
      toast.error('Please select a standard')
      return
    }
    if (recipientType === 'standard' && standardSendMode === 'selected' && selectedStandardParentIds.length === 0) {
      toast.error('Please select at least one parent')
      return
    }
    if (isStaffGroupType && staffSendMode === 'selected' && selectedStaffIds.length === 0) {
      toast.error('Please select at least one recipient')
      return
    }
    if (recipientType === 'user' && !selectedUser) {
      toast.error('Please select a recipient')
      return
    }

    const extraData = {
      ...(data.link?.trim() ? { link: data.link.trim() } : {}),
      ...(data.actionLabel?.trim() ? { actionLabel: data.actionLabel.trim() } : {}),
      ...(attachment ? { attachmentUrl: attachment.url, attachmentName: attachment.originalName } : {}),
      ...(data.priority ? { priority: data.priority } : {}),
      ...(data.category ? { category: data.category } : {}),
      ...(data.eventDate ? { eventDate: data.eventDate } : {}),
      ...(data.eventTime ? { eventTime: data.eventTime } : {}),
      ...(data.expiresAt ? { expiresAt: data.expiresAt } : {}),
      ...(data.venue?.trim() ? { venue: data.venue.trim() } : {}),
      ...(data.department?.trim() ? { department: data.department.trim() } : {}),
      ...(data.contactPhone?.trim() ? { contactPhone: data.contactPhone.trim() } : {}),
      ...(data.from?.trim() ? { from: data.from.trim() } : {}),
      ...(data.additionalNotes?.trim() ? { additionalNotes: data.additionalNotes.trim() } : {})
    }

    setIsSending(true)
    try {
      if (recipientType === 'class') {
        const cls = classes.find(c => c._id === data.classId)
        const classDisplayName = cls ? (cls.displayName || `${cls.name} ${cls.section || ''}`.trim()) : undefined
        const classData = { ...extraData, ...(classDisplayName ? { className: classDisplayName } : {}) }
        if (sendMode === 'all') {
          await notificationService.sendToClass(data.classId, data.title, data.message, data.type, classData)
          toast.success('Notification sent to all class parents')
        } else {
          for (const parentId of selectedParentIds) {
            await notificationService.sendToUser(parentId, data.title, data.message, data.type, classData)
          }
          toast.success(`Notification sent to ${selectedParentIds.length} selected parents`)
        }
      } else if (recipientType === 'standard') {
        const targetIds = standardSendMode === 'selected' ? selectedStandardParentIds : null
        const res = await notificationService.sendToStandard(
          selectedStandard,
          data.title,
          data.message,
          data.type,
          extraData,
          targetIds
        )
        toast.success(res.message || `Notification sent to Standard ${selectedStandard} parents`)
      } else if (isStaffGroupType) {
        const targetIds = staffSendMode === 'selected' ? selectedStaffIds : null
        const res = await notificationService.sendToStaffGroup(
          recipientType,
          data.title,
          data.message,
          data.type,
          extraData,
          targetIds
        )
        toast.success(res.message || 'Notification sent successfully')
      } else if (recipientType === 'user' && selectedUser) {
        await notificationService.sendToUser(selectedUser._id || selectedUser.id, data.title, data.message, data.type, extraData)
        toast.success(`Notification sent to ${selectedUser.name}`)
      }
      reset()
      setSelectedUser(null)
      setTimeout(() => navigate('/notifications'), 1500)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send notification')
    } finally {
      setIsSending(false)
    }
  }

  if (userRole !== 'admin' && userRole !== 'staff') return null

  const filteredParents = classParents.filter((p) => {
    if (!parentSearch.trim()) return true
    const q = parentSearch.toLowerCase()
    const pName = (p.name || '').toLowerCase()
    const pEmail = (p.email || '').toLowerCase()
    const sNames = (p.studentNames || []).join(' ').toLowerCase()
    return pName.includes(q) || pEmail.includes(q) || sNames.includes(q)
  })

  const filteredStaff = staffRecipients.filter((s) => {
    if (!staffSearch.trim()) return true
    const q = staffSearch.toLowerCase()
    const sName = (s.name || '').toLowerCase()
    const sEmail = (s.email || '').toLowerCase()
    const sRole = (s.role || '').toLowerCase()
    const sClasses = (s.classes || []).join(' ').toLowerCase()
    return sName.includes(q) || sEmail.includes(q) || sRole.includes(q) || sClasses.includes(q)
  })

  const staffGroupLabel = recipientType === 'class_teachers'
    ? 'Class Teachers'
    : recipientType === 'teachers'
      ? 'Teachers'
      : 'All Staff'

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/notifications')} className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Send Notification</h1>
          <p className="text-sm text-gray-500 mt-0.5">Send announcements, alerts, and detailed notices to parents, teachers, or staff</p>
        </div>
      </div>

      {isStaff && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
          <ShieldCheckIcon className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <p className="text-xs sm:text-sm text-emerald-800 font-medium">
            Staff Mode: You can send notifications directly to parents of students in your assigned classes.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Form */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="px-5 py-3 bg-gray-50 border-b border-gray-200">
            <h2 className="text-sm font-semibold text-gray-900">Notification Details</h2>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
            {/* Quick Notice Templates */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <SparklesIcon className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-semibold text-gray-700">Quick Templates</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {NOTICE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyTemplate(tpl)}
                    className="px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select {...register('type')} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white">
                  <option value="info">📌 Information</option>
                  <option value="success">✅ Success</option>
                  <option value="warning">⚠️ Warning</option>
                  <option value="error">❌ Error</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select {...register('priority')} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white">
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select {...register('category')} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white">
                  <option value="announcement">Announcement</option>
                  <option value="general">General</option>
                  <option value="exam">Exam</option>
                  <option value="attendance">Attendance</option>
                  <option value="duty">Duty</option>
                  <option value="event">Event</option>
                  <option value="urgent">Urgent Alert</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input {...register('title', { required: 'Title is required' })} className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 ${errors.title ? 'border-rose-500' : 'border-gray-200'}`} placeholder="e.g., Important Announcement" />
              {errors.title && <p className="mt-1 text-xs text-rose-500">{errors.title.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message *</label>
              <textarea {...register('message', { required: 'Message is required' })} rows={4} className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none ${errors.message ? 'border-rose-500' : 'border-gray-200'}`} placeholder="Type your message here..." />
              {errors.message && <p className="mt-1 text-xs text-rose-500">{errors.message.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Link (Optional)</label>
                <input {...register('link')} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" placeholder="https://example.com" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Button Label (Optional)</label>
                <input {...register('actionLabel')} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" placeholder="e.g., Download Circular" />
              </div>
            </div>

            {/* File / Circular Attachment */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Attach Circular / File (PDF or Image)</label>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors">
                  <PaperClipIcon className="w-4 h-4 text-gray-500" />
                  <span>{isUploadingAttachment ? 'Uploading...' : (attachment ? 'Replace File' : 'Upload PDF / Image')}</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                    onChange={handleAttachmentUpload}
                    disabled={isUploadingAttachment}
                    className="hidden"
                  />
                </label>
                {attachment && (
                  <div className="flex items-center gap-2 px-2.5 py-1.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-700 max-w-xs">
                    <span className="truncate">{attachment.originalName}</span>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      className="text-blue-500 hover:text-blue-800 font-bold"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* More / Advanced Details Toggle */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setShowMoreDetails((v) => !v)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 transition-colors"
              >
                <span>More Details (Date, Time, Expiry, Venue, Department, Contact)</span>
                {showMoreDetails ? <ChevronUpIcon className="w-4 h-4 text-gray-500" /> : <ChevronDownIcon className="w-4 h-4 text-gray-500" />}
              </button>
              {showMoreDetails && (
                <div className="p-3.5 space-y-3 bg-white border-t border-gray-200">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Event / Due Date</label>
                      <input type="date" {...register('eventDate')} className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Event Time</label>
                      <input type="time" {...register('eventTime')} className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Valid Until (Expiry)</label>
                      <input type="date" {...register('expiresAt')} className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Venue / Location</label>
                      <input {...register('venue')} className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" placeholder="e.g., Main Auditorium" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Department</label>
                      <input {...register('department')} className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" placeholder="e.g., Principal's Office / Exam Cell" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Sender Display Name (From)</label>
                      <input {...register('from')} className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" placeholder="e.g., Principal / School Admin" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Contact Phone (Optional)</label>
                      <input {...register('contactPhone')} className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white" placeholder="e.g., 9876543210" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Additional Notes / Instructions</label>
                    <textarea {...register('additionalNotes')} rows={2} className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none bg-white" placeholder="Optional extra details visible in notification details..." />
                  </div>
                </div>
              )}
            </div>

            <button type="submit" disabled={isSending} className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 shadow-sm mt-4">
              {isSending ? <LoadingSpinner size="sm" /> : <CheckIcon className="w-4 h-4" />}
              <span>{isSending ? 'Sending...' : 'Send Notification'}</span>
            </button>
          </form>
        </div>

        {/* Recipient Selection */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
            <div className="px-5 py-3 bg-gray-50 border-b border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900">Recipient Target</h3>
            </div>
            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => { setRecipientType('class'); setSelectedUser(null); }}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs sm:text-sm font-medium transition-all ${recipientType === 'class' ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                <AcademicCapIcon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 flex-shrink-0" />
                <span>Class Parents</span>
              </button>

              <button
                type="button"
                onClick={() => { setRecipientType('standard'); setSelectedUser(null); setStandardSendMode('all'); }}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs sm:text-sm font-medium transition-all ${recipientType === 'standard' ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                <Square3Stack3DIcon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 flex-shrink-0" />
                <span>Standard Parents</span>
              </button>

              <button
                type="button"
                onClick={() => { setRecipientType('class_teachers'); setSelectedUser(null); setStaffSendMode('all'); }}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs sm:text-sm font-medium transition-all ${recipientType === 'class_teachers' ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                <UsersIcon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 flex-shrink-0" />
                <span>Class Teachers</span>
              </button>

              <button
                type="button"
                onClick={() => { setRecipientType('teachers'); setSelectedUser(null); setStaffSendMode('all'); }}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs sm:text-sm font-medium transition-all ${recipientType === 'teachers' ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                <UserGroupIcon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 flex-shrink-0" />
                <span>Teachers</span>
              </button>

              <button
                type="button"
                onClick={() => { setRecipientType('all_staff'); setSelectedUser(null); setStaffSendMode('all'); }}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs sm:text-sm font-medium transition-all ${recipientType === 'all_staff' ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                <BriefcaseIcon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 flex-shrink-0" />
                <span>All Staff</span>
              </button>
              
              <button
                type="button"
                onClick={() => { setRecipientType('user'); setSelectedUser(null); }}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs sm:text-sm font-medium transition-all ${recipientType === 'user' ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                <UserIcon className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 flex-shrink-0" />
                <span>Specific User</span>
              </button>
            </div>
          </div>

          {recipientType === 'class' && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm space-y-4 p-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Class *</label>
                <select {...register('classId')} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white">
                  <option value="">-- Choose Class --</option>
                  {classes.map((cls) => (
                    <option key={cls._id} value={cls._id}>{cls.displayName || `${cls.name} ${cls.section || ''}`}</option>
                  ))}
                </select>
              </div>

              {selectedClass && (
                <>
                  {/* Send Mode Radio Buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSendMode('all')}
                      className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${sendMode === 'all' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                    >
                      📢 All Parents of Class
                    </button>
                    <button
                      type="button"
                      onClick={() => setSendMode('selected')}
                      className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${sendMode === 'selected' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                    >
                      👥 Selected Parents
                    </button>
                  </div>

                  {isLoadingParents ? (
                    <div className="py-6 flex justify-center">
                      <LoadingSpinner size="sm" />
                    </div>
                  ) : sendMode === 'selected' ? (
                    <div className="space-y-3 pt-2">
                      {/* Search parent */}
                      <div className="relative">
                        <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                        <input
                          type="text"
                          value={parentSearch}
                          onChange={(e) => setParentSearch(e.target.value)}
                          placeholder="Search parent or student name..."
                          className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-gray-50"
                        />
                      </div>

                      {/* Header Select All */}
                      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
                        <span>Selected: <strong className="text-emerald-600">{selectedParentIds.length}</strong> / {classParents.length}</span>
                        <button type="button" onClick={handleToggleSelectAll} className="text-emerald-600 hover:underline font-medium">
                          {selectedParentIds.length === classParents.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      {/* Parent List */}
                      <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100 bg-gray-50">
                        {filteredParents.length === 0 ? (
                          <div className="p-4 text-center text-xs text-gray-400">No parents found for this class</div>
                        ) : (
                          filteredParents.map((p) => {
                            const pId = p._id || p.id || p.key
                            const isChecked = selectedParentIds.includes(pId)
                            const studentText = (p.studentNames || []).join(', ')
                            const filteredStaff = staffRecipients.filter((s) => {
    if (!staffSearch.trim()) return true
    const q = staffSearch.toLowerCase()
    const sName = (s.name || '').toLowerCase()
    const sEmail = (s.email || '').toLowerCase()
    const sRole = (s.role || '').toLowerCase()
    const sClasses = (s.classes || []).join(' ').toLowerCase()
    return sName.includes(q) || sEmail.includes(q) || sRole.includes(q) || sClasses.includes(q)
  })

  const staffGroupLabel = recipientType === 'class_teachers'
    ? 'Class Teachers'
    : recipientType === 'teachers'
      ? 'Teachers'
      : 'All Staff'

  return (
                              <label key={pId} className="flex items-start gap-3 p-2.5 hover:bg-white cursor-pointer transition-colors">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleToggleParent(pId)}
                                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="text-xs font-semibold text-gray-900 truncate">{p.name || 'Parent'}</p>
                                    {p.phone && <span className="text-[10px] text-gray-400">({p.phone})</span>}
                                  </div>
                                  {studentText && (
                                    <span className="inline-block mt-0.5 px-2 py-0.5 text-[10px] font-medium text-emerald-700 bg-emerald-100/70 rounded">
                                      Student: {studentText} {p.studentAdmissionNos?.length > 0 ? `(Adm: ${p.studentAdmissionNos.join(', ')})` : ''}
                                    </span>
                                  )}
                                </div>
                              </label>
                            )
                          })
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50/60 rounded-lg border border-emerald-100 text-xs text-emerald-700">
                      📢 Notification will be sent to all parents of students in this class ({classParents.length} {classParents.length === 1 ? 'parent' : 'parents'}).
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {recipientType === 'standard' && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm space-y-4 p-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Standard *</label>
                <select
                  value={selectedStandard}
                  onChange={(e) => setSelectedStandard(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                >
                  <option value="">-- Choose Standard (e.g., 8, 9, 10) --</option>
                  {standardsList.map((std) => (
                    <option key={std} value={std}>Standard {std} (All Divisions)</option>
                  ))}
                </select>
              </div>

              {selectedStandard && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setStandardSendMode('all')}
                      className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${standardSendMode === 'all' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                    >
                      📢 All Standard {selectedStandard} Parents
                    </button>
                    <button
                      type="button"
                      onClick={() => setStandardSendMode('selected')}
                      className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${standardSendMode === 'selected' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                    >
                      👥 Selected ({selectedStandardParentIds.length})
                    </button>
                  </div>

                  {isLoadingStandardParents ? (
                    <div className="py-6 flex justify-center">
                      <LoadingSpinner size="sm" />
                    </div>
                  ) : standardSendMode === 'selected' ? (
                    <div className="space-y-3 pt-1">
                      <div className="relative">
                        <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                        <input
                          type="text"
                          value={standardParentSearch}
                          onChange={(e) => setStandardParentSearch(e.target.value)}
                          placeholder="Search parent, student, or class..."
                          className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-gray-50"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
                        <span>Selected: <strong className="text-emerald-600">{selectedStandardParentIds.length}</strong> / {standardParents.length}</span>
                        <button type="button" onClick={handleToggleSelectAllStandard} className="text-emerald-600 hover:underline font-medium">
                          {selectedStandardParentIds.length === standardParents.length ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>
                      <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100 bg-gray-50">
                        {standardParents
                          .filter((p) => {
                            if (!standardParentSearch.trim()) return true
                            const q = standardParentSearch.toLowerCase()
                            return (
                              (p.name || '').toLowerCase().includes(q) ||
                              (p.studentNames || []).join(' ').toLowerCase().includes(q) ||
                              (p.classes || []).join(' ').toLowerCase().includes(q)
                            )
                          })
                          .map((p) => (
                            <label key={p._id} className="flex items-start gap-3 p-2.5 hover:bg-white cursor-pointer transition-colors">
                              <input
                                type="checkbox"
                                checked={selectedStandardParentIds.includes(p._id)}
                                onChange={() => handleToggleStandardParent(p._id)}
                                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-gray-900 truncate">{p.name || 'Parent'}</p>
                                {(p.studentNames?.length > 0 || p.classes?.length > 0) && (
                                  <p className="text-[10px] text-emerald-700 mt-0.5">
                                    {p.classes?.join(', ')} {p.studentNames?.length > 0 ? `• ${p.studentNames.join(', ')}` : ''}
                                  </p>
                                )}
                              </div>
                            </label>
                          ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50/60 rounded-lg border border-emerald-100 text-xs text-emerald-700">
                      📢 Notification will be sent to all parents across Standard {selectedStandard} ({standardParents.length} {standardParents.length === 1 ? 'parent' : 'parents'}).
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {isStaffGroupType && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm space-y-4 p-5">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setStaffSendMode('all')}
                  className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${staffSendMode === 'all' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                >
                  📢 All {staffGroupLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setStaffSendMode('selected')}
                  className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${staffSendMode === 'selected' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}
                >
                  👥 Selected {staffGroupLabel}
                </button>
              </div>

              {isLoadingStaff ? (
                <div className="py-6 flex justify-center">
                  <LoadingSpinner size="sm" />
                </div>
              ) : staffSendMode === 'selected' ? (
                <div className="space-y-3 pt-1">
                  <div className="relative">
                    <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="text"
                      value={staffSearch}
                      onChange={(e) => setStaffSearch(e.target.value)}
                      placeholder="Search by name, role, or class..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-gray-50"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-500 px-1">
                    <span>Selected: <strong className="text-emerald-600">{selectedStaffIds.length}</strong> / {staffRecipients.length}</span>
                    <button type="button" onClick={handleToggleSelectAllStaff} className="text-emerald-600 hover:underline font-medium">
                      {selectedStaffIds.length === staffRecipients.length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>

                  <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100 bg-gray-50">
                    {filteredStaff.length === 0 ? (
                      <div className="p-4 text-center text-xs text-gray-400">No recipients found</div>
                    ) : (
                      filteredStaff.map((s) => {
                        const isChecked = selectedStaffIds.includes(s._id)
                        return (
                          <label key={s._id} className="flex items-start gap-3 p-2.5 hover:bg-white cursor-pointer transition-colors">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleStaff(s._id)}
                              className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-xs font-semibold text-gray-900 truncate">{s.name}</p>
                                {s.phone && <span className="text-[10px] text-gray-400">({s.phone})</span>}
                              </div>
                              <div className="flex flex-wrap gap-1 mt-0.5">
                                {s.classes?.length > 0 ? (
                                  <span className="inline-block px-2 py-0.5 text-[10px] font-medium text-emerald-700 bg-emerald-100/70 rounded">
                                    Class Teacher: {s.classes.join(', ')}
                                  </span>
                                ) : (
                                  <span className="inline-block px-2 py-0.5 text-[10px] font-medium text-blue-700 bg-blue-100/70 rounded capitalize">
                                    {(s.role || 'staff').replace(/_/g, ' ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </label>
                        )
                      })
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-emerald-50/60 rounded-lg border border-emerald-100 text-xs text-emerald-700">
                  📢 Notification will be sent to all {staffGroupLabel.toLowerCase()} ({staffRecipients.length} {staffRecipients.length === 1 ? 'recipient' : 'recipients'}).
                </div>
              )}
            </div>
          )}

          {recipientType === 'user' && (
            <div className="bg-white rounded-xl border border-gray-200 overflow-visible shadow-sm">
              <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 rounded-t-xl">
                <h3 className="text-sm font-semibold text-gray-900">Select Specific User</h3>
              </div>
              <div className="p-4">
                <UserSearchSelect
                  onSelect={(user) => setSelectedUser(user)}
                  selectedUser={selectedUser}
                  placeholder="Search user by name or email..."
                  label=""
                />
              </div>
            </div>
          )}

          {/* Live Notification Preview Card */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
            <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                <EyeIcon className="w-4 h-4 text-emerald-600" />
                Live Preview
              </span>
              <span className="text-[11px] font-medium text-gray-500">
                {previewValues.priority ? `${previewValues.priority.toUpperCase()} PRIORITY` : 'NORMAL'}
              </span>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-gray-900">
                  {previewValues.title?.trim() || 'Notification Title Preview'}
                </p>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-blue-100 text-blue-700 capitalize">
                    {previewValues.type || 'info'}
                  </span>
                  {previewValues.category && (
                    <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-indigo-100 text-indigo-700 capitalize">
                      {previewValues.category}
                    </span>
                  )}
                </div>
              </div>
              <p className="text-xs text-gray-600 whitespace-pre-wrap bg-gray-50 rounded-lg p-3 border border-gray-100">
                {previewValues.message?.trim() || 'Your notification message will appear here...'}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500">
                {previewValues.from && <span>From: <strong className="text-gray-700">{previewValues.from}</strong></span>}
                {previewValues.department && <span>Dept: <strong className="text-gray-700">{previewValues.department}</strong></span>}
                {(previewValues.eventDate || previewValues.eventTime) && (
                  <span>Date: <strong className="text-gray-700">{[previewValues.eventDate, previewValues.eventTime].filter(Boolean).join(' • ')}</strong></span>
                )}
                {previewValues.venue && <span>Venue: <strong className="text-gray-700">{previewValues.venue}</strong></span>}
                {attachment && <span>Attachment: <strong className="text-blue-700">{attachment.originalName}</strong></span>}
                {previewValues.link && (
                  <span className="text-emerald-700 font-medium">
                    [{previewValues.actionLabel || 'View Link'}]
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SendNotification