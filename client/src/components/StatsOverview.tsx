import React from 'react';
import { Armchair, CheckCircle2, XCircle, Percent } from 'lucide-react';
import type { RoomStats } from '../types';

interface StatsOverviewProps {
  stats: RoomStats;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({ stats }) => {
  const { totalSeats, occupiedSeats, availableSeats, occupancyRate } = stats;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Total Seats Card */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Seats</p>
            <h3 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              {totalSeats}
            </h3>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50/50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400">
            <Armchair className="h-6 w-6" />
          </div>
        </div>
        <div className="mt-4 text-xs text-slate-400 dark:text-slate-500">
          Capacity configured for this hall
        </div>
      </div>

      {/* Available Seats Card */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Available Seats</p>
            <h3 className="mt-1 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 sm:text-3xl">
              {availableSeats}
            </h3>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50/50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            {totalSeats > 0 ? Math.round((availableSeats / totalSeats) * 100) : 0}%
          </span>
          <span>free seats available</span>
        </div>
      </div>

      {/* Occupied Seats Card */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Occupied Seats</p>
            <h3 className="mt-1 text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400 sm:text-3xl">
              {occupiedSeats}
            </h3>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50/50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400">
            <XCircle className="h-6 w-6" />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-rose-600 dark:text-rose-400">
            {totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0}%
          </span>
          <span>currently checked-in</span>
        </div>
      </div>

      {/* Occupancy Rate Card */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Occupancy Rate</p>
            <h3 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              {Math.round(occupancyRate)}%
            </h3>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50/50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400">
            <Percent className="h-6 w-6" />
          </div>
        </div>

        {/* Custom Progress Bar */}
        <div className="mt-4">
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600 transition-all duration-500 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, occupancyRate))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
