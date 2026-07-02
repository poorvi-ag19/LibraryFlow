import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../utils/firebase';
import { Search, Calendar, Clock, User, Armchair, History } from 'lucide-react';

interface LogRecord {
  id: string;
  studentRollNo: string;
  studentName: string;
  studentEmail: string;
  seatId: string;
  seatNumber: number;
  roomNumber: number;
  roomName: string;
  tableName: string;
  checkInTime: string;
  checkOutTime: string | null;
}

interface AdminLogsProps {
  demoLogs?: LogRecord[]; // Optional logs for demo mode
}

export const AdminLogs: React.FC<AdminLogsProps> = ({ demoLogs = [] }) => {
  const [logs, setLogs] = useState<LogRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Load logs: from Firestore if configured, otherwise use demo logs
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLogs(demoLogs);
      setLoading(false);
      return;
    }

    setLoading(true);
    const logsRef = collection(db, 'logs');
    const q = query(logsRef, orderBy('checkInTime', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const records: LogRecord[] = [];
        snapshot.forEach((doc) => {
          records.push({ id: doc.id, ...doc.data() } as LogRecord);
        });
        setLogs(records);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching logs:', error);
        setLogs(demoLogs); // Fallback to demo logs on error
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [demoLogs]);

  // Filter logs based on search term
  const filteredLogs = useMemo(() => {
    if (!searchTerm.trim()) return logs;
    const term = searchTerm.toLowerCase().trim();
    return logs.filter(
      (log) =>
        log.studentName.toLowerCase().includes(term) ||
        log.studentRollNo.toLowerCase().includes(term) ||
        log.seatNumber.toString().includes(term) ||
        log.roomName.toLowerCase().includes(term) ||
        log.tableName.toLowerCase().includes(term)
    );
  }, [logs, searchTerm]);

  // Format date helper
  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Format time helper
  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  // Calculate duration helper
  const getDuration = (startIso: string, endIso: string | null) => {
    const start = new Date(startIso).getTime();
    const end = endIso ? new Date(endIso).getTime() : Date.now();
    const diffMs = end - start;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 60) {
      return `${diffMins} mins`;
    }
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 transition-colors">
      
      {/* Header and Search */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="h-5 w-5 text-indigo-500" />
            Student Allotment Records
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Audit trail of all student seat allocations and check-out times.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:max-w-xs">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          </div>
          <input
            type="text"
            placeholder="Search by Roll No, Name, Seat..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="mt-5 overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-500 border-t-transparent mb-3" />
            <span className="text-sm font-medium">Loading allotment records...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
            <User className="h-10 w-10 text-slate-300 dark:text-slate-700 mb-2" />
            <span className="text-sm font-semibold">No records found</span>
            <p className="text-xs mt-1">Try searching for a different term or allotting some seats.</p>
          </div>
        ) : (
          <table className="w-full min-w-[800px] border-collapse text-left text-sm text-slate-600 dark:text-slate-400">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-950/40 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Roll Number</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Check-In</th>
                <th className="py-3 px-4">Check-Out</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLogs.map((log) => {
                const isActive = log.checkOutTime === null;
                return (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-900/40 transition-colors"
                  >
                    {/* Student Info */}
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      <div className="flex flex-col">
                        <span>{log.studentName}</span>
                        <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">
                          {log.studentEmail}
                        </span>
                      </div>
                    </td>

                    {/* Roll Number */}
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-750 dark:text-slate-300">
                      {log.studentRollNo}
                    </td>

                    {/* Location */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <Armchair className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 dark:text-slate-300">
                            Seat #{log.seatNumber}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">
                            Room {log.roomNumber} • {log.tableName}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Check In */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col text-xs">
                        <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          {formatDate(log.checkInTime)}
                        </span>
                        <span className="flex items-center gap-1 text-slate-400 dark:text-slate-500 mt-0.5">
                          <Clock className="h-3 w-3" />
                          {formatTime(log.checkInTime)}
                        </span>
                      </div>
                    </td>

                    {/* Check Out */}
                    <td className="py-3.5 px-4">
                      {log.checkOutTime ? (
                        <div className="flex flex-col text-xs">
                          <span className="flex items-center gap-1 font-medium">
                            <Calendar className="h-3 w-3 text-slate-400" />
                            {formatDate(log.checkOutTime)}
                          </span>
                          <span className="flex items-center gap-1 text-slate-400 dark:text-slate-500 mt-0.5">
                            <Clock className="h-3 w-3" />
                            {formatTime(log.checkOutTime)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs italic text-slate-400 dark:text-slate-500">
                          --
                        </span>
                      )}
                    </td>

                    {/* Duration */}
                    <td className="py-3.5 px-4 font-semibold text-xs text-slate-700 dark:text-slate-355">
                      {getDuration(log.checkInTime, log.checkOutTime)}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        isActive
                          ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        <span className={`h-1 w-1 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        {isActive ? 'Active' : 'Checked Out'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
