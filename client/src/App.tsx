import { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { RoomSelector } from './components/RoomSelector';
import { SeatMap } from './components/SeatMap';
import { SeatDetailModal } from './components/SeatDetailModal';
import { generateMockRooms, calculateRoomStats } from './utils/mockData';
import type { Room } from './types';
import { Activity, Play, Pause, RefreshCw } from 'lucide-react';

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

  // Seat State management
  const [rooms, setRooms] = useState<Room[]>(() => generateMockRooms());
  const [currentRoomNumber, setCurrentRoomNumber] = useState<number>(1);
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  
  // Filtering & Search
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'available' | 'occupied'>('all');

  // Real-time Simulation Toggle
  const [isSimulating, setIsSimulating] = useState<boolean>(true);

  // Simulator Effect: Periodically toggles a random seat occupancy to mimic live system usage
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(() => {
      setRooms((prevRooms) => {
        // Pick a random room index
        const randomRoomIdx = Math.floor(Math.random() * prevRooms.length);
        const room = prevRooms[randomRoomIdx];
        
        // Pick a random table index
        const randomTableIdx = Math.floor(Math.random() * room.tables.length);
        const table = room.tables[randomTableIdx];
        
        // Pick a random seat index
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
                  return {
                    ...s,
                    isOccupied: nextOccupied,
                    occupiedAt: nextOccupied ? new Date().toISOString() : undefined,
                  };
                }),
              };
            }),
          };
        });
      });
    }, 8000); // update every 8 seconds for visible live feel

    return () => clearInterval(interval);
  }, [isSimulating]);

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

  // Manual Reset / Refresh function
  const handleResetData = () => {
    setRooms(generateMockRooms());
  };

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      
      {/* Header component */}
      <Header darkMode={darkMode} toggleDarkMode={toggleDarkMode} />

      {/* Main dashboard body */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col gap-8">
        
        {/* Info Banner & Simulator Panel */}
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 lg:flex-row lg:items-center lg:justify-between transition-colors">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
              IIT BHU Central Library Reading Room
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Welcome, Student! View reading room occupancy in real-time, search for specific desks, and check seat availability before visiting the library.
            </p>
          </div>

          {/* Simulator and Reset controls */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Live activity indicator/toggle */}
            <div className="flex items-center gap-2 rounded-2xl border border-slate-150 bg-slate-50/50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <Activity className={`h-4 w-4 text-indigo-500 ${isSimulating ? 'animate-pulse' : ''}`} />
                Live Simulator:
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

            {/* Manual reset database button */}
            <button
              onClick={handleResetData}
              className="flex h-10 items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-350 dark:hover:bg-slate-800"
              title="Reset seat states"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset Seeding
            </button>
          </div>
        </div>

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
      </main>

      {/* Seat Details Modal */}
      {selectedSeat && (
        <SeatDetailModal
          seat={selectedSeat}
          tableName={selectedSeatTable}
          roomName={selectedSeatRoomName}
          onClose={() => setSelectedSeatId(null)}
        />
      )}
    </div>
  );
}

export default App;
