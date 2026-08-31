import { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { RoomSelector } from './components/RoomSelector';
import { SeatMap } from './components/SeatMap';
import { SeatDetailModal } from './components/SeatDetailModal';
import { Login } from './components/Login';
import { AdminLogs } from './components/AdminLogs';
import { generateMockRooms, calculateRoomStats } from './utils/mockData';
import { 
  auth, 
  db, 
  isFirebaseConfigured, 
  logOut, 
  isAdmin, 
  initializeSeatsIfEmpty 
} from './utils/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { 
  collection, 
  doc, 
  onSnapshot, 
  updateDoc, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  limit 
} from 'firebase/firestore';
import type { Room, Seat } from './types';
import { Activity, Play, Pause, RefreshCw, LayoutDashboard, History } from 'lucide-react';

interface LocalUser {
  email: string;
  displayName: string;
  photoURL: string | null;
}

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

function App() {
  // Theme management (Dark / Light)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(!darkMode);

  // Authentication State
  const [user, setUser] = useState<User | LocalUser | null>(null);
  const [isAdminUser, setIsAdminUser] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // Seat & Room State management (holds the merged live or local rooms data)
  const [rooms, setRooms] = useState<Room[]>(() => {
    const savedRooms = localStorage.getItem('library_rooms_demo');
    if (savedRooms) {
      try {
        return JSON.parse(savedRooms);
      } catch (e) {
        console.error('Failed to parse saved rooms from localStorage', e);
      }
    }
    return generateMockRooms();
  });
  const [currentRoomNumber, setCurrentRoomNumber] = useState<number>(1);
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  
  // Admin View tab: 'map' or 'logs'
  const [adminTab, setAdminTab] = useState<'map' | 'logs'>('map');
  
  // Demo mode local records (when Firebase is not configured or in Demo Mode)
  const [demoLogs, setDemoLogs] = useState<LogRecord[]>(() => {
    const savedLogs = localStorage.getItem('library_logs_demo');
    if (savedLogs) {
      try {
        return JSON.parse(savedLogs);
      } catch (e) {
        console.error('Failed to parse saved logs from localStorage', e);
      }
    }
    return [];
  });

  // Filtering & Search
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'available' | 'occupied'>('all');

  // Real-time Simulation Toggle (only for local Demo Mode)
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Static rooms template used to merge Firestore seat updates
  const roomsTemplate = useMemo(() => generateMockRooms(), []);

  // 1. Firebase Authentication Listener
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        setIsAdminUser(isAdmin(firebaseUser));
      } else {
        setUser(null);
        setIsAdminUser(false);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Initialize and Listen to Firestore Seats
  useEffect(() => {
    const isRealFirebaseUser = isFirebaseConfigured && auth.currentUser !== null;
    if (!isRealFirebaseUser || !user) {
      // If not logged in or not using Firebase, we just use local/demo state
      return;
    }

    // Seed the database if it's empty
    initializeSeatsIfEmpty();

    // Listen to real-time seat changes in Firestore
    const seatsRef = collection(db, 'seats');
    const unsubscribe = onSnapshot(seatsRef, (snapshot) => {
      const dbSeats: any[] = [];
      snapshot.forEach((doc) => {
        dbSeats.push(doc.data());
      });

      if (dbSeats.length > 0) {
        // Rebuild the rooms array by merging the Firestore seat statuses into our layout template
        const updatedRooms = roomsTemplate.map((room) => ({
          ...room,
          tables: room.tables.map((table) => ({
            ...table,
            seats: table.seats.map((seat) => {
              const dbSeat = dbSeats.find((s) => s.id === seat.id);
              return dbSeat ? { ...seat, ...dbSeat } : seat;
            }),
          })),
        }));
        setRooms(updatedRooms);
      }
    });

    return () => unsubscribe();
  }, [user, roomsTemplate]);

  // 3. Local Simulator Effect (Only active in Demo Mode when simulator is turned on)
  useEffect(() => {
    if (!isSimulating || isFirebaseConfigured) return;

    const interval = setInterval(() => {
      setRooms((prevRooms) => {
        const randomRoomIdx = Math.floor(Math.random() * prevRooms.length);
        const room = prevRooms[randomRoomIdx];
        const randomTableIdx = Math.floor(Math.random() * room.tables.length);
        const table = room.tables[randomTableIdx];
        const randomSeatIdx = Math.floor(Math.random() * table.seats.length);
        
        return prevRooms.map((r, rIdx) => {
          if (rIdx !== randomRoomIdx) return r;
          return {
            ...r,
            tables: r.tables.map((t, tIdx) => {
              if (tIdx !== randomTableIdx) return t;
              return {
                ...t,
                seats: t.seats.map((s, sIdx) => {
                  if (sIdx !== randomSeatIdx) return s;
                  const nextOccupied = !s.isOccupied;
                  
                  // In local demo mode, we also log these simulated events
                  if (nextOccupied) {
                    const rollNo = `DEMO${Math.floor(100000 + Math.random() * 900000)}`;
                    const names = ['Aarav', 'Vihaan', 'Sai', 'Ananya', 'Diya', 'Ishaan', 'Kabir', 'Rohan'];
                    const randomName = names[Math.floor(Math.random() * names.length)] + ' (Simulated)';
                    
                    const newLog: LogRecord = {
                      id: `log_${Date.now()}_${s.id}`,
                      studentRollNo: rollNo,
                      studentName: randomName,
                      studentEmail: `${rollNo.toLowerCase()}@iitbhu.ac.in`,
                      seatId: s.id,
                      seatNumber: s.number,
                      roomNumber: s.roomNumber,
                      roomName: r.name,
                      tableName: t.name,
                      checkInTime: new Date().toISOString(),
                      checkOutTime: null
                    };
                    setDemoLogs(prev => [newLog, ...prev]);
                  } else {
                    // Find active log for this seat and check it out
                    setDemoLogs(prev => prev.map(log => 
                      log.seatId === s.id && log.checkOutTime === null 
                        ? { ...log, checkOutTime: new Date().toISOString() } 
                        : log
                    ));
                  }

                  return {
                    ...s,
                    isOccupied: nextOccupied,
                    occupiedAt: nextOccupied ? new Date().toISOString() : undefined,
                    studentRollNo: nextOccupied ? 'DEMO_SIM' : undefined,
                    studentName: nextOccupied ? 'Simulated Student' : undefined,
                  };
                }),
              };
            }),
          };
        });
      });
    }, 12000);

    return () => clearInterval(interval);
  }, [isSimulating]);

  // 4. Auto-vacate timer check for seats marked as "Away"
  useEffect(() => {
    const checkInterval = setInterval(async () => {
      const isRealFirebaseUser = isFirebaseConfigured && auth.currentUser !== null;
      
      // Auto-vacate threshold: 1 minute in Demo/Offline mode, 1 hour in Live Production Mode
      const timeoutThreshold = isRealFirebaseUser ? 60 * 60 * 1000 : 60 * 1000;
      
      const now = Date.now();
      const seatsToVacate: Array<{ seat: Seat; docId: string }> = [];

      rooms.forEach((r) => {
        r.tables.forEach((t) => {
          t.seats.forEach((s) => {
            if (s.isOccupied && s.isAway && s.awayAt) {
              const awayTime = new Date(s.awayAt).getTime();
              if (now - awayTime >= timeoutThreshold) {
                // Determine document ID for Firestore if live
                const docId = `r${s.roomNumber}_t${s.tableId.replace(/-/g, '_')}_s${s.number}`;
                seatsToVacate.push({ seat: s, docId });
              }
            }
          });
        });
      });

      if (seatsToVacate.length === 0) return;

      console.log(`Auto-vacating ${seatsToVacate.length} expired seats...`);

      if (isRealFirebaseUser) {
        // Live Mode: Write each vacation to Firestore
        for (const item of seatsToVacate) {
          try {
            const seatDocRef = doc(db, 'seats', item.docId);
            
            // 1. Vacate seat in Firestore
            await updateDoc(seatDocRef, {
              isOccupied: false,
              occupiedAt: null,
              isAway: false,
              awayAt: null,
              studentRollNo: null,
              studentName: null,
              studentEmail: null,
            });

            // 2. Find and update active log
            const logsRef = collection(db, 'logs');
            const q = query(
              logsRef, 
              where('seatId', '==', item.seat.id), 
              where('checkOutTime', '==', null),
              limit(1)
            );
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
              const logDoc = querySnapshot.docs[0];
              const logDocRef = doc(db, 'logs', logDoc.id);
              await updateDoc(logDocRef, {
                checkOutTime: new Date().toISOString(),
              });
            }
          } catch (err) {
            console.error(`Failed to auto-vacate live seat ${item.seat.id}:`, err);
          }
        }
      } else {
        // Local Mode: Update state and localStorage
        const checkOutTime = new Date().toISOString();
        
        setRooms((prevRooms) => {
          const updated = prevRooms.map((r) => ({
            ...r,
            tables: r.tables.map((t) => ({
              ...t,
              seats: t.seats.map((s) => {
                const shouldVacate = seatsToVacate.some((x) => x.seat.id === s.id);
                if (!shouldVacate) return s;
                return {
                  ...s,
                  isOccupied: false,
                  occupiedAt: undefined,
                  isAway: false,
                  awayAt: undefined,
                  studentRollNo: undefined,
                  studentName: undefined,
                  studentEmail: undefined,
                };
              }),
            })),
          }));
          localStorage.setItem('library_rooms_demo', JSON.stringify(updated));
          return updated;
        });

        // Update local logs
        setDemoLogs((prev) => {
          const updatedLogs = prev.map((log) => {
            const shouldVacate = seatsToVacate.some((x) => x.seat.id === log.seatId);
            if (shouldVacate && log.checkOutTime === null) {
              return { ...log, checkOutTime };
            }
            return log;
          });
          localStorage.setItem('library_logs_demo', JSON.stringify(updatedLogs));
          return updatedLogs;
        });
      }
    }, 5000);

    return () => clearInterval(checkInterval);
  }, [rooms, roomsTemplate]);


  // Find active room data
  const currentRoom = useMemo(() => {
    return rooms.find((r) => r.number === currentRoomNumber) || rooms[0];
  }, [rooms, currentRoomNumber]);

  // Calculate stats for current active room
  const currentRoomStats = useMemo(() => {
    return calculateRoomStats(currentRoom);
  }, [currentRoom]);

  // Reactively lookup selected seat properties to reflect live changes
  const selectedSeat = useMemo(() => {
    if (!selectedSeatId) return null;
    for (const r of rooms) {
      for (const t of r.tables) {
        const found = t.seats.find((s) => s.id === selectedSeatId);
        if (found) return found;
      }
    }
    return null;
  }, [selectedSeatId, rooms]);

  const selectedSeatTable = useMemo(() => {
    if (!selectedSeatId) return '';
    for (const r of rooms) {
      for (const t of r.tables) {
        if (t.seats.some((s) => s.id === selectedSeatId)) {
          return t.name;
        }
      }
    }
    return '';
  }, [selectedSeatId, rooms]);

  const selectedSeatRoomName = useMemo(() => {
    if (!selectedSeatId) return '';
    const roomNum = selectedSeat?.roomNumber;
    const r = rooms.find((x) => x.number === roomNum);
    return r ? r.name : '';
  }, [selectedSeatId, selectedSeat, rooms]);

  // --- ACTIONS ---

  const handleLoginSuccess = (loggedInUser: any, isAdminUser: boolean) => {
    setUser(loggedInUser);
    setIsAdminUser(isAdminUser);
  };

  const handleLogout = async () => {
    if (isFirebaseConfigured) {
      await logOut();
    }
    setUser(null);
    setIsAdminUser(false);
    setDemoLogs([]);
    setRooms(generateMockRooms());
  };

  /**
   * Allots a seat to a student
   */
  const handleAllotSeat = async (rollNo: string, name: string, email: string) => {
    if (!selectedSeat) return;

    let firestoreSuccess = false;

    if (isFirebaseConfigured) {
      try {
        // 1. Update Seat Document in Firestore
        const docId = `r${selectedSeat.roomNumber}_t${selectedSeat.tableId.replace(/-/g, '_')}_s${selectedSeat.number}`;
        const seatDocRef = doc(db, 'seats', docId);
        const checkInTime = new Date().toISOString();

        await updateDoc(seatDocRef, {
          isOccupied: true,
          occupiedAt: checkInTime,
          studentRollNo: rollNo,
          studentName: name,
          studentEmail: email,
        });

        // 2. Add History Record to logs collection in Firestore
        const logsRef = collection(db, 'logs');
        await addDoc(logsRef, {
          studentRollNo: rollNo,
          studentName: name,
          studentEmail: email,
          seatId: selectedSeat.id,
          seatNumber: selectedSeat.number,
          roomNumber: selectedSeat.roomNumber,
          roomName: selectedSeatRoomName,
          tableName: selectedSeatTable,
          checkInTime: checkInTime,
          checkOutTime: null,
        });

        firestoreSuccess = true;
      } catch (err: any) {
        console.warn("Firestore allot write failed:", err);
        // If logged in with a real Google Account, throw the permission error to show it in the modal
        if (auth.currentUser !== null) {
          throw err;
        }
      }
    }

    if (!firestoreSuccess) {
      // Local Demo Mode State Update & LocalStorage Persistence
      const checkInTime = new Date().toISOString();
      
      setRooms((prevRooms) => {
        const updated = prevRooms.map((r) => {
          if (r.number !== selectedSeat.roomNumber) return r;
          return {
            ...r,
            tables: r.tables.map((t) => {
              if (t.id !== selectedSeat.tableId) return t;
              return {
                ...t,
                seats: t.seats.map((s) => {
                  if (s.id !== selectedSeat.id) return s;
                  return {
                    ...s,
                    isOccupied: true,
                    occupiedAt: checkInTime,
                    studentRollNo: rollNo,
                    studentName: name,
                    studentEmail: email,
                  };
                }),
              };
            }),
          };
        });
        localStorage.setItem('library_rooms_demo', JSON.stringify(updated));
        return updated;
      });

      // Append to local demo logs
      const newLog: LogRecord = {
        id: `log_${Date.now()}_${selectedSeat.id}`,
        studentRollNo: rollNo,
        studentName: name,
        studentEmail: email,
        seatId: selectedSeat.id,
        seatNumber: selectedSeat.number,
        roomNumber: selectedSeat.roomNumber,
        roomName: selectedSeatRoomName,
        tableName: selectedSeatTable,
        checkInTime: checkInTime,
        checkOutTime: null
      };

      setDemoLogs((prev) => {
        const updatedLogs = [newLog, ...prev];
        localStorage.setItem('library_logs_demo', JSON.stringify(updatedLogs));
        return updatedLogs;
      });

      // Show notice if Firebase configuration exists but write failed
      if (isFirebaseConfigured) {
        throw new Error('Seat allotted locally in browser. (Firebase Firestore write was rejected due to permissions; check security rules to allow public writes).');
      }
    }
  };

  /**
   * Vacates an occupied seat
   */
  const handleVacateSeat = async () => {
    if (!selectedSeat) return;

    let firestoreSuccess = false;

    if (isFirebaseConfigured) {
      try {
        // 1. Update Seat Document in Firestore
        const docId = `r${selectedSeat.roomNumber}_t${selectedSeat.tableId.replace(/-/g, '_')}_s${selectedSeat.number}`;
        const seatDocRef = doc(db, 'seats', docId);

        await updateDoc(seatDocRef, {
          isOccupied: false,
          occupiedAt: null,
          studentRollNo: null,
          studentName: null,
          studentEmail: null,
        });

        // 2. Find the active log (where checkOutTime is null) and update it
        const logsRef = collection(db, 'logs');
        const q = query(
          logsRef, 
          where('seatId', '==', selectedSeat.id), 
          where('checkOutTime', '==', null),
          limit(1)
        );
        
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const logDoc = querySnapshot.docs[0];
          const logDocRef = doc(db, 'logs', logDoc.id);
          await updateDoc(logDocRef, {
            checkOutTime: new Date().toISOString(),
          });
        }

        firestoreSuccess = true;
      } catch (err: any) {
        console.warn("Firestore vacate write failed:", err);
        if (auth.currentUser !== null) {
          throw err;
        }
      }
    }

    if (!firestoreSuccess) {
      // Local Demo Mode State Update & LocalStorage Persistence
      const checkOutTime = new Date().toISOString();

      setRooms((prevRooms) => {
        const updated = prevRooms.map((r) => {
          if (r.number !== selectedSeat.roomNumber) return r;
          return {
            ...r,
            tables: r.tables.map((t) => {
              if (t.id !== selectedSeat.tableId) return t;
              return {
                ...t,
                seats: t.seats.map((s) => {
                  if (s.id !== selectedSeat.id) return s;
                  return {
                    ...s,
                    isOccupied: false,
                    occupiedAt: undefined,
                    studentRollNo: undefined,
                    studentName: undefined,
                    studentEmail: undefined,
                  };
                }),
              };
            }),
          };
        });
        localStorage.setItem('library_rooms_demo', JSON.stringify(updated));
        return updated;
      });

      // Update local demo logs
      setDemoLogs((prev) => {
        const updatedLogs = prev.map((log) => 
          log.seatId === selectedSeat.id && log.checkOutTime === null
            ? { ...log, checkOutTime: checkOutTime }
            : log
        );
        localStorage.setItem('library_logs_demo', JSON.stringify(updatedLogs));
        return updatedLogs;
      });

      if (isFirebaseConfigured) {
        throw new Error('Seat vacated locally in browser. (Firebase Firestore write was rejected due to permissions).');
      }
    }
  };

  /**
   * Toggles the away status of an occupied seat
   */
  const handleMarkAwayStatus = async (seatId: string, isAway: boolean) => {
    // Find the seat
    let targetSeat: Seat | null = null;
    for (const r of rooms) {
      for (const t of r.tables) {
        const found = t.seats.find((s) => s.id === seatId);
        if (found) {
          targetSeat = found;
          break;
        }
      }
      if (targetSeat) break;
    }
    
    if (!targetSeat || !targetSeat.isOccupied) return;

    const isRealFirebaseUser = isFirebaseConfigured && auth.currentUser !== null;
    const awayAt = isAway ? new Date().toISOString() : null;

    let firestoreSuccess = false;

    if (isRealFirebaseUser) {
      try {
        const docId = `r${targetSeat.roomNumber}_t${targetSeat.tableId.replace(/-/g, '_')}_s${targetSeat.number}`;
        const seatDocRef = doc(db, 'seats', docId);

        await updateDoc(seatDocRef, {
          isAway,
          awayAt,
        });

        firestoreSuccess = true;
      } catch (err: any) {
        console.error("Firestore update away status failed:", err);
        throw err;
      }
    }

    if (!firestoreSuccess) {
      // Local Demo Mode State Update & LocalStorage Persistence
      setRooms((prevRooms) => {
        const updated = prevRooms.map((r) => {
          if (r.number !== targetSeat!.roomNumber) return r;
          return {
            ...r,
            tables: r.tables.map((t) => {
              if (t.id !== targetSeat!.tableId) return t;
              return {
                ...t,
                seats: t.seats.map((s) => {
                  if (s.id !== seatId) return s;
                  return {
                    ...s,
                    isAway,
                    awayAt: isAway ? awayAt! : undefined,
                  };
                }),
              };
            }),
          };
        });
        localStorage.setItem('library_rooms_demo', JSON.stringify(updated));
        return updated;
      });

      if (isFirebaseConfigured) {
        throw new Error('Seat status updated locally in browser. (Firebase Firestore write was rejected due to permissions).');
      }
    }
  };

  // Manual Reset / Re-seed function (only in Demo Mode)
  const handleResetData = () => {
    if (window.confirm('Reset all seat occupancies and logs? This only affects local memory.')) {
      localStorage.removeItem('library_rooms_demo');
      localStorage.removeItem('library_logs_demo');
      setRooms(generateMockRooms());
      setDemoLogs([]);
    }
  };

  // Restore local data on demo login
  useEffect(() => {
    const isRealFirebaseUser = isFirebaseConfigured && auth.currentUser !== null;
    if (user && !isRealFirebaseUser) {
      const savedRooms = localStorage.getItem('library_rooms_demo');
      if (savedRooms) {
        try {
          setRooms(JSON.parse(savedRooms));
        } catch (e) {
          console.error(e);
        }
      }
      const savedLogs = localStorage.getItem('library_logs_demo');
      if (savedLogs) {
        try {
          setDemoLogs(JSON.parse(savedLogs));
        } catch (e) {
          console.error(e);
        }
      }
    }
  }, [user]);

  // Render loading screen while resolving auth
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent dark:border-indigo-400" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Loading LibraryFlow...</p>
        </div>
      </div>
    );
  }

  // If user is not authenticated, render Login Page
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      
      {/* Header component */}
      <Header 
        darkMode={darkMode} 
        toggleDarkMode={toggleDarkMode} 
        user={user}
        isAdmin={isAdminUser}
        onLogout={handleLogout}
      />

      {/* Main dashboard body */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col gap-6">
        
        {/* Info Banner & Navigation/Simulator Panel */}
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 lg:flex-row lg:items-center lg:justify-between transition-colors">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
              IIT BHU Central Library Reading Room
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isAdminUser 
                ? 'Welcome, Librarian Admin! Allot reading desks, vacate occupied seats, and search student logs.' 
                : 'Welcome, Student! View reading room occupancy in real-time and check for vacant seats before visiting.'}
            </p>
          </div>

          {/* Admin Navigation or Demo Simulator */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* If Admin, show Tab Toggle (Dashboard vs Records Log) */}
            {isAdminUser ? (
              <div className="flex items-center gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  onClick={() => setAdminTab('map')}
                  className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                    adminTab === 'map'
                      ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-950 dark:text-indigo-400'
                      : 'text-slate-550 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Seat Map
                </button>
                <button
                  onClick={() => setAdminTab('logs')}
                  className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                    adminTab === 'logs'
                      ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-950 dark:text-indigo-400'
                      : 'text-slate-550 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  Student Records
                </button>
              </div>
            ) : (
              // If Student and in Local Demo Mode, show simulator controls. Otherwise hide.
              !isFirebaseConfigured && (
                <div className="flex items-center gap-2 rounded-2xl border border-slate-150 bg-slate-50/50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <Activity className={`h-4 w-4 text-indigo-500 ${isSimulating ? 'animate-pulse' : ''}`} />
                    Demo Simulator:
                  </span>
                  <button
                    onClick={() => setIsSimulating(!isSimulating)}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                      isSimulating
                        ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {isSimulating ? (
                      <>
                        <Pause className="h-3 w-3 fill-emerald-600 dark:fill-emerald-400" />
                        Active
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-slate-600 dark:fill-slate-400" />
                        Paused
                      </>
                    )}
                  </button>
                </div>
              )
            )}

            {/* Manual reset button (Only visible in local Demo Mode) */}
            {!isFirebaseConfigured && (
              <button
                onClick={handleResetData}
                className="flex h-10 items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-350 dark:hover:bg-slate-800"
                title="Reset local state"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset Demo
              </button>
            )}
          </div>
        </div>

        {/* Conditional Rendering based on Admin Tab selection */}
        {isAdminUser && adminTab === 'logs' ? (
          <AdminLogs demoLogs={demoLogs} />
        ) : (
          <>
            {/* Stats Overview */}
            <StatsOverview stats={currentRoomStats} />

            {/* Room Tab selector */}
            <RoomSelector
              rooms={rooms}
              currentRoomNumber={currentRoomNumber}
              onRoomSelect={(num) => {
                setCurrentRoomNumber(num);
                setSelectedSeatId(null); // Clear selected seat when changing room
              }}
            />

            {/* Seat Map Visualizer */}
            <SeatMap
              room={currentRoom}
              selectedSeatId={selectedSeatId}
              onSeatSelect={(seat) => setSelectedSeatId(seat.id)}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
            />
          </>
        )}
      </main>

      {/* Seat Details Modal */}
      {selectedSeat && (
        <SeatDetailModal
          seat={selectedSeat}
          tableName={selectedSeatTable}
          roomName={selectedSeatRoomName}
          isAdmin={isAdminUser}
          onClose={() => setSelectedSeatId(null)}
          onAllot={handleAllotSeat}
          onVacate={handleVacateSeat}
          onMarkAway={handleMarkAwayStatus}
        />
      )}
    </div>
  );
}

export default App;
