import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { formatPrice, getTodayISO } from '../utils/format';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Desktop-only monthly calendar view for flight fares.
 * Used in both Public Portal (clickable Book Now WhatsApp links)
 * and Admin Flight Prices (shows vendor color dot & click to edit).
 */
export default function CalendarFareView({
  fares = [],
  mode = 'public', // 'public' | 'admin'
  getBookUrl,
  onEditFare,
}) {
  const todayISO = getTodayISO();

  // Initialize calendar month from earliest fare date (or current month)
  const initialYM = useMemo(() => {
    const first = fares.find((f) => f.travel_date)?.travel_date || todayISO;
    const [y, m] = first.split('-').map(Number);
    return { year: y, month: m }; // 1-12
  }, [fares.length === 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const [year, setYear] = useState(initialYM.year);
  const [month, setMonth] = useState(initialYM.month);

  const monthLabel = useMemo(() => {
    return new Date(year, month - 1, 1).toLocaleDateString('en-GB', {
      month: 'long',
      year: 'numeric',
    });
  }, [year, month]);

  const prevMonth = () => {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  // Group fares by travel_date ISO
  const faresByDate = useMemo(() => {
    const map = new Map();
    for (const f of fares) {
      if (!map.has(f.travel_date)) map.set(f.travel_date, []);
      map.get(f.travel_date).push(f);
    }
    map.forEach((list) => {
      list.sort((a, b) => Number(a.display_price) - Number(b.display_price));
    });
    return map;
  }, [fares]);

  // Build Monday-first calendar grid cells
  const cells = useMemo(() => {
    const firstDay = new Date(year, month - 1, 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const list = [];
    for (let i = 0; i < startOffset; i++) {
      list.push({ blank: true, key: `blank-pre-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      list.push({
        blank: false,
        day: d,
        iso,
        key: iso,
        items: faresByDate.get(iso) || [],
        isToday: iso === todayISO,
      });
    }
    while (list.length % 7 !== 0) {
      list.push({ blank: true, key: `blank-post-${list.length}` });
    }
    return list;
  }, [year, month, faresByDate, todayISO]);

  return (
    <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
      {/* Calendar Header */}
      <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-amber-50/70 dark:bg-amber-950/30">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prevMonth}
            className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            title="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white min-w-[140px] text-center">
            {monthLabel}
          </h3>
          <button
            type="button"
            onClick={nextMonth}
            className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            title="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {mode === 'public'
            ? 'Click any fare to Book Now on WhatsApp'
            : 'Click any fare to edit • Colored dot indicates vendor'}
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="py-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Grid Days */}
      <div className="grid grid-cols-7">
        {cells.map((cell) => {
          if (cell.blank) {
            return (
              <div
                key={cell.key}
                className="min-h-[120px] border-b border-r border-slate-100 dark:border-slate-800/70 bg-slate-50/40 dark:bg-slate-950/30"
              />
            );
          }

          return (
            <div
              key={cell.key}
              className={`min-h-[120px] border-b border-r border-slate-100 dark:border-slate-800/70 p-2 flex flex-col gap-1.5 ${
                cell.isToday
                  ? 'bg-amber-50/50 dark:bg-amber-950/20'
                  : 'bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold ${
                    cell.isToday
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {cell.day}
                </span>
                {cell.items.length > 0 && (
                  <span className="text-[10px] font-semibold text-slate-400">
                    {cell.items.length} fare{cell.items.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>

              <div className="space-y-1 max-h-[240px] overflow-y-auto pr-0.5">
                {cell.items.map((f) => {
                  const sectorShort = `${f.origin_code || f.origin.slice(0, 3)}-${f.destination_code || f.destination.slice(0, 3)}`;
                  const isCompleted = f.booking_status === 'completed';

                  if (mode === 'admin') {
                    const vendorColor = f.vendor_color || '#6366f1';
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onEditFare && onEditFare(f)}
                        style={{ borderLeft: `3px solid ${vendorColor}` }}
                        className={`w-full text-left rounded-lg border px-2 py-1 text-[10px] transition-colors cursor-pointer ${
                          isCompleted
                            ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 opacity-60 line-through'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-amber-50 dark:hover:bg-slate-800'
                        }`}
                        title={`${f.origin} → ${f.destination} | ${f.vendor_name} (${f.vendor_code}) | Base ${formatPrice(f.base_price, f.currency)} + ${formatPrice(f.margin_amount, f.currency)}`}
                      >
                        <div className="flex items-center justify-between gap-1 font-bold text-slate-900 dark:text-white">
                          <span className="truncate">{sectorShort}</span>
                          <span className="text-emerald-600 dark:text-emerald-400 shrink-0">
                            {formatPrice(f.display_price, f.currency)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 text-[9px] text-slate-500 dark:text-slate-400">
                          <span className="truncate font-mono">{f.flight_number || f.airline_code || f.airline_name}</span>
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: vendorColor }}
                          />
                        </div>
                      </button>
                    );
                  }

                  return (
                    <a
                      key={f.id}
                      href={getBookUrl ? getBookUrl(f) : '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-emerald-400 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 px-2 py-1 text-[10px] transition-colors"
                      title={`${f.origin} → ${f.destination} • ${f.airline_name} ${f.flight_number || ''} — Click to Book on WhatsApp`}
                    >
                      <div className="flex items-center justify-between gap-1 font-bold text-slate-900 dark:text-white">
                        <span className="truncate">{sectorShort}</span>
                        <span className="text-emerald-600 dark:text-emerald-400 shrink-0">
                          {formatPrice(f.display_price, f.currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[9px] text-slate-500 dark:text-slate-400">
                        <span className="truncate font-mono">
                          {f.flight_number || f.airline_code || f.airline_name}
                        </span>
                        <MessageCircle className="h-2.5 w-2.5 text-emerald-600 shrink-0" />
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
