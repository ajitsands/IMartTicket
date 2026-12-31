import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Plane,
  RefreshCw,
  Search,
  Sparkles,
  TrendingDown,
  Filter,
  Share2,
  Check,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import { publicApi } from '../services/api';
import {
  addDaysISO,
  copyToClipboard,
  formatDisplayDate,
  formatFareForWhatsApp,
  formatPrice,
  formatShortDate,
  formatTimeAgo,
  formatWeekday,
  getTodayISO,
} from '../utils/format';
import ThemeToggle from '../components/ThemeToggle';
import AirlineBadge from '../components/AirlineBadge';
import SearchableSelect from '../components/SearchableSelect';
import FooterCredit from '../components/FooterCredit';

export default function PublicFaresPage() {
  const [today, setToday] = useState(getTodayISO());
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [allDates, setAllDates] = useState(false);
  const [sectorId, setSectorId] = useState('');
  const [airlineId, setAirlineId] = useState('');
  const [search, setSearch] = useState('');
  const [meta, setMeta] = useState({
    sectors: [],
    airlines: [],
    available_dates: [],
    whatsapp_booking_number: '919895491290',
  });
  const [faresData, setFaresData] = useState({ fares: [], count: 0, lowest_price: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadMeta = useCallback(async () => {
    try {
      const res = await publicApi.getMeta();
      setMeta(res.data);
      if (res.data.today) {
        setToday(res.data.today);
      }
    } catch {
      // ignore meta error; main fetch shows error
    }
  }, []);

  const loadFares = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const res = await publicApi.getFares({
          date: allDates ? '' : selectedDate,
          all_dates: allDates ? '1' : '',
          sector_id: sectorId,
          airline_id: airlineId,
          search: search.trim(),
        });
        setFaresData(res.data);
      } catch (err) {
        setError(err.message || 'Unable to load flight prices.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedDate, allDates, sectorId, airlineId, search]
  );

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFares();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadFares, search]);

  const selectedSector = useMemo(
    () => meta.sectors.find((s) => String(s.id) === String(sectorId)),
    [meta.sectors, sectorId]
  );

  const sectorOptions = useMemo(
    () =>
      meta.sectors.map((s) => ({
        value: String(s.id),
        label: `${s.origin} → ${s.destination}`,
        sublabel:
          s.origin_code && s.destination_code
            ? `${s.origin_code} - ${s.destination_code}`
            : '',
        keywords: `${s.origin} ${s.destination} ${s.origin_code || ''} ${s.destination_code || ''}`,
      })),
    [meta.sectors]
  );

  const handleCopyLink = async () => {
    try {
      await copyToClipboard(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const getBookNowWhatsAppUrl = (fare) => {
    const number = (meta.whatsapp_booking_number || '919895491290').replace(/\D+/g, '') || '919895491290';
    const message = [
      'Hello iMart, I would like to book this flight:',
      '',
      formatFareForWhatsApp(fare),
      '',
      'Please confirm seat availability and booking process.',
    ].join('\n');
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  };

  const resetFilters = () => {
    setSelectedDate(today);
    setAllDates(false);
    setSectorId('');
    setAirlineId('');
    setSearch('');
  };

  const hasActiveFilters = sectorId || airlineId || search.trim() || allDates || selectedDate !== today;

  // Quick date pills: always include today + upcoming dates with fares
  const datePills = useMemo(() => {
    const map = new Map();
    map.set(today, { travel_date: today, fare_count: 0, min_price: null });
    (meta.available_dates || []).forEach((d) => {
      map.set(d.travel_date, d);
    });
    return Array.from(map.values())
      .sort((a, b) => a.travel_date.localeCompare(b.travel_date))
      .slice(0, 8);
  }, [meta.available_dates, today]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="iMart Logo"
              className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-md ring-1 ring-amber-400/40"
            />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                <span className="text-rose-600">i</span>Mart Flight Prices
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Live Lowest Available Fares
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              title="Share this fare link"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share Link</span>
                </>
              )}
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
        {/* Hero / Summary Banner (iMart Yellow/Orange/Red Brand Theme) */}
        <section className="rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 p-5 sm:p-6 text-white shadow-lg shadow-orange-500/20 mb-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-[11px] font-semibold backdrop-blur-xs mb-2">
                <Sparkles className="h-3.5 w-3.5 text-yellow-200" />
                <span>
                  {allDates
                    ? 'Showing all upcoming dates'
                    : selectedDate === today
                    ? `Today • ${formatDisplayDate(selectedDate)}`
                    : formatDisplayDate(selectedDate)}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight drop-shadow-xs">
                {selectedSector
                  ? `${selectedSector.origin} to ${selectedSector.destination}`
                  : 'Best Airline Fares Across Sectors'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-amber-50">
                Prices are sorted automatically from lowest to highest. Only currently available tickets are listed.
              </p>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-center">
              {faresData.lowest_price !== null && (
                <div className="rounded-xl bg-black/20 backdrop-blur-xs border border-white/25 px-4 py-2.5 text-left sm:text-right">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-yellow-100 flex items-center gap-1 sm:justify-end">
                    <TrendingDown className="h-3.5 w-3.5 text-yellow-200" />
                    Lowest Fare
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight">
                    {formatPrice(faresData.lowest_price, faresData.fares[0]?.currency || 'INR')}
                  </div>
                </div>
              )}
              <div className="rounded-xl bg-black/15 border border-white/20 px-4 py-2.5 text-center">
                <div className="text-[11px] font-medium uppercase tracking-wider text-yellow-100">
                  Options
                </div>
                <div className="text-2xl font-extrabold">{faresData.count}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Filter Panel */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs mb-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Filter className="h-3.5 w-3.5" />
              Filter Fares
            </div>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-orange-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  loadMeta();
                  loadFares(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            {/* Date Picker with Prev/Next (No back-dated search allowed) */}
            <div className="lg:col-span-4">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Travel Date
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!allDates && selectedDate <= today}
                  onClick={() => {
                    setAllDates(false);
                    setSelectedDate((d) => {
                      const prev = addDaysISO(d, -1);
                      return prev < today ? today : prev;
                    });
                  }}
                  className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title={!allDates && selectedDate <= today ? 'Past dates are not allowed' : 'Previous Day'}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="relative flex-1">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="date"
                    min={today}
                    value={selectedDate}
                    onChange={(e) => {
                      setAllDates(false);
                      const next = e.target.value || today;
                      setSelectedDate(next < today ? today : next);
                    }}
                    className={`w-full h-10 rounded-xl border pl-9 pr-3 text-sm font-medium outline-none transition-colors ${
                      allDates
                        ? 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-slate-400'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAllDates(false);
                    setSelectedDate((d) => addDaysISO(d, 1));
                  }}
                  className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  title="Next Day"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Sector Selector (Searchable Select2-style) */}
            <div className="lg:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Sector (Route)
              </label>
              <SearchableSelect
                options={sectorOptions}
                value={sectorId}
                onChange={setSectorId}
                placeholder="All Sectors"
                searchPlaceholder="Search city or airport code..."
                icon={MapPin}
                emptyText="No matching sectors found"
              />
            </div>

            {/* Airline Selector */}
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Airline
              </label>
              <select
                value={airlineId}
                onChange={(e) => setAirlineId(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              >
                <option value="">All Airlines</option>
                {meta.airlines.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.airline_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Search */}
            <div className="lg:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Search
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="City, airline, flight no..."
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>
          </div>

          {/* Horizontal Quick Date Strip */}
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setAllDates(true)}
                className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  allDates
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-orange-700 dark:text-amber-300 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div>All Dates</div>
                <div className="text-[10px] font-medium opacity-75">Upcoming</div>
              </button>

              {datePills.map((d) => {
                const isSelected = !allDates && selectedDate === d.travel_date;
                const isToday = d.travel_date === today;
                return (
                  <button
                    key={d.travel_date}
                    type="button"
                    onClick={() => {
                      setAllDates(false);
                      setSelectedDate(d.travel_date);
                    }}
                    className={`shrink-0 rounded-xl border px-3 py-1.5 text-left transition-all cursor-pointer min-w-[88px] ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-orange-700 dark:text-amber-300 shadow-xs ring-1 ring-amber-500/30'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">
                        {isToday ? 'Today' : formatShortDate(d.travel_date)}
                      </span>
                      <span className="text-[10px] font-medium opacity-60">
                        {formatWeekday(d.travel_date)}
                      </span>
                    </div>
                    <div className="text-[10px] font-semibold mt-0.5 text-emerald-600 dark:text-emerald-400">
                      {d.min_price !== null
                        ? `from ${formatPrice(d.min_price)}`
                        : 'No fares'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Results */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse p-5"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-6 text-center">
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => loadFares()}
              className="mt-3 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : faresData.fares.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
              <Plane className="h-7 w-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              No available fares found
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              There are no active flight prices matching your selected date and sector right now. Try selecting another date or viewing all upcoming dates.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setAllDates(true)}
                className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-400 cursor-pointer"
              >
                Show All Upcoming Dates
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {faresData.fares.map((fare, index) => {
              const isOverallLowest = index === 0;
              return (
                <article
                  key={fare.id}
                  className={`relative rounded-2xl border bg-white dark:bg-slate-900 p-4 sm:p-5 transition-all hover:shadow-md ${
                    isOverallLowest
                      ? 'border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-400/30 shadow-sm'
                      : fare.is_lowest_for_sector
                      ? 'border-amber-300 dark:border-amber-700'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {/* Top badge strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {isOverallLowest ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          <TrendingDown className="h-3 w-3" />
                          Best / Lowest Price
                        </span>
                      ) : fare.is_lowest_for_sector ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-[11px] font-bold text-orange-700 dark:text-amber-300">
                          Lowest for Sector
                        </span>
                      ) : null}

                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <Calendar className="h-3 w-3" />
                        {formatDisplayDate(fare.travel_date)}
                      </span>

                      {fare.seats_info && (
                        <span className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          {fare.seats_info}
                        </span>
                      )}
                    </div>

                    {fare.updated_at && (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        Updated {formatTimeAgo(fare.updated_at)}
                      </span>
                    )}
                  </div>

                  {/* Main card content */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {/* Airline + Sector */}
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <AirlineBadge
                        name={fare.airline_name}
                        code={fare.airline_code}
                        color={fare.color_hex}
                        logo={fare.airline_logo}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            {fare.airline_name}
                          </h3>
                          {fare.flight_number && (
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                              {fare.flight_number}
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                          <span>
                            {fare.origin}
                            {fare.origin_code ? (
                              <span className="ml-1 text-xs font-medium text-slate-400">
                                ({fare.origin_code})
                              </span>
                            ) : null}
                          </span>
                          <ArrowRight className="h-4 w-4 text-orange-500 shrink-0" />
                          <span>
                            {fare.destination}
                            {fare.destination_code ? (
                              <span className="ml-1 text-xs font-medium text-slate-400">
                                ({fare.destination_code})
                              </span>
                            ) : null}
                          </span>
                        </div>

                        {fare.departure_time && (
                          <div className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                            <Clock className="h-3.5 w-3.5" />
                            <span>Departure: {fare.departure_time}</span>
                          </div>
                        )}

                        {fare.description && (
                          <div className="mt-1.5 inline-flex items-start gap-1.5 rounded-lg bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-amber-200 max-w-full">
                            <Info className="h-3.5 w-3.5 text-orange-500 shrink-0 mt-0.5" />
                            <span className="break-words">{fare.description}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Price & Book Now */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 pt-3 sm:pt-0 shrink-0">
                      <div className="sm:text-right">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                          Ticket Price
                        </span>
                        <div
                          className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
                            isOverallLowest
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {formatPrice(fare.display_price, fare.currency)}
                        </div>
                      </div>
                      <a
                        href={getBookNowWhatsAppUrl(fare)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition-all"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>Book Now</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <FooterCredit showBrandLine />
    </div>
  );
}
