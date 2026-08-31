import React from 'react';
import { LayoutGrid, GraduationCap, FlameKindling } from 'lucide-react';
import type { Room } from '../types';
import { calculateRoomStats } from '../utils/mockData';

interface RoomSelectorProps {
  rooms: Room[];
  currentRoomNumber: number;
  onRoomSelect: (roomNumber: number) => void;
}

export const RoomSelector: React.FC<RoomSelectorProps> = ({
  rooms,
  currentRoomNumber,
  onRoomSelect,
}) => {
  
  const getIcon = (roomNumber: number) => {
    switch (roomNumber) {
      case 1:
        return <LayoutGrid className="h-5 w-5" />;
      case 2:
        return <GraduationCap className="h-5 w-5" />;
      case 3:
        return <FlameKindling className="h-5 w-5" />;
      default:
        return <LayoutGrid className="h-5 w-5" />;
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Select Reading Room
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Click a room tab to view its layout
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {rooms.map((room) => {
          const stats = calculateRoomStats(room);
          const isActive = room.number === currentRoomNumber;
          const isHighOccupancy = stats.occupancyRate >= 80;
          const isMediumOccupancy = stats.occupancyRate >= 50 && stats.occupancyRate < 80;

          // Compute availability badge colors based on occupancy level
          const badgeClass = isHighOccupancy
            ? 'bg-rose-500/10 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'
            : isMediumOccupancy
            ? 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
            : 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400';

          return (
            <button
              key={room.number}
              onClick={() => onRoomSelect(room.number)}
              className={`relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-300 ${
                isActive
                  ? 'border-indigo-600 bg-indigo-50/20 shadow-sm shadow-indigo-600/5 ring-1 ring-indigo-600 dark:border-indigo-500 dark:bg-indigo-950/20 dark:ring-indigo-500'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-900/60'
              }`}
            >
              {/* Header Info */}
              <div className="flex w-full items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors duration-300 ${
                      isActive
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {getIcon(room.number)}
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                      ROOM {room.number}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {room.name.split(' (')[0]} {/* Clean name for tab */}
                    </h3>
                  </div>
                </div>

                {/* Free Seats Badge */}
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
                  {stats.availableSeats} Free
                </span>
              </div>

              {/* Subtext description */}
              <p className="mt-3.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {room.description}
              </p>

              {/* Active Indicator Bar */}
              {isActive && (
                <div className="absolute -bottom-[1px] left-6 right-6 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-500" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
