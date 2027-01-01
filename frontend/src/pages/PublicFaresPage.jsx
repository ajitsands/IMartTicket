import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Mail,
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
  Phone,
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
  groupFaresByRegionSectorFlight,
} from '../utils/format';
import ThemeToggle from '../components/ThemeToggle';
import AirlineBadge from '../components/AirlineBadge';
import SearchableSelect from '../components/SearchableSelect';
import FooterCredit from '../components/FooterCredit';
import CalendarFareView from '../components/CalendarFareView';

export default function PublicFaresPage() {
  const [today, setToday] = useState(getTodayISO());
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [allDates, setAllDates] = useState(false);
  const [originFilter, setOriginFilter] = useState('');
  const [destFilter, setDestFilter] = useState('');
  const [airlineId, setAirlineId] = useState('');
  const [search, setSearch] = useState('');
  const [meta, setMeta] = useState({
    sectors: [],
    airlines: [],
    available_dates: [],
    whatsapp_booking_number: '918590260420',
    site_info: {
      whatsapp_booking_number: '918590260420',
      emergency_support_phone: '+919895491290',
      fare_update_mon_sat: '10 AM - 8 PM',
      fare_update_sun: '10 AM - 5 PM',
      company_name: 'I MART TOURS & TRAVELS',
      company_address:
        'Parappanangadi Road, Near Citypark Hotel, Ground floor, Kunnummal Complex, Chemmad, Malappuram Dt 676306',
      company_email: 'imart.travels@gmail.com',
      instagram_url: 'https://www.instagram.com/imart.travels?fqnt=ejI3aTZneGU4MGY0',
      facebook_url: 'https://www.facebook.com/share/1FVTcjzFBz/',
    },
  });
  const [faresData, setFaresData] = useState({ fares: [], count: 0, lowest_price: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState('grouped');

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
          origin: originFilter,
          destination: destFilter,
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
    [selectedDate, allDates, originFilter, destFilter, airlineId, search]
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

  const groupedRegions = useMemo(
    () => groupFaresByRegionSectorFlight(faresData.fares || []),
    [faresData.fares]
  );

  // Unique From (Origin) options
  const fromOptions = useMemo(() => {
    const map = new Map();
    (meta.sectors || []).forEach((s) => {
      if (destFilter && s.destination.toUpperCase() !== destFilter.toUpperCase() && (s.destination_code || '').toUpperCase() !== destFilter.toUpperCase()) {
        return;
      }
      const key = s.origin.toUpperCase();
      if (!map.has(key)) {
        map.set(key, {
          value: s.origin,
          label: s.origin_code ? `${s.origin} (${s.origin_code})` : s.origin,
          sublabel: s.origin_code || '',
          keywords: `${s.origin} ${s.origin_code || ''}`,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [meta.sectors, destFilter]);

  // Unique To (Destination) options
  const toOptions = useMemo(() => {
    const map = new Map();
    (meta.sectors || []).forEach((s) => {
      if (originFilter && s.origin.toUpperCase() !== originFilter.toUpperCase() && (s.origin_code || '').toUpperCase() !== originFilter.toUpperCase()) {
        return;
      }
      const key = s.destination.toUpperCase();
      if (!map.has(key)) {
        map.set(key, {
          value: s.destination,
          label: s.destination_code ? `${s.destination} (${s.destination_code})` : s.destination,
          sublabel: s.destination_code || '',
          keywords: `${s.destination} ${s.destination_code || ''}`,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [meta.sectors, originFilter]);

  const routeTitle = useMemo(() => {
    if (originFilter && destFilter) return `${originFilter} to ${destFilter}`;
    if (originFilter) return `Flights from ${originFilter}`;
    if (destFilter) return `Flights to ${destFilter}`;
    return 'Best Airline Fares Across Sectors';
  }, [originFilter, destFilter]);

  const handleCopyLink = async () => {
    try {
      await copyToClipboard(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const siteInfo = meta.site_info || {};
  const bookingWaDigits =
    (siteInfo.whatsapp_booking_number || meta.whatsapp_booking_number || '918590260420').replace(/\D+/g, '') ||
    '918590260420';
  const emergencyTel = (siteInfo.emergency_support_phone || '+919895491290').replace(/[^\d+]/g, '');

  const getBookNowWhatsAppUrl = (fare) => {
    const message = [
      'Hello iMart, I would like to book this flight:',
      '',
      formatFareForWhatsApp(fare),
      '',
      'Please confirm seat availability and booking process.',
    ].join('\n');
    return `https://wa.me/${bookingWaDigits}?text=${encodeURIComponent(message)}`;
  };

  const resetFilters = () => {
    setSelectedDate(today);
    setAllDates(false);
    setOriginFilter('');
    setDestFilter('');
    setAirlineId('');
    setSearch('');
  };

  const hasActiveFilters = originFilter || destFilter || airlineId || search.trim() || allDates || selectedDate !== today;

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
                <span className="text-rose-600">I MART</span> SPECIAL FARE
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
                {routeTitle}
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
              {faresData.fares.length > 0 && (
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setViewMode('grouped')}
                    className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                      viewMode === 'grouped'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Grouped
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                      viewMode === 'cards'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('calendar');
                      if (!allDates) setAllDates(true);
                    }}
                    className={`hidden md:inline-flex rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                      viewMode === 'calendar'
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Calendar
                  </button>
                </div>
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
            <div className="lg:col-span-3">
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

            {/* From (Origin) Searchable Dropdown */}
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                From
              </label>
              <SearchableSelect
                options={fromOptions}
                value={originFilter}
                onChange={setOriginFilter}
                placeholder="Any Origin"
                searchPlaceholder="Search origin..."
                icon={MapPin}
                emptyText="No origin found"
              />
            </div>

            {/* To (Destination) Searchable Dropdown */}
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                To
              </label>
              <SearchableSelect
                options={toOptions}
                value={destFilter}
                onChange={setDestFilter}
                placeholder="Any Destination"
                searchPlaceholder="Search destination..."
                icon={MapPin}
                emptyText="No destination found"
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
        ) : viewMode === 'calendar' ? (
          <>
            <CalendarFareView
              fares={faresData.fares}
              mode="public"
              getBookUrl={getBookNowWhatsAppUrl}
            />
            <div className="md:hidden text-xs text-center text-slate-500 dark:text-slate-400 py-4">
              Calendar view is available on desktop screens. Switch to <strong>Grouped</strong> or <strong>Cards</strong> view.
            </div>
          </>
        ) : viewMode === 'grouped' ? (
          <div className="space-y-6">
            {groupedRegions.map((reg) => (
              <section key={reg.region} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 px-3.5 py-1 text-xs font-extrabold tracking-wider text-white shadow-xs">
                    <Sparkles className="h-3.5 w-3.5 text-yellow-200" />
                    <span>{reg.region}</span>
                  </span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {reg.sectors.map((sec) => (
                    <div
                      key={sec.sectorKey}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
                    >
                      <div className="bg-amber-50/70 dark:bg-amber-950/30 border-b border-amber-200/70 dark:border-amber-900/50 px-4 py-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white min-w-0">
                          <Plane className="h-4 w-4 text-orange-500 shrink-0 -rotate-45" />
                          <span className="truncate">
                            {sec.origin} - {sec.destination}
                          </span>
                        </div>
                        {sec.origin_code && sec.destination_code && (
                          <span className="text-[11px] font-mono font-bold text-orange-700 dark:text-amber-300 bg-white/80 dark:bg-slate-800 px-2 py-0.5 rounded-md shrink-0">
                            {sec.origin_code} → {sec.destination_code}
                          </span>
                        )}
                      </div>

                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {sec.flights.map((fl) => (
                          <div key={fl.flightLabel} className="p-3.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <AirlineBadge
                                  size="sm"
                                  name={fl.airline_name}
                                  code={fl.airline_code}
                                  color={fl.color_hex}
                                  logo={fl.airline_logo}
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                      {fl.airline_name}
                                    </span>
                                    <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                                      ({fl.flightLabel})
                                    </span>
                                  </div>
                                  {fl.baggage && (
                                    <span className="text-[10px] font-bold text-orange-600 dark:text-amber-400">
                                      🎒 {fl.baggage}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-xl border border-slate-100 dark:border-slate-800 overflow-hidden">
                              {fl.fares.map((fare) => (
                                <div
                                  key={fare.id}
                                  className="px-3 py-2 flex items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-amber-50/40 dark:hover:bg-slate-800/60 transition-colors"
                                >
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                                      <span>{formatShortDate(fare.travel_date)}</span>
                                      <span className="text-[10px] font-medium text-slate-400">
                                        {formatWeekday(fare.travel_date)}
                                      </span>
                                      {fare.departure_time && (
                                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                          • {fare.departure_time}
                                        </span>
                                      )}
                                      {fare.seats_info && (
                                        <span className="rounded bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.2 text-[10px] font-bold text-orange-700 dark:text-amber-300">
                                          {fare.seats_info}
                                        </span>
                                      )}
                                    </div>
                                    {fare.description && (
                                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[260px]" title={fare.description}>
                                        {fare.description}
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                                      {formatPrice(fare.display_price, fare.currency)}
                                    </span>
                                    <a
                                      href={getBookNowWhatsAppUrl(fare)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white transition-colors"
                                    >
                                      <MessageCircle className="h-3 w-3" />
                                      <span>Book</span>
                                    </a>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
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
        {/* Company Info, Fare Update Time, Contact & Social Media */}
        <section className="mt-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Fare Update Time */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-orange-600 dark:text-amber-400">
                <Clock className="h-4 w-4" />
                <span>Fare Update Time</span>
              </div>
              <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 px-3.5 py-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-700 dark:text-slate-300">MON - SAT</span>
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {siteInfo.fare_update_mon_sat || '10 AM - 8 PM'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-amber-200/50 dark:border-amber-900/40 pt-1.5">
                  <span className="font-bold text-slate-700 dark:text-slate-300">SUN</span>
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {siteInfo.fare_update_sun || '10 AM - 5 PM'}
                  </span>
                </div>
              </div>
            </div>

            {/* Booking & Emergency Support */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-orange-600 dark:text-amber-400">
                <Phone className="h-4 w-4" />
                <span>Booking &amp; Support</span>
              </div>
              <div className="space-y-2">
                <a
                  href={`https://wa.me/${bookingWaDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2.5 text-white transition-colors"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium text-emerald-100 uppercase tracking-wide">
                      For Booking &amp; Enquiry (WhatsApp)
                    </div>
                    <div className="text-xs font-extrabold font-mono">+{bookingWaDigits}</div>
                  </div>
                </a>

                {siteInfo.emergency_support_phone && (
                  <a
                    href={`tel:${emergencyTel}`}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-orange-300 dark:hover:border-amber-700 px-3.5 py-2.5 text-slate-900 dark:text-white transition-colors"
                  >
                    <Phone className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                        For Emergency Support
                      </div>
                      <div className="text-xs font-extrabold font-mono">
                        {siteInfo.emergency_support_phone}
                      </div>
                    </div>
                  </a>
                )}
              </div>
            </div>

            {/* Company Details & Social Media */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-orange-600 dark:text-amber-400">
                <Building2 className="h-4 w-4" />
                <span>Company Details</span>
              </div>
              <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
                <div className="font-extrabold text-slate-900 dark:text-white">
                  {siteInfo.company_name || 'I MART TOURS & TRAVELS'}
                </div>
                {siteInfo.company_address && (
                  <div className="flex items-start gap-1.5 leading-relaxed">
                    <MapPin className="h-3.5 w-3.5 text-orange-500 shrink-0 mt-0.5" />
                    <span>{siteInfo.company_address}</span>
                  </div>
                )}
                {siteInfo.company_email && (
                  <a
                    href={`mailto:${siteInfo.company_email}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-orange-600 dark:text-amber-400 hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span>{siteInfo.company_email}</span>
                  </a>
                )}
              </div>

              {(siteInfo.facebook_url || siteInfo.instagram_url) && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-400">Connect:</span>
                  {siteInfo.facebook_url && (
                    <a
                      href={siteInfo.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Follow us on Facebook"
                      title="Facebook"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1877F2] hover:brightness-110 px-2.5 py-1.5 text-[11px] font-bold text-white transition-all"
                    >
                      <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                      </svg>
                      <span>Facebook</span>
                    </a>
                  )}
                  {siteInfo.instagram_url && (
                    <a
                      href={siteInfo.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Follow us on Instagram"
                      title="Instagram"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] hover:brightness-110 px-2.5 py-1.5 text-[11px] font-bold text-white transition-all"
                    >
                      <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                      </svg>
                      <span>Instagram</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <FooterCredit showBrandLine />
    </div>
  );
}
