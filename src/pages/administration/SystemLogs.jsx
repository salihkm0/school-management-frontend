import React, { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import administrationService from '../../services/administrationService';
import { Terminal, RefreshCw, AlertTriangle, Info, AlertCircle, Clock, Trash2, ShieldCheck, Database, X } from 'lucide-react';
import toast from 'react-hot-toast';

const SystemLogs = () => {
  const { socket, isConnected } = useSelector((state) => state.socket);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filter, setFilter] = useState('all'); // all, error, info
  const [limit, setLimit] = useState(200);
  const [totalLogs, setTotalLogs] = useState(0);
  const [retentionInfo, setRetentionInfo] = useState(null);
  const [isPurging, setIsPurging] = useState(false);
  const [showRetentionModal, setShowRetentionModal] = useState(false);
  const logsEndRef = useRef(null);
  const logContainerRef = useRef(null);

  useEffect(() => {
    if (socket && isConnected) {
      const handleNewLog = (newLog) => {
        setLogs((prevLogs) => {
          // Add to end of array (terminal style)
          // Also respect current filter
          if (filter !== 'all' && newLog.level !== filter) {
            return prevLogs;
          }
          const updated = [...prevLogs, newLog];
          // Keep max 500 logs in state to prevent memory leaks
          if (updated.length > 500) return updated.slice(updated.length - 500);
          return updated;
        });
      };

      socket.on('new_system_log', handleNewLog);

      return () => {
        socket.off('new_system_log', handleNewLog);
      };
    }
  }, [socket, isConnected, filter]);

  const fetchLogs = async (isLoadMore = false) => {
    try {
      if (isLoadMore) setLoadingMore(true);
      else setLoading(true);

      const data = await administrationService.getSystemLogs({
        limit,
        level: filter !== 'all' ? filter : undefined
      });
      
      setTotalLogs(data.total);
      
      // DB sorts descending (newest first). Let's reverse it to display like a terminal (newest at bottom)
      setLogs(data.data.reverse());
      
      // If we are just loading initially or changing filter, scroll to bottom
      if (!isLoadMore && logsEndRef.current) {
        setTimeout(() => {
          logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } catch (error) {
      toast.error('Failed to fetch system logs');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const fetchRetentionInfo = async () => {
    try {
      const data = await administrationService.getLogRetentionInfo();
      setRetentionInfo(data);
    } catch (_) {}
  };

  useEffect(() => {
    fetchRetentionInfo();
  }, []);

  const handlePurgeOldLogs = async () => {
    if (!window.confirm('Delete all system and activity logs older than 3 months (90 days)? This action is permanent and frees database & disk space.')) {
      return;
    }
    try {
      setIsPurging(true);
      const res = await administrationService.cleanupOldLogs(90);
      toast.success(
        `Purged: ${res.result?.deletedSystemLogs || 0} system logs, ${res.result?.deletedActivities || 0} activity logs deleted!`
      );
      await fetchLogs();
      await fetchRetentionInfo();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to purge old logs');
    } finally {
      setIsPurging(false);
    }
  };

  useEffect(() => {
    // Reset limit when filter changes
    if (limit !== 200) {
      setLimit(200);
    } else {
      fetchLogs();
    }
  }, [filter]);

  useEffect(() => {
    fetchLogs(limit > 200);
  }, [limit]);

  useEffect(() => {
    // Only auto-scroll on new socket logs (when at bottom)
    if (logsEndRef.current && !loading && !loadingMore) {
      const container = logContainerRef.current;
      if (container) {
        // If we are already near the bottom, scroll down for new log
        const isNearBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 100;
        if (isNearBottom) {
          logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }
  }, [logs]);

  const getLogColor = (level) => {
    switch (level) {
      case 'error': return 'text-red-400';
      case 'warn': return 'text-yellow-400';
      case 'info': return 'text-blue-400';
      default: return 'text-gray-400';
    }
  };

  const getLogIcon = (level) => {
    switch (level) {
      case 'error': return <AlertCircle className="w-4 h-4 text-red-400" />;
      case 'warn': return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'info': return <Info className="w-4 h-4 text-blue-400" />;
      default: return <Terminal className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">System Logs</h1>
          <p className="text-sm text-gray-400 mt-1">Live application output</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* 3-Month Retention Badge */}
          <button
            onClick={() => setShowRetentionModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-400 hover:bg-emerald-900/60 hover:text-emerald-300 transition-colors shadow-sm"
            title="Click to view 3-Month Retention Policy Details"
          >
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Retention:</span> 3 Months
            <span className="text-emerald-500 text-[10px] bg-emerald-900/80 px-1.5 py-0.5 rounded font-mono">Auto-delete &gt;90d</span>
          </button>

          {/* Purge >3 Months Button */}
          <button
            onClick={handlePurgeOldLogs}
            disabled={isPurging}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-950/50 border border-red-800/60 text-red-300 hover:bg-red-900/60 hover:text-red-200 disabled:opacity-50 transition-colors shadow-sm"
            title="Manually purge logs older than 3 months immediately"
          >
            <Trash2 className={`w-3.5 h-3.5 text-red-400 ${isPurging ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Purge</span> &gt;3 Months
          </button>

          <div className="flex bg-gray-900 border border-gray-800 rounded-lg p-1">
            {['all', 'info', 'error'].map((level) => (
              <button
                key={level}
                onClick={() => setFilter(level)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                  filter === level 
                    ? 'bg-blue-600 text-white' 
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
          <button 
            onClick={() => { fetchLogs(); fetchRetentionInfo(); }}
            className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg transition-colors border border-gray-700"
            title="Refresh Logs"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex-1 bg-gray-950 border border-gray-800 rounded-xl overflow-hidden shadow-2xl relative font-mono text-sm flex flex-col">
        {/* Terminal Header */}
        <div className="bg-gray-900 border-b border-gray-800 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
            </div>
            <span className="text-gray-500 text-xs ml-2">bash - system.log</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="hidden sm:inline text-emerald-400/90 font-sans">Retention: 3 Months Auto-Purge</span>
          </div>
        </div>

        {/* Log Window */}
        <div ref={logContainerRef} className="flex-1 p-4 overflow-y-auto custom-scrollbar relative">
          {logs.length === 0 && !loading ? (
            <div className="text-gray-500 italic">No logs found.</div>
          ) : (
            <div className="space-y-1">
              {logs.length < totalLogs && (
                <div className="flex justify-center pb-4">
                  <button
                    onClick={() => setLimit(l => l + 200)}
                    disabled={loadingMore}
                    className="px-4 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs rounded-full border border-gray-700 transition-colors flex items-center gap-2"
                  >
                    {loadingMore ? <RefreshCw className="w-3 h-3 animate-spin" /> : null}
                    Load Older Logs ({logs.length} / {totalLogs})
                  </button>
                </div>
              )}
              {logs.map((log) => (
                <div key={log._id} className="flex gap-3 hover:bg-gray-900/50 py-1 rounded px-2 -mx-2 transition-colors">
                  <span className="text-gray-600 flex-shrink-0 w-44">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                  <div className="flex items-center flex-shrink-0 w-24 gap-1.5">
                    {getLogIcon(log.level)}
                    <span className={`font-semibold uppercase text-xs ${getLogColor(log.level)}`}>
                      {log.level}
                    </span>
                  </div>
                  <span className="text-gray-300 whitespace-pre-wrap break-all">
                    {log.message}
                    {log.meta && Object.keys(log.meta).length > 0 && (
                      <span className="block mt-1 text-gray-500 text-xs">
                        {JSON.stringify(log.meta)}
                      </span>
                    )}
                  </span>
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Retention Policy Modal */}
      {showRetentionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
            <button
              onClick={() => setShowRetentionModal(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/80 text-emerald-400">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Log Retention Policy</h3>
                <p className="text-xs text-gray-400">Automated 3-Month Lifecycle Management</p>
              </div>
            </div>

            <div className="space-y-3 mb-6 font-sans text-sm">
              <div className="bg-gray-950/80 border border-gray-800 rounded-xl p-3.5 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400">Retention Period</span>
                  <span className="font-semibold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800/60">
                    90 Days (3 Months)
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400">Auto-Deletion Engine</span>
                  <span className="font-semibold text-gray-200">MongoDB TTL + Daily 24h Purge</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400">Scope</span>
                  <span className="text-gray-300">System Logs, Audit Activities &amp; Disk Log Files</span>
                </div>
              </div>

              {retentionInfo && (
                <div className="bg-gray-950/80 border border-gray-800 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Total System Logs in DB</span>
                    <span className="font-mono text-gray-200">{retentionInfo.systemLogs?.total?.toLocaleString() ?? '—'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Total Audit Activities</span>
                    <span className="font-mono text-gray-200">{retentionInfo.auditActivities?.total?.toLocaleString() ?? '—'}</span>
                  </div>
                  {retentionInfo.systemLogs?.oldestTimestamp && (
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Oldest Log in DB</span>
                      <span className="font-mono text-gray-300">
                        {new Date(retentionInfo.systemLogs.oldestTimestamp).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {retentionInfo.fileLogs && (
                    <div className="flex justify-between items-center pt-1 border-t border-gray-800/80">
                      <span className="text-gray-400">Physical Log Files</span>
                      <span className="font-mono text-gray-300">
                        combined: {retentionInfo.fileLogs['combined.log']?.sizeMb || '0'} MB | error: {retentionInfo.fileLogs['error.log']?.sizeMb || '0'} MB
                      </span>
                    </div>
                  )}
                </div>
              )}

              <p className="text-xs text-gray-400 leading-relaxed">
                All records older than 90 days are automatically deleted every 24 hours to keep the system fast and minimize disk consumption. You can also trigger an immediate purge below.
              </p>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setShowRetentionModal(false)}
                className="px-4 py-2 text-xs font-medium text-gray-300 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setShowRetentionModal(false);
                  handlePurgeOldLogs();
                }}
                disabled={isPurging}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Purge &gt;3 Months Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SystemLogs;
