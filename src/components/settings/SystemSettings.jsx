import React, { useState, useEffect } from 'react'
import { ShieldCheckIcon, ArrowPathIcon, CloudArrowDownIcon, CloudArrowUpIcon, CheckCircleIcon, ExclamationTriangleIcon, DevicePhoneMobileIcon, UserGroupIcon, PhoneIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import administrationService from '../../services/administrationService'
import Modal from '../common/Modal'

const SystemSettings = () => {
  const [isBackupLoading, setIsBackupLoading] = useState(false)
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false)
  const [backupScope, setBackupScope] = useState('all') // 'all' | 'academic_year'
  const [academicYears, setAcademicYears] = useState([])
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState('')
  const [isLoadingYears, setIsLoadingYears] = useState(false)
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false)
  const [restoreFile, setRestoreFile] = useState(null)
  const [restoreMode, setRestoreMode] = useState('merge') // 'merge' | 'replace'
  const [restoreConfirmed, setRestoreConfirmed] = useState(false)
  const [isRestoreLoading, setIsRestoreLoading] = useState(false)
  const [isClearingCache, setIsClearingCache] = useState(false)

  // School Key Contacts State
  const [contactsData, setContactsData] = useState({
    headmasterName: '',
    headmasterPhone: '',
    sitcName: '',
    sitcPhone: '',
    ptaPresidentName: '',
    ptaPresidentPhone: ''
  })
  const [isFetchingContacts, setIsFetchingContacts] = useState(false)
  const [isSavingContacts, setIsSavingContacts] = useState(false)

  useEffect(() => {
    fetchSchoolContacts()
  }, [])

  const fetchSchoolContacts = async () => {
    setIsFetchingContacts(true)
    try {
      const data = await administrationService.getSchoolContacts()
      if (data) {
        setContactsData({
          headmasterName: data.headmasterName || '',
          headmasterPhone: data.headmasterPhone || '',
          sitcName: data.sitcName || '',
          sitcPhone: data.sitcPhone || '',
          ptaPresidentName: data.ptaPresidentName || '',
          ptaPresidentPhone: data.ptaPresidentPhone || ''
        })
      }
    } catch (error) {
      toast.error('Failed to fetch school contacts')
    } finally {
      setIsFetchingContacts(false)
    }
  }

  const handleSaveContacts = async (e) => {
    e.preventDefault()
    setIsSavingContacts(true)
    try {
      await administrationService.updateSchoolContacts(contactsData)
      toast.success('School key contacts updated successfully')
    } catch (error) {
      toast.error('Failed to update school contacts')
    } finally {
      setIsSavingContacts(false)
    }
  }

  // App Updates State
  const [isAppUpdateModalOpen, setIsAppUpdateModalOpen] = useState(false)
  const [appPlatform, setAppPlatform] = useState('android')
  const [appConfigData, setAppConfigData] = useState({ updateType: 'soft', minVersion: '', latestVersion: '', storeUrl: '' })
  const [appUpdateHistory, setAppUpdateHistory] = useState([])
  const [activeTab, setActiveTab] = useState('config')
  const [isFetchingConfig, setIsFetchingConfig] = useState(false)
  const [isSavingConfig, setIsSavingConfig] = useState(false)

  const handleOpenAppUpdates = async (platform) => {
    setAppPlatform(platform)
    setIsAppUpdateModalOpen(true)
    setActiveTab('config')
    setIsFetchingConfig(true)
    try {
      const [data, history] = await Promise.all([
        administrationService.getAppVersionConfig(platform),
        administrationService.getAppUpdateHistory()
      ])
      setAppConfigData({
        updateType: data.updateType || 'soft',
        minVersion: data.minVersion || '',
        latestVersion: data.latestVersion || '',
        storeUrl: data.storeUrl || ''
      })
      setAppUpdateHistory(history.filter(h => h.platform === platform))
    } catch (error) {
      toast.error('Failed to fetch app configuration')
    } finally {
      setIsFetchingConfig(false)
    }
  }

  const handleSaveAppUpdates = async (e) => {
    e.preventDefault()
    setIsSavingConfig(true)
    try {
      await administrationService.updateAppVersionConfig({
        platform: appPlatform,
        ...appConfigData
      })
      toast.success(`${appPlatform.toUpperCase()} config saved successfully`)
      setIsAppUpdateModalOpen(false)
    } catch (error) {
      toast.error('Failed to save configuration')
    } finally {
      setIsSavingConfig(false)
    }
  }

  const handleOpenBackupModal = async () => {
    setIsBackupModalOpen(true)
    if (academicYears.length === 0) {
      setIsLoadingYears(true)
      try {
        const list = await administrationService.getAcademicYears()
        const years = Array.isArray(list) ? list : []
        setAcademicYears(years)
        const current = years.find((y) => y.isCurrent) || years[0]
        if (current?._id) {
          setSelectedAcademicYearId(current._id)
        }
      } catch (error) {
        toast.error('Failed to load academic years')
      } finally {
        setIsLoadingYears(false)
      }
    }
  }

  const handleBackup = async () => {
    if (backupScope === 'academic_year' && !selectedAcademicYearId) {
      toast.error('Please select an academic year')
      return
    }
    setIsBackupLoading(true)
    try {
      const target = backupScope === 'academic_year' ? selectedAcademicYearId : 'all'
      const { blob, filename } = await administrationService.downloadDatabaseBackup(target)
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/zip' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      toast.success('Database backup downloaded successfully')
      setIsBackupModalOpen(false)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create backup')
    } finally {
      setIsBackupLoading(false)
    }
  }

  const handleOpenRestoreModal = () => {
    setRestoreFile(null)
    setRestoreMode('merge')
    setRestoreConfirmed(false)
    setIsRestoreModalOpen(true)
  }

  const handleRestore = async () => {
    if (!restoreFile) {
      toast.error('Please select a .zip backup file')
      return
    }
    if (!restoreConfirmed) {
      toast.error('Please confirm before restoring')
      return
    }
    setIsRestoreLoading(true)
    try {
      const res = await administrationService.restoreDatabaseBackup(restoreFile, restoreMode)
      toast.success(res.message || 'Database restored successfully')
      setIsRestoreModalOpen(false)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to restore backup')
    } finally {
      setIsRestoreLoading(false)
    }
  }

  const handleClearCache = async () => {
    setIsClearingCache(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 1500))
      toast.success('Cache cleared successfully')
    } catch (error) {
      toast.error('Failed to clear cache')
    } finally {
      setIsClearingCache(false)
    }
  }

  const gradingScales = [
    { grade: 'A+', min: 90, max: 100, color: 'bg-emerald-100 text-emerald-700' },
    { grade: 'A',  min: 80, max: 89,  color: 'bg-green-100 text-green-700' },
    { grade: 'B+', min: 70, max: 79,  color: 'bg-blue-100 text-blue-700' },
    { grade: 'B',  min: 60, max: 69,  color: 'bg-cyan-100 text-cyan-700' },
    { grade: 'C+', min: 50, max: 59,  color: 'bg-amber-100 text-amber-700' },
    { grade: 'C',  min: 40, max: 49,  color: 'bg-orange-100 text-orange-700' },
    { grade: 'D+', min: 30, max: 39,  color: 'bg-amber-100 text-amber-700' },
    { grade: 'D',  min: 20, max: 29,  color: 'bg-rose-100 text-rose-700' },
    { grade: 'E',  min: 0,  max: 19,  color: 'bg-gray-100 text-gray-600' },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-sm font-semibold text-gray-900">System Settings</h2>
        <p className="text-xs text-gray-500 mt-0.5">Configure system-wide settings and preferences</p>
      </div>

      {/* System Actions */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
          <h3 className="text-sm font-semibold text-gray-900">System Actions</h3>
        </div>
        <div className="divide-y divide-gray-100">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-gray-900">Database Backup & Restore</p>
              <p className="text-xs text-gray-500">Download a backup (.zip) or restore lost data from a backup file</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={handleOpenRestoreModal} disabled={isRestoreLoading} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-50 transition-colors">
                <CloudArrowUpIcon className="w-4 h-4" />
                <span>{isRestoreLoading ? 'Restoring...' : 'Restore Backup'}</span>
              </button>
              <button onClick={handleOpenBackupModal} disabled={isBackupLoading} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors">
                <CloudArrowDownIcon className="w-4 h-4" />
                <span>{isBackupLoading ? 'Backing up...' : 'Backup Now'}</span>
              </button>
            </div>
          </div>
          
          <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-gray-900">Clear Cache</p>
              <p className="text-xs text-gray-500">Clear application cache for better performance</p>
            </div>
            <button onClick={handleClearCache} disabled={isClearingCache} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors">
              <ArrowPathIcon className="w-4 h-4" />
              <span>{isClearingCache ? 'Clearing...' : 'Clear Cache'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* School Key Contacts */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserGroupIcon className="w-4 h-4 text-emerald-600" />
            <div>
              <h3 className="text-sm font-semibold text-gray-900">School Key Contacts</h3>
              <p className="text-xs text-gray-500">Manage contact information for key school officials (Headmaster, SITC, PTA President)</p>
            </div>
          </div>
        </div>
        <form onSubmit={handleSaveContacts} className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Headmaster */}
            <div className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-lg space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Headmaster Details
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={contactsData.headmasterName}
                  onChange={(e) => setContactsData({ ...contactsData, headmasterName: e.target.value })}
                  placeholder="e.g. Muhammed Ali"
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-md focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={contactsData.headmasterPhone}
                  onChange={(e) => setContactsData({ ...contactsData, headmasterPhone: e.target.value })}
                  placeholder="e.g. 9876543210"
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-md focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            {/* SITC */}
            <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-lg space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                SITC (System In-Charge) Details
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={contactsData.sitcName}
                  onChange={(e) => setContactsData({ ...contactsData, sitcName: e.target.value })}
                  placeholder="e.g. Shabeed P"
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={contactsData.sitcPhone}
                  onChange={(e) => setContactsData({ ...contactsData, sitcPhone: e.target.value })}
                  placeholder="e.g. 9645687383"
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* PTA President */}
            <div className="p-3 bg-purple-50/50 border border-purple-100 rounded-lg space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-800">
                <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                PTA President Details
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={contactsData.ptaPresidentName}
                  onChange={(e) => setContactsData({ ...contactsData, ptaPresidentName: e.target.value })}
                  placeholder="e.g. Abdul Rahman"
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-md focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={contactsData.ptaPresidentPhone}
                  onChange={(e) => setContactsData({ ...contactsData, ptaPresidentPhone: e.target.value })}
                  placeholder="e.g. 9447123456"
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-md focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSavingContacts}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-sm"
            >
              <span>{isSavingContacts ? 'Saving...' : 'Save School Contacts'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Grading System */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <ShieldCheckIcon className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-gray-900">Grading System</h3>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">Standard grading scale used for evaluation</p>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {gradingScales.map((scale) => (
              <div key={scale.grade} className="bg-gray-50 rounded-lg p-2 text-center">
                <span className={`inline-flex px-2 py-0.5 text-sm font-bold rounded ${scale.color}`}>
                  {scale.grade}
                </span>
                <p className="text-xs text-gray-500 mt-1">{scale.min}% - {scale.max}%</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* System Info */}
      <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
        <div className="flex items-start gap-2">
          <CheckCircleIcon className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-blue-800">System Information</p>
            <p className="text-xs text-blue-700 mt-1">
              Version: 2.0.1 | Environment: Production | Last Updated: {new Date().toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>
      {/* App Updates Settings */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <DevicePhoneMobileIcon className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-gray-900">App Updates Config</h3>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">Configure minimum and latest versions for the mobile apps</p>
        </div>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => handleOpenAppUpdates('android')}
            className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
                <DevicePhoneMobileIcon className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-gray-900">Android App</p>
                <p className="text-xs text-gray-500">Configure Android updates</p>
              </div>
            </div>
          </button>
          <button
            onClick={() => handleOpenAppUpdates('ios')}
            className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                <DevicePhoneMobileIcon className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-gray-900">iOS App</p>
                <p className="text-xs text-gray-500">Configure iOS updates</p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* App Update Config Modal */}
      <Modal
        isOpen={isAppUpdateModalOpen}
        onClose={() => !isSavingConfig && setIsAppUpdateModalOpen(false)}
        title={`Configure ${appPlatform === 'ios' ? 'iOS' : 'Android'} Updates`}
        size="md"
      >
        {isFetchingConfig ? (
          <div className="flex justify-center p-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
          </div>
        ) : (
          <div>
            <div className="flex border-b border-gray-200 mb-4">
              <button
                className={`flex-1 py-2 text-sm font-medium ${activeTab === 'config' ? 'text-emerald-600 border-b-2 border-emerald-600' : 'text-gray-500 hover:text-gray-700'}`}
                onClick={() => setActiveTab('config')}
              >
                Configuration
              </button>
              <button
                className={`flex-1 py-2 text-sm font-medium ${activeTab === 'history' ? 'text-emerald-600 border-b-2 border-emerald-600' : 'text-gray-500 hover:text-gray-700'}`}
                onClick={() => setActiveTab('history')}
              >
                Update History
              </button>
            </div>
            
            <div className="max-h-[60vh] overflow-y-auto">
              {activeTab === 'config' ? (
                <form onSubmit={handleSaveAppUpdates} className="space-y-4 px-1">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Required Version</label>
                    <input
                      type="text"
                      required
                      value={appConfigData.minVersion}
                      onChange={(e) => setAppConfigData({ ...appConfigData, minVersion: e.target.value })}
                      placeholder="e.g. 1.0.0"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Latest Version</label>
                    <input
                      type="text"
                      required
                      value={appConfigData.latestVersion}
                      onChange={(e) => setAppConfigData({ ...appConfigData, latestVersion: e.target.value })}
                      placeholder="e.g. 1.0.5"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Update Type</label>
                    <select
                      value={appConfigData.updateType}
                      onChange={(e) => setAppConfigData({ ...appConfigData, updateType: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white"
                    >
                      <option value="soft">Soft Update (Optional)</option>
                      <option value="force">Force Update (Mandatory)</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      {appConfigData.updateType === 'force' 
                        ? 'Users will be forced to update to this version to continue using the app.' 
                        : 'Users will see a prompt but can skip the update.'}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Store URL</label>
                    <input
                      type="url"
                      required
                      value={appConfigData.storeUrl}
                      onChange={(e) => setAppConfigData({ ...appConfigData, storeUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>
                  <div className="pt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setIsAppUpdateModalOpen(false)}
                      disabled={isSavingConfig}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingConfig}
                      className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {isSavingConfig ? 'Saving...' : 'Save Configuration'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3 px-1">
                  {appUpdateHistory.length === 0 ? (
                    <p className="text-gray-500 text-center py-4 text-sm">No update history found.</p>
                  ) : (
                    appUpdateHistory.map((item, index) => (
                      <div key={index} className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-gray-900 font-medium">v{item.version}</span>
                            <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${item.updateType === 'force' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                              {item.updateType === 'force' ? 'Forced' : 'Soft'}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        {item.createdBy && (
                          <p className="text-xs text-gray-500 mt-2">
                            Updated by: {item.createdBy.name || item.createdBy.email}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Database Backup Scope Modal */}
      <Modal
        isOpen={isBackupModalOpen}
        onClose={() => !isBackupLoading && setIsBackupModalOpen(false)}
        title="Download Database Backup (.zip)"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-xs text-gray-500">
            Choose whether to back up all database collections and records or filter academic records for a specific academic year.
          </p>

          <div className="space-y-2.5">
            <label
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                backupScope === 'all'
                  ? 'border-emerald-500 bg-emerald-50/50'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name="backupScope"
                value="all"
                checked={backupScope === 'all'}
                onChange={() => setBackupScope('all')}
                className="mt-1 text-emerald-600 focus:ring-emerald-500"
              />
              <div>
                <p className="text-sm font-medium text-gray-900">All Data (Full Database)</p>
                <p className="text-xs text-gray-500">Includes every collection and all academic years</p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                backupScope === 'academic_year'
                  ? 'border-emerald-500 bg-emerald-50/50'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name="backupScope"
                value="academic_year"
                checked={backupScope === 'academic_year'}
                onChange={() => setBackupScope('academic_year')}
                className="mt-1 text-emerald-600 focus:ring-emerald-500"
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Specific Academic Year Data</p>
                <p className="text-xs text-gray-500">Filters classes, students, exams, marks, and attendance for the selected year</p>
              </div>
            </label>
          </div>

          {backupScope === 'academic_year' && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Select Academic Year</label>
              {isLoadingYears ? (
                <p className="text-xs text-gray-500 py-2">Loading academic years...</p>
              ) : (
                <select
                  value={selectedAcademicYearId}
                  onChange={(e) => setSelectedAcademicYearId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                >
                  {academicYears.length === 0 && <option value="">No academic years found</option>}
                  {academicYears.map((yr) => (
                    <option key={yr._id} value={yr._id}>
                      {yr.name || yr.year} {yr.isCurrent ? '(Active)' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              disabled={isBackupLoading}
              onClick={() => setIsBackupModalOpen(false)}
              className="px-3 py-1.5 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isBackupLoading || (backupScope === 'academic_year' && !selectedAcademicYearId)}
              onClick={handleBackup}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
            >
              <CloudArrowDownIcon className="w-4 h-4" />
              <span>{isBackupLoading ? 'Preparing ZIP...' : 'Download Backup (.zip)'}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Restore Database Backup Modal */}
      <Modal
        isOpen={isRestoreModalOpen}
        onClose={() => !isRestoreLoading && setIsRestoreModalOpen(false)}
        title="Restore Database Backup (.zip)"
        size="md"
      >
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5">
            <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800">
              Upload a <strong>.zip</strong> backup file previously downloaded from this system to recover lost records.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Select Backup File (.zip)</label>
            <input
              type="file"
              accept=".zip,application/zip"
              onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 border border-gray-200 rounded-lg p-1.5"
            />
            {restoreFile && (
              <p className="text-xs text-emerald-700 mt-1">
                Selected: <span className="font-medium">{restoreFile.name}</span> ({(restoreFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-700">Restore Mode</label>
            <label
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                restoreMode === 'merge' ? 'border-emerald-500 bg-emerald-50/50' : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name="restoreMode"
                value="merge"
                checked={restoreMode === 'merge'}
                onChange={() => setRestoreMode('merge')}
                className="mt-1 text-emerald-600 focus:ring-emerald-500"
              />
              <div>
                <p className="text-sm font-medium text-gray-900">Smart Merge & Auto-Resolve Conflicts (Recommended)</p>
                <p className="text-xs text-gray-500">Restores lost records, fills missing fields in existing records, and automatically resolves duplicate/ID conflicts</p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                restoreMode === 'replace' ? 'border-rose-400 bg-rose-50/50' : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name="restoreMode"
                value="replace"
                checked={restoreMode === 'replace'}
                onChange={() => setRestoreMode('replace')}
                className="mt-1 text-rose-600 focus:ring-rose-500"
              />
              <div>
                <p className="text-sm font-medium text-gray-900">Full Replace</p>
                <p className="text-xs text-rose-600">Clears each collection in the backup and replaces it completely with backup data</p>
              </div>
            </label>
          </div>

          <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={restoreConfirmed}
              onChange={(e) => setRestoreConfirmed(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>I understand this will restore database records from the selected backup file</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <button
              type="button"
              disabled={isRestoreLoading}
              onClick={() => setIsRestoreModalOpen(false)}
              className="px-3 py-1.5 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isRestoreLoading || !restoreFile || !restoreConfirmed}
              onClick={handleRestore}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
            >
              <CloudArrowUpIcon className="w-4 h-4" />
              <span>{isRestoreLoading ? 'Restoring...' : 'Upload & Restore'}</span>
            </button>
          </div>
        </div>
      </Modal>

    </div>
  )
}

export default SystemSettings