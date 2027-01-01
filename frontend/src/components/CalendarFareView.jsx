import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  MessageCircle,
  Pencil,
  Phone,
} from 'lucide-react';
import { formatDisplayDate, formatFareForWhatsApp, formatPrice, getTodayISO } from '../utils/format';
import Modal from './Modal';
import AirlineBadge from './AirlineBadge';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Desktop-only monthly calendar view for flight fares.
 * Clicking a fare or day cell opens a detailed popup dialog showing all
 * available options for that date with Book Now (WhatsApp) and Close buttons.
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
  const [selectedDay, setSelectedDay] = useState(null); // { iso, items }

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

  const buildBookUrl = (fare) => {
    if (typeof getBookUrl === 'function') return getBookUrl(fare);
    const message = [
      'Hello iMart, I would like to book this flight:',
      '',
      formatFareForWhatsApp(fare),
      '',
      'Please confirm seat availability and booking process.',
    ].join('\n');
    return `https://wa.me/918590260420?text=${encodeURIComponent(message)}`;
  };

  const openDayPopup = (iso, items, highlightId = null) => {
    if (!items || items.length === 0) return;
    setSelectedDay({ iso, items, highlightId });
  };

  return (
    <>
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
              ? 'Click any date or fare to view details & Book Now'
              : 'Click any date or fare to view all options • Colored dot indicates vendor'}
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
                onClick={() => cell.items.length > 0 && openDayPopup(cell.iso, cell.items)}
                className={`min-h-[120px] border-b border-r border-slate-100 dark:border-slate-800/70 p-2 flex flex-col gap-1.5 transition-colors ${
                  cell.items.length > 0 ? 'cursor-pointer hover:bg-amber-50/40 dark:hover:bg-slate-800/40' : ''
                } ${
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
                    <span className="text-[10px] font-semibold text-orange-600 dark:text-amber-400">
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
                          onClick={(e) => {
                            e.stopPropagation();
                            openDayPopup(cell.iso, cell.items, f.id);
                          }}
                          style={{ borderLeft: `3px solid ${vendorColor}` }}
                          className={`w-full text-left rounded-lg border px-2 py-1 text-[10px] transition-colors cursor-pointer ${
                            isCompleted
                              ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 opacity-60 line-through'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-amber-50 dark:hover:bg-slate-800'
                          }`}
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
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: vendorColor }}
                            />
                          </div>
                        </button>
                      );
                    }

                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDayPopup(cell.iso, cell.items, f.id);
                        }}
                        className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-emerald-400 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 px-2 py-1 text-[10px] transition-colors cursor-pointer"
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
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Day Options Popup Dialog */}
      <Modal
        open={!!selectedDay}
        onClose={() => setSelectedDay(null)}
        title={
          selectedDay
            ? `Available Flights — ${formatDisplayDate(selectedDay.iso)}`
            : 'Available Flights'
        }
        subtitle={
          selectedDay
            ? `${selectedDay.items.length} option${selectedDay.items.length === 1 ? '' : 's'} sorted from lowest price`
            : ''
        }
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3">
          {(selectedDay?.items || []).map((f) => {
            const isHighlighted = selectedDay?.highlightId === f.id;
            const isCompleted = f.booking_status === 'completed';
            const vendorColor = f.vendor_color || '#6366f1';
            const desc = f.description || f.notes || '';

            return (
              <div
                key={f.id}
                style={mode === 'admin' ? { borderLeft: `4px solid ${vendorColor}` } : undefined}
                className={`rounded-2xl border p-4 transition-all ${
                  isHighlighted
                    ? 'border-amber-400 dark:border-amber-600 bg-amber-50/40 dark:bg-amber-950/20 ring-1 ring-amber-400/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                } ${isCompleted ? 'opacity-70' : ''}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Left: Airline + Route + Details */}
                  <div className="flex items-start gap-3 min-w-0">
                    <AirlineBadge
                      name={f.airline_name}
                      code={f.airline_code}
                      color={f.color_hex}
                      logo={f.airline_logo}
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {f.origin}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-orange-500 shrink-0" />
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {f.destination}
                        </span>
                        {isCompleted && (
                          <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            Completed
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-semibold">{f.airline_name}</span>
                        {f.flight_number && (
                          <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                            {f.flight_number}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <Calendar className="h-3 w-3" />
                          {formatDisplayDate(f.travel_date)}
                        </span>
                        {f.departure_time && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <Clock className="h-3 w-3" />
                            {f.departure_time}
                          </span>
                        )}
                        {f.seats_info && (
                          <span className="rounded-full bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:text-amber-300">
                            {f.seats_info}
                          </span>
                        )}
                      </div>

                      {desc && (
                        <div className="inline-flex items-start gap-1 text-[11px] text-slate-600 dark:text-amber-200 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/50 rounded-lg px-2 py-0.5">
                          <Info className="h-3 w-3 text-orange-500 shrink-0 mt-0.5" />
                          <span>{desc}</span>
                        </div>
                      )}

                      {mode === 'admin' && (
                        <div
                          className="mt-1 inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px]"
                          style={{
                            borderColor: `${vendorColor}55`,
                            backgroundColor: `${vendorColor}14`,
                          }}
                        >
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: vendorColor }}
                          />
                          <span className="font-bold text-slate-900 dark:text-white">
                            {f.vendor_name}
                          </span>
                          <span
                            className="rounded px-1 py-0.2 text-[10px] font-bold text-white"
                            style={{ backgroundColor: vendorColor }}
                          >
                            {f.vendor_code}
                          </span>
                          {f.vendor_mobile && (
                            <span className="inline-flex items-center gap-0.5 text-slate-600 dark:text-slate-300">
                              <Phone className="h-2.5 w-2.5" />
                              {f.vendor_mobile}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Price + Book / Edit */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 pt-2.5 sm:pt-0">
                    <div className="sm:text-right">
                      {mode === 'admin' && (
                        <div className="text-[10px] text-slate-400">
                          Base {formatPrice(f.base_price, f.currency)} + {formatPrice(f.margin_amount, f.currency)}
                        </div>
                      )}
                      <div
                        className={`text-xl font-extrabold ${
                          isCompleted
                            ? 'line-through text-slate-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatPrice(f.display_price, f.currency)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {mode === 'admin' && onEditFare && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDay(null);
                            onEditFare(f);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                      )}
                      <a
                        href={buildBookUrl(f)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Book Now</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-5 py-2 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
