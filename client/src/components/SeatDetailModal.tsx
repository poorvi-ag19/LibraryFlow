import React, { useState } from 'react';
import { X, Armchair, Info } from 'lucide-react';
import type { Seat } from '../types';

interface SeatDetailModalProps {
  seat: Seat | null;
  tableName: string;
  roomName: string;
  onClose: () => void;
}

export const SeatDetailModal: React.FC<SeatDetailModalProps> = ({
  seat,
  tableName,
  roomName,
  onClose,
}) => {
  const [showMockAlert, setShowMockAlert] = useState(false);

  if (!seat) return null;

  const handleAction = () => {
    setShowMockAlert(true);
    setTimeout(() => {
      setShowMockAlert(false);
    }, 4000);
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
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex flex-col gap-5">
          
          {/* Main Info Blocks */}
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
            <span className="text-sm font-medium text-slate-600 dark:text-slate-350">
              Current Status
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
              seat.isOccupied
                ? 'bg-rose-500/10 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'
                : 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${seat.isOccupied ? 'bg-rose-500' : 'bg-emerald-500'}`} />
              {seat.isOccupied ? 'Occupied' : 'Available'}
            </span>
          </div>

          {/* Detailed statistics if occupied */}
          {seat.isOccupied && seat.occupiedAt && (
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

          {/* Alert Notification */}
          {showMockAlert && (
            <div className="flex items-start gap-2.5 rounded-xl bg-indigo-50/70 p-3 border border-indigo-100 text-xs text-indigo-700 dark:bg-indigo-950/20 dark:border-indigo-900/50 dark:text-indigo-400 animate-slide-up">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-500" />
              <div>
                <p className="font-bold">Student Check-in & Reservations</p>
                <p className="mt-0.5 opacity-90">
                  This feature belongs to the student authentication/admin allotment module and will be unlocked when the backend is integrated.
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-2 flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleAction}
              className={`flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-90 ${
                seat.isOccupied
                  ? 'bg-rose-600 shadow-rose-600/10 hover:shadow-rose-600/20 dark:bg-rose-500'
                  : 'bg-indigo-600 shadow-indigo-600/10 hover:shadow-indigo-600/20 dark:bg-indigo-500'
              }`}
            >
              {seat.isOccupied ? 'Release Seat' : 'Reserve Seat'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
