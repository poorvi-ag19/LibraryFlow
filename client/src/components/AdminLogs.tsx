import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, orderBy, onSnapshot, writeBatch, doc } from 'firebase/firestore';
import { db, isFirebaseConfigured, auth } from '../utils/firebase';
import { Search, Calendar, Clock, User, Armchair, History, Upload, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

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

  // CSV Import States
  const [csvUploading, setCsvUploading] = useState<boolean>(false);
  const [csvUploadResult, setCsvUploadResult] = useState<{ success: boolean; message: string } | null>(null);

  // Load logs: from Firestore if configured, otherwise use demo logs
  useEffect(() => {
    const isRealFirebaseUser = isFirebaseConfigured && auth.currentUser !== null;
    if (!isRealFirebaseUser) {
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

  // Handle CSV parsing and batch importing
  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvUploading(true);
    setCsvUploadResult(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) {
          throw new Error('Could not read file content.');
        }

        const lines = text.split(/\r?\n/);
        if (lines.length <= 1) {
          throw new Error('CSV file is empty or has no data rows.');
        }

        // Parse headers: look for roll, name, email, branch, year
        const rawHeaders = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, '').toLowerCase());
        
        const idxRoll = rawHeaders.findIndex(h => h.includes('roll') || h.includes('id'));
        const idxName = rawHeaders.findIndex(h => h.includes('name'));
        const idxEmail = rawHeaders.findIndex(h => h.includes('email') || h.includes('mail'));
        const idxBranch = rawHeaders.findIndex(h => h.includes('branch') || h.includes('dept') || h.includes('department'));
        const idxYear = rawHeaders.findIndex(h => h.includes('year') || h.includes('class'));

        if (idxRoll === -1 || idxName === -1) {
          throw new Error('CSV must contain at least "Roll Number" and "Name" columns.');
        }

        const students: Array<{ rollNo: string; name: string; email: string; branch: string; year: string }> = [];

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          // Simple CSV line parser split by comma, ignoring commas inside quotes
          const columns: string[] = [];
          let currentField = '';
          let inQuotes = false;
          for (let c = 0; c < line.length; c++) {
            const char = line[c];
            if (char === '"' || char === "'") {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              columns.push(currentField.trim());
              currentField = '';
            } else {
              currentField += char;
            }
          }
          columns.push(currentField.trim());

          if (columns.length <= Math.max(idxRoll, idxName)) continue;

          const rollNo = columns[idxRoll]?.replace(/^["']|["']$/g, '').trim().toUpperCase();
          const name = columns[idxName]?.replace(/^["']|["']$/g, '').trim();
          
          if (!rollNo || !name) continue;

          const email = idxEmail !== -1 && columns[idxEmail] 
            ? columns[idxEmail].replace(/^["']|["']$/g, '').trim() 
            : `${rollNo.toLowerCase()}@itbhu.ac.in`;
          
          const branch = idxBranch !== -1 && columns[idxBranch] 
            ? columns[idxBranch].replace(/^["']|["']$/g, '').trim() 
            : 'General';
          
          const year = idxYear !== -1 && columns[idxYear] 
            ? columns[idxYear].replace(/^["']|["']$/g, '').trim() 
            : '3rd Year';

          students.push({ rollNo, name, email, branch, year });
        }

        if (students.length === 0) {
          throw new Error('No valid student rows found in the CSV.');
        }

        const isRealFirebaseUser = isFirebaseConfigured && auth.currentUser !== null;
        if (isRealFirebaseUser) {
          // Upload to Firestore in batches of 500
          let uploadedCount = 0;
          let batch = writeBatch(db);

          for (let i = 0; i < students.length; i++) {
            const student = students[i];
            const docRef = doc(db, 'students', student.rollNo);
            batch.set(docRef, {
              name: student.name,
              email: student.email,
              branch: student.branch,
              year: student.year,
            });

            uploadedCount++;

            // Commit batch if limit reached
            if (uploadedCount % 500 === 0 || i === students.length - 1) {
              await batch.commit();
              batch = writeBatch(db);
            }
          }

          setCsvUploadResult({
            success: true,
            message: `Successfully imported ${students.length} students to live Firestore database!`,
          });
        } else {
          // Demo Mode Fallback: Merge into our global memory registry
          const existingRegistry = (window as any).MOCK_STUDENT_REGISTRY || {};
          
          students.forEach(s => {
            existingRegistry[s.rollNo] = {
              name: s.name,
              email: s.email,
              branch: s.branch,
              year: s.year
            };
          });

          (window as any).MOCK_STUDENT_REGISTRY = existingRegistry;
          
          setCsvUploadResult({
            success: true,
            message: `[Demo Mode] Successfully parsed ${students.length} student records into local memory. You can now search these roll numbers in the allotment modal!`,
          });
        }
      } catch (err: any) {
        console.error(err);
        setCsvUploadResult({
          success: false,
          message: err.message || 'Failed to parse and import CSV file.',
        });
      } finally {
        setCsvUploading(false);
        // Clear input value
        e.target.value = '';
      }
    };

    reader.readAsText(file);
  };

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
    <div className="flex flex-col gap-6">
      
      {/* CSV Import Panel */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Import Student Database</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Bulk upload students by uploading a `.csv` file. Must include columns: `Roll Number` and `Name` (others: `Email`, `Branch`, `Year` are optional).
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 shrink-0">
            {csvUploading ? (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Processing Database...
              </div>
            ) : (
              <label className="cursor-pointer inline-flex items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:shadow-indigo-600/20">
                Upload CSV
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleCsvImport}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Upload Result Alert */}
        {csvUploadResult && (
          <div className={`mt-4 flex items-start gap-2.5 rounded-xl p-3 border text-xs ${
            csvUploadResult.success 
              ? 'bg-emerald-50/70 border-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-400' 
              : 'bg-rose-50/70 border-rose-100 text-rose-800 dark:bg-rose-950/20 dark:border-rose-900/50 dark:text-rose-455'
          } animate-slide-up`}>
            {csvUploadResult.success ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-500" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
            )}
            <p className="font-semibold">{csvUploadResult.message}</p>
          </div>
        )}
      </div>

      {/* Audit Log Table Card */}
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
                            <span className="text-[10px] text-slate-400 dark:text-slate-505">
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
                          <span className="flex items-center gap-1 text-slate-400 dark:text-slate-505 mt-0.5">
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
                            <span className="flex items-center gap-1 text-slate-400 dark:text-slate-505 mt-0.5">
                              <Clock className="h-3 w-3" />
                              {formatTime(log.checkOutTime)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs italic text-slate-400 dark:text-slate-505">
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
    </div>
  );
};
