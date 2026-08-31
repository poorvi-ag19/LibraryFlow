import React from 'react';
import { Search, Info } from 'lucide-react';
import type { Room, Table, Seat } from '../types';

interface SeatMapProps {
  room: Room;
  selectedSeatId: string | null;
  onSeatSelect: (seat: Seat) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  filterStatus: 'all' | 'available' | 'occupied';
  setFilterStatus: (status: 'all' | 'available' | 'occupied') => void;
}

export const SeatMap: React.FC<SeatMapProps> = ({
  room,
  selectedSeatId,
  onSeatSelect,
  searchTerm,
  setSearchTerm,
  filterStatus,
  setFilterStatus,
}) => {
  // Determine if a seat is highlighted based on search query
  const isSeatHighlighted = (seat: Seat) => {
    if (!searchTerm) return true;
    return seat.number.toString().includes(searchTerm);
  };

  // Determine if a seat matches the active status filter
  const isSeatMatchingFilter = (seat: Seat) => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'available') return !seat.isOccupied;
    if (filterStatus === 'occupied') return seat.isOccupied;
    return true;
  };

  // Check if seat is active (not dimmed)
  const isSeatActive = (seat: Seat) => {
    return isSeatHighlighted(seat) && isSeatMatchingFilter(seat);
  };

  // Helper to render seats for a table
  const renderTableSeats = (table: Table, position: 'top' | 'bottom' | 'single') => {
    const seats = table.seats;
    
    // For single-seat cubicles
    if (position === 'single') {
      const seat = seats[0];
      if (!seat) return null;
      
      const isActive = isSeatActive(seat);
      const isSelected = selectedSeatId === seat.id;
      const isSearchMatch = searchTerm && seat.number.toString() === searchTerm;

      return (
        <div className="flex justify-center">
          <button
            onClick={() => onSeatSelect(seat)}
            className={`relative flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-bold transition-all duration-200 ${
              seat.isOccupied
                ? seat.isAway
                  ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-400'
                  : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-400'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 dark:border-emerald-950/50 dark:bg-emerald-950/20 dark:text-emerald-400 dark:hover:bg-emerald-900/30'
            } ${isSelected ? 'ring-2 ring-indigo-600 dark:ring-indigo-400 border-indigo-600 dark:border-indigo-400 scale-105 z-10' : ''} ${
              !isActive ? 'opacity-20 cursor-not-allowed pointer-events-none' : 'opacity-100 cursor-pointer'
            } ${isSearchMatch ? 'animate-pulse-ring ring-2 ring-violet-500 scale-110' : ''}`}
            title={
              seat.isOccupied
                ? seat.isAway
                  ? `Seat ${seat.number} (Student temporarily away - went away at ${new Date(seat.awayAt || '').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
                  : `Seat ${seat.number} (Occupied by ${seat.studentRollNo || 'Student'})`
                : `Seat ${seat.number} (Available)`
            }
          >
            {seat.isOccupied ? (
              <div className="flex flex-col items-center justify-center leading-none">
                <span className="text-[6px] opacity-60 font-medium">#{seat.number}</span>
                <span className="text-[8px] font-extrabold tracking-tight mt-0.5 truncate max-w-full px-0.5">
                  {seat.isAway ? 'AWAY' : (seat.studentRollNo || 'Occ')}
                </span>
              </div>
            ) : (
              seat.number
            )}
          </button>
        </div>
      );
    }

    // Split seats for top and bottom rows (e.g. 4 seats: 2 top, 2 bottom; 6 seats: 3 top, 3 bottom)
    const midPoint = Math.ceil(seats.length / 2);
    const seatSelection = position === 'top' ? seats.slice(0, midPoint) : seats.slice(midPoint);

    return (
      <div className="flex justify-around gap-2 px-1">
        {seatSelection.map((seat) => {
          const isActive = isSeatActive(seat);
          const isSelected = selectedSeatId === seat.id;
          const isSearchMatch = searchTerm && seat.number.toString() === searchTerm;

          return (
            <button
              key={seat.id}
              onClick={() => onSeatSelect(seat)}
              className={`relative flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg border text-[10px] sm:text-xs font-semibold sm:font-bold transition-all duration-200 ${
                seat.isOccupied
                  ? seat.isAway
                    ? 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-400'
                    : 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/30 dark:bg-rose-950/20 dark:text-rose-400'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:border-emerald-300 dark:border-emerald-950/30 dark:bg-emerald-950/20 dark:text-emerald-400 dark:hover:bg-emerald-900/30'
              } ${isSelected ? 'ring-2 ring-indigo-600 dark:ring-indigo-400 border-indigo-600 dark:border-indigo-400 scale-105 z-10' : ''} ${
                !isActive ? 'opacity-25' : 'opacity-100 cursor-pointer'
              } ${isSearchMatch ? 'animate-pulse-ring ring-2 ring-violet-500 scale-110' : ''}`}
              title={
                seat.isOccupied
                  ? seat.isAway
                    ? `Seat ${seat.number} (Student temporarily away - went away at ${new Date(seat.awayAt || '').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
                    : `Seat ${seat.number} (Occupied by ${seat.studentRollNo || 'Student'})`
                  : `Seat ${seat.number} (Available)`
              }
            >
              {seat.isOccupied ? (
                <div className="flex flex-col items-center justify-center leading-none">
                  <span className="text-[5px] sm:text-[6px] opacity-60 font-medium">#{seat.number}</span>
                  <span className="text-[7px] sm:text-[8px] font-extrabold tracking-tight mt-0.5 truncate max-w-full px-0.5">
                    {seat.isAway ? 'AWAY' : (seat.studentRollNo || 'Occ')}
                  </span>
                </div>
              ) : (
                seat.number
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 transition-colors">
      
      {/* Search and Filters Header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        
        {/* State Filters */}
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800 self-start">
          <button
            onClick={() => setFilterStatus('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              filterStatus === 'all'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            All Seats
          </button>
          <button
            onClick={() => setFilterStatus('available')}
            className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              filterStatus === 'available'
                ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-950 dark:text-emerald-400'
                : 'text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Available
          </button>
          <button
            onClick={() => setFilterStatus('occupied')}
            className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              filterStatus === 'occupied'
                ? 'bg-white text-rose-600 shadow-sm dark:bg-slate-950 dark:text-rose-400'
                : 'text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            Occupied
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:max-w-xs">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          </div>
          <input
            type="text"
            placeholder="Search seat number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value.replace(/\D/g, ''))} // only digits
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

      {/* Legend & Room Details */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800" />
            <span>Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-rose-50 border border-rose-200 dark:bg-rose-900/20 dark:border-rose-800" />
            <span>Occupied</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-amber-50 border border-amber-200 dark:bg-amber-900/20 dark:border-amber-800" />
            <span>Temporarily Away</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border-2 border-indigo-600 dark:border-indigo-400" />
            <span>Selected</span>
          </div>
          {searchTerm && (
            <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              <span>Matching search</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          <Info className="h-3.5 w-3.5 text-slate-400" />
          <span>Click on any seat to view details</span>
        </div>
      </div>

      {/* Seat Map Visualizer */}
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800/50 dark:bg-slate-950/40">
        
        {/* Dynamic Grid Layout based on selected room */}
        <div
          className={`grid gap-x-6 gap-y-8 min-w-[640px] py-4 justify-items-center ${
            room.number === 1
              ? 'grid-cols-6'
              : room.number === 2
              ? 'grid-cols-4'
              : 'grid-cols-4'
          }`}
        >
          {room.tables.map((table) => {
            const isCubicle = table.seats.length === 1;

            return (
              <div
                key={table.id}
                className={`flex flex-col items-center justify-between transition-opacity duration-300 ${
                  table.seats.some((s) => isSeatActive(s))
                    ? 'opacity-100'
                    : 'opacity-40'
                }`}
              >
                {/* 1. Top seats for non-cubicles */}
                {!isCubicle && (
                  <div className="w-full pb-2">
                    {renderTableSeats(table, 'top')}
                  </div>
                )}

                {/* 2. Central Table Structure */}
                <div
                  className={`flex flex-col items-center justify-center border transition-all ${
                    isCubicle
                      ? 'w-14 h-14 rounded-xl border-slate-200 bg-amber-500/5 text-amber-800 dark:border-slate-800 dark:bg-amber-900/5 dark:text-amber-300'
                      : table.seats.length === 6
                      ? 'w-28 h-10 rounded-lg border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-850'
                      : 'w-20 h-10 rounded-lg border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-850'
                  }`}
                >
                  <span className="text-[10px] font-bold tracking-tight text-slate-500 dark:text-slate-400">
                    {isCubicle ? 'Cubicle' : 'Desk'}
                  </span>
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    {table.name.split(' ')[1]}
                  </span>
                  
                  {/* For cubicle, the seat sits right inside or underneath */}
                  {isCubicle && (
                    <div className="mt-1">
                      {renderTableSeats(table, 'single')}
                    </div>
                  )}
                </div>

                {/* 3. Bottom seats for non-cubicles */}
                {!isCubicle && (
                  <div className="w-full pt-2">
                    {renderTableSeats(table, 'bottom')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
