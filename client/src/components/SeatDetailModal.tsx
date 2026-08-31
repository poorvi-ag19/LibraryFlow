import React, { useState, useEffect } from 'react';
import { X, Armchair, User, Mail, GraduationCap, Loader2, Clock, RotateCcw } from 'lucide-react';
import type { Seat } from '../types';
import { doc, getDoc } from 'firebase/firestore';
import { db, auth, isFirebaseConfigured } from '../utils/firebase';
import { generateMockStudentRegistry } from '../utils/mockData';

// Local mock database of 500+ students for instant testing/demoing
const MOCK_STUDENT_REGISTRY = generateMockStudentRegistry();

interface SeatDetailModalProps {
  seat: Seat | null;
  tableName: string;
  roomName: string;
  isAdmin: boolean;
  onClose: () => void;
  onAllot?: (rollNo: string, name: string, email: string) => Promise<void>;
  onVacate?: () => Promise<void>;
  onMarkAway?: (seatId: string, isAway: boolean) => Promise<void>;
}

export const SeatDetailModal: React.FC<SeatDetailModalProps> = ({
  seat,
  tableName,
  roomName,
  isAdmin,
  onClose,
  onAllot,
  onVacate,
  onMarkAway,
}) => {
  const [rollNo, setRollNo] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  
  // Search states
  const [searchedStudent, setSearchedStudent] = useState<{
    name: string;
    email: string;
    branch: string;
    year?: string;
  } | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Time remaining state for countdown timer
  const [timeLeft, setTimeLeft] = useState<number>(0);

  // Countdown timer for away seats
  useEffect(() => {
    if (!seat || !seat.isOccupied || !seat.isAway || !seat.awayAt) return;

    const updateTimer = () => {
      const isDemoMode = !isFirebaseConfigured || auth.currentUser === null;
      const limitMs = isDemoMode ? 60 * 1000 : 60 * 60 * 1000;
      const elapsedMs = Date.now() - new Date(seat.awayAt || '').getTime();
      const remaining = Math.max(0, limitMs - elapsedMs);
      setTimeLeft(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [seat]);

  const formatTimeLeft = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleMarkAwayClick = async (isAway: boolean) => {
    if (!seat || !onMarkAway) return;
    setSubmitting(true);
    setError(null);
    try {
      await onMarkAway(seat.id, isAway);
    } catch (err: any) {
      setError(err.message || 'Failed to update seat status. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearchStudent = async () => {
    const cleanRoll = rollNo.trim().toUpperCase();
    if (!cleanRoll) {
      setSearchError('Please enter a roll number.');
      return;
    }

    setSearching(true);
    setSearchError(null);
    setSearchedStudent(null);

    try {
      let studentData = null;

      // 1. Try to fetch from Firestore if configured
      try {
        const studentDocRef = doc(db, 'students', cleanRoll);
        const studentDoc = await getDoc(studentDocRef);
        if (studentDoc.exists()) {
          studentData = studentDoc.data() as any;
        }
      } catch (firestoreErr) {
        console.warn('Firestore search failed, falling back to local registry:', firestoreErr);
      }

      // 2. Fall back to our local mock registry
      if (!studentData) {
        studentData = MOCK_STUDENT_REGISTRY[cleanRoll];
      }

      if (studentData) {
        setSearchedStudent({
          name: studentData.name,
          email: studentData.email,
          branch: studentData.branch,
          year: studentData.year,
        });
        setStudentName(studentData.name);
        setStudentEmail(studentData.email);
      } else {
        setSearchError('Student not found in database. (Try demo roll numbers like 2112345, 2112001)');
      }
    } catch (err: any) {
      setSearchError('Error searching student. Please try again.');
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  if (!seat) return null;

  const handleAllotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAllot) return;
    if (!rollNo.trim() || !studentName.trim()) {
      setError('Roll Number and Student Name are required.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      // Auto-fill email if empty, e.g. rollno@iitbhu.ac.in
      const finalEmail = studentEmail.trim() || `${rollNo.trim().toLowerCase()}@iitbhu.ac.in`;
      await onAllot(rollNo.trim(), studentName.trim(), finalEmail);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to allot seat. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVacateClick = async () => {
    if (!onVacate) return;
    setSubmitting(true);
    setError(null);
    try {
      await onVacate();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to vacate seat. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getOccupancyDuration = (isoString?: string) => {
    if (!isoString) return '';
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 60) {
      return `${diffMins}m ago`;
    }
    
    const diffHours = Math.floor(diffMins / 60);
    const remainingMins = diffMins % 60;
    return `${diffHours}h ${remainingMins}m ago`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-fade-in">
      
      {/* Modal Dialog Card */}
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 transition-colors animate-scale-in">
        
        {/* Top Accent Color Bar */}
        <div className={`h-2.5 w-full ${seat.isOccupied ? 'bg-rose-500' : 'bg-emerald-500'}`} />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Armchair className={`h-5 w-5 ${seat.isOccupied ? 'text-rose-500' : 'text-emerald-500'}`} />
            <h3 className="text-lg font-bold text-slate-950 dark:text-white">
              Seat #{seat.number} Details
            </h3>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition-colors disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex flex-col gap-5">
          
          {/* Location Info Blocks */}
          <div className="grid grid-cols-2 gap-4">
            {/* Room Info */}
            <div className="rounded-2xl bg-slate-50/50 p-4 border border-slate-100 dark:bg-slate-900/50 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Location
              </span>
              <p className="mt-1 text-sm font-semibold text-slate-850 dark:text-slate-200">
                Room {seat.roomNumber}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {roomName.split(' (')[0]}
              </p>
            </div>

            {/* Table Info */}
            <div className="rounded-2xl bg-slate-50/50 p-4 border border-slate-100 dark:bg-slate-900/50 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Position
              </span>
              <p className="mt-1 text-sm font-semibold text-slate-850 dark:text-slate-200">
                {tableName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seat {seat.number}
              </p>
            </div>
          </div>

          {/* Seat Status Row */}
          <div className="flex items-center justify-between rounded-2xl bg-slate-50/50 p-4 border border-slate-100 dark:bg-slate-900/50 dark:border-slate-800">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-355">
              Current Status
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
              seat.isOccupied
                ? seat.isAway
                  ? 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
                  : 'bg-rose-500/10 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'
                : 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${
                seat.isOccupied
                  ? seat.isAway ? 'bg-amber-500' : 'bg-rose-500'
                  : 'bg-emerald-500'
              }`} />
              {seat.isOccupied ? (seat.isAway ? 'Temporarily Away' : 'Occupied') : 'Available'}
            </span>
          </div>

          {/* Error Message */}
          {error && (
            <div className="text-xs font-semibold text-rose-650 bg-rose-50/50 border border-rose-100 rounded-xl p-3 dark:bg-rose-950/20 dark:border-rose-900/50 dark:text-rose-400">
              {error}
            </div>
          )}

          {/* Core Content based on Role and Occupancy */}
          {isAdmin ? (
            // ADMIN VIEW
            seat.isOccupied ? (
              // ADMIN: OCCUPIED SEAT VIEW (SHOW STUDENT DETAILS & VACATE BUTTON)
              <div className="flex flex-col gap-4">
                <div className="rounded-2xl border border-slate-150 bg-slate-50/30 p-4 dark:border-slate-800 dark:bg-slate-900/30 flex flex-col gap-3">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Occupant Information
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
                      <User className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{seat.studentName}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{seat.studentRollNo}</p>
                    </div>
                  </div>
                  {seat.studentEmail && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pl-1">
                      <Mail className="h-3.5 w-3.5" />
                      <span>{seat.studentEmail}</span>
                    </div>
                  )}
                </div>

                {seat.occupiedAt && (
                  <div className="flex flex-col gap-2 rounded-2xl border border-slate-100 bg-slate-50/30 p-4 dark:border-slate-800 dark:bg-slate-900/30 text-xs">
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                      <span>Occupied For:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {getOccupancyDuration(seat.occupiedAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                      <span>Occupation Time:</span>
                      <span className="font-semibold text-slate-850 dark:text-slate-300">
                        {new Date(seat.occupiedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                )}

                {/* Away Details Countdown Card */}
                {seat.isAway && (
                  <div className="flex flex-col gap-2 rounded-2xl border border-amber-100 bg-amber-50/20 p-4 dark:border-amber-900/30 dark:bg-amber-950/10 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-amber-700 dark:text-amber-400">
                      <Clock className="h-4 w-4" />
                      <span>Student is Away</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mt-1">
                      <span>Left Seat at:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {new Date(seat.awayAt || '').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                      <span>Auto-vacates in:</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400 animate-pulse">
                        {formatTimeLeft(timeLeft)}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-3 mt-2">
                  {/* Away Status Toggle Button */}
                  {seat.isAway ? (
                    <button
                      onClick={() => handleMarkAwayClick(false)}
                      disabled={submitting}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-400 dark:hover:bg-amber-900/40 transition-colors disabled:opacity-50"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Mark Student Returned
                    </button>
                  ) : (
                    <button
                      onClick={() => handleMarkAwayClick(true)}
                      disabled={submitting}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                    >
                      <Clock className="h-4 w-4 text-slate-400" />
                      Mark Student Away
                    </button>
                  )}

                  {/* Cancel & Vacate Actions */}
                  <div className="flex gap-3">
                    <button
                      onClick={onClose}
                      disabled={submitting}
                      className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleVacateClick}
                      disabled={submitting}
                      className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-600/10 hover:bg-rose-500 hover:shadow-rose-600/25 transition-all disabled:opacity-50"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      Vacate Seat
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              // ADMIN: AVAILABLE SEAT VIEW (SHOW ALLOTMENT FORM WITH SEARCH)
              <form onSubmit={handleAllotSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-3">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Allot Student
                  </span>
                  
                  {/* Roll Number Input & Search Button */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                        <GraduationCap className="h-4 w-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="Student Roll Number (e.g. 2112345)"
                        value={rollNo}
                        onChange={(e) => {
                          setRollNo(e.target.value);
                          // Clear previous search when input changes
                          if (searchedStudent) {
                            setSearchedStudent(null);
                            setStudentName('');
                            setStudentEmail('');
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSearchStudent();
                          }
                        }}
                        className="w-full rounded-xl border border-slate-250 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSearchStudent}
                      disabled={searching || !rollNo.trim()}
                      className="rounded-xl bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950/30 dark:text-indigo-400 dark:hover:bg-indigo-950/50 transition-all disabled:opacity-50 flex items-center gap-1 shrink-0"
                    >
                      {searching ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        'Search'
                      )}
                    </button>
                  </div>

                  {/* Search Error */}
                  {searchError && (
                    <p className="text-xs text-rose-500 dark:text-rose-450 pl-1 font-semibold">
                      {searchError}
                    </p>
                  )}

                  {/* Read-Only Student Details Card */}
                  {searchedStudent && (
                    <div className="mt-2 rounded-2xl border border-slate-150 bg-slate-50/30 p-4 dark:border-slate-800 dark:bg-slate-900/30 flex flex-col gap-2.5 animate-slide-up">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        Verified Student Profile
                      </span>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="col-span-2">
                          <span className="text-slate-400 dark:text-slate-500">Name:</span>
                          <p className="font-bold text-slate-900 dark:text-white">{searchedStudent.name}</p>
                        </div>
                        <div className="col-span-2">
                          <span className="text-slate-400 dark:text-slate-500">Email:</span>
                          <p className="font-semibold text-slate-800 dark:text-slate-200">{searchedStudent.email}</p>
                        </div>
                        <div>
                          <span className="text-slate-400 dark:text-slate-500">Branch:</span>
                          <p className="font-semibold text-slate-800 dark:text-slate-200">{searchedStudent.branch}</p>
                        </div>
                        {searchedStudent.year && (
                          <div>
                            <span className="text-slate-400 dark:text-slate-500">Year:</span>
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{searchedStudent.year}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !searchedStudent}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/10 hover:bg-indigo-500 hover:shadow-indigo-600/25 transition-all disabled:opacity-50 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-600 dark:disabled:shadow-none"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Allot Seat
                  </button>
                </div>
              </form>
            )
          ) : (
            // STUDENT VIEW (READ-ONLY)
            <div className="flex flex-col gap-4">
              {seat.isOccupied ? (
                // STUDENT VIEW: OCCUPIED SEAT INFO
                <div className="flex flex-col gap-3">
                  {seat.occupiedAt && (
                    <div className="flex flex-col gap-2 rounded-2xl border border-slate-100 bg-slate-50/30 p-4 dark:border-slate-800 dark:bg-slate-900/30 text-xs">
                      <div className="flex items-center justify-between text-slate-505 dark:text-slate-400">
                        <span>Occupied For:</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {getOccupancyDuration(seat.occupiedAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-505 dark:text-slate-400">
                        <span>Occupation Time:</span>
                        <span className="font-semibold text-slate-855 dark:text-slate-300">
                          {new Date(seat.occupiedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  )}

                  {seat.isAway ? (
                    <div className="flex flex-col gap-2 rounded-2xl border border-amber-100 bg-amber-50/20 p-4 dark:border-amber-900/30 dark:bg-amber-950/10 text-xs">
                      <div className="flex items-center gap-2 font-semibold text-amber-700 dark:text-amber-400">
                        <Clock className="h-4 w-4" />
                        <span>Occupant is Temporarily Away</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        This seat is reserved for another student who has stepped away. It will become vacant automatically if they do not return.
                      </p>
                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mt-1 pt-1 border-t border-amber-100/50 dark:border-amber-900/20">
                        <span>Auto-vacates in:</span>
                        <span className="font-bold text-amber-600 dark:text-amber-450 animate-pulse">
                          {formatTimeLeft(timeLeft)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-150 bg-slate-50/30 p-4 dark:border-slate-800 dark:bg-slate-900/30 flex flex-col gap-2 text-xs">
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        Occupant Details
                      </span>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-505">Allotted Roll Number:</span>
                        <span className="font-mono font-bold text-slate-950 dark:text-white">{seat.studentRollNo || 'N/A'}</span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                // STUDENT VIEW: AVAILABLE SEAT INFO
                <div className="flex flex-col items-center justify-center py-4 text-center">
                  <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-450">
                    This seat is vacant and available for study!
                  </p>
                  <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                    Please check in at the counter with the librarian on arrival.
                  </p>
                </div>
              )}

              <button
                onClick={onClose}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              >
                Close View
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
