import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  CopyCheck,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import {
  copyToClipboard,
  formatDisplayDate,
  formatFareForWhatsApp,
  formatFaresListForWhatsApp,
  formatPrice,
  formatShortDate,
  getTodayISO,
  groupFaresByRegionSectorFlight,
} from '../../utils/format';
import Modal from '../../components/Modal';
import ConfirmModal from '../../components/ConfirmModal';
import AirlineBadge from '../../components/AirlineBadge';
import BulkImportModal from './BulkImportModal';
import CalendarFareView from '../../components/CalendarFareView';

const emptyForm = () => ({
  vendor_id: '',
  sector_id: '',
  airline_id: '',
  travel_date: getTodayISO(),
  flight_number: '',
  departure_time: '',
  base_price: '',
  currency: 'INR',
  seats_info: '',
  notes: '',
});

export default function AdminFares({ showToast, openAddSignal, onFindDuplicates }) {
  const [fares, setFares] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [airlines, setAirlines] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters (defaults to today's price list; supports Date Between range & From/To)
  const [dateFrom, setDateFrom] = useState(getTodayISO());
  const [dateTo, setDateTo] = useState(getTodayISO());
  const [originFilter, setOriginFilter] = useState('');
  const [destFilter, setDestFilter] = useState('');
  const [filterVendor, setFilterVendor] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingFare, setEditingFare] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [copiedFareId, setCopiedFareId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [viewMode, setViewMode] = useState('grouped');

  const loadLookups = useCallback(async () => {
    const [vRes, sRes, aRes] = await Promise.all([
      adminApi.getVendors(),
      adminApi.getSectors(),
      adminApi.getAirlines(),
    ]);
    setVendors(vRes.data);
    setSectors(sRes.data);
    setAirlines(aRes.data);
  }, []);

  const loadFares = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getFares({
        date_from: dateFrom,
        date_to: dateTo,
        origin: originFilter,
        destination: destFilter,
        vendor_id: filterVendor,
        status: filterStatus,
        search: search.trim(),
      });
      setFares(res.data);
      setSelectedIds([]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, originFilter, destFilter, filterVendor, filterStatus, search, showToast]);

  useEffect(() => {
    loadLookups().catch((err) => showToast(err.message, 'error'));
  }, [loadLookups, showToast]);

  useEffect(() => {
    const t = setTimeout(loadFares, search ? 250 : 0);
    return () => clearTimeout(t);
  }, [loadFares, search]);

  useEffect(() => {
    if (openAddSignal > 0) {
      openCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openAddSignal]);

  const openCreate = () => {
    setEditingFare(null);
    setForm(emptyForm());
    setModalOpen(true);
  };

  const openEdit = (fare) => {
    setEditingFare(fare);
    setForm({
      vendor_id: String(fare.vendor_id),
      sector_id: String(fare.sector_id),
      airline_id: String(fare.airline_id),
      travel_date: fare.travel_date,
      flight_number: fare.flight_number || '',
      departure_time: fare.departure_time || '',
      base_price: String(fare.base_price),
      currency: fare.currency || 'INR',
      seats_info: fare.seats_info || '',
      notes: fare.notes || '',
    });
    setModalOpen(true);
  };

  const selectedVendorObj = useMemo(
    () => vendors.find((v) => String(v.id) === String(form.vendor_id)),
    [vendors, form.vendor_id]
  );

  const previewDisplayPrice = useMemo(() => {
    const base = Number(form.base_price || 0);
    const margin = Number(selectedVendorObj?.margin_amount || 0);
    return base + margin;
  }, [form.base_price, selectedVendorObj]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        vendor_id: Number(form.vendor_id),
        sector_id: Number(form.sector_id),
        airline_id: Number(form.airline_id),
        base_price: Number(form.base_price),
      };
      if (editingFare) {
        const res = await adminApi.updateFare(editingFare.id, payload);
        showToast(res.message);
      } else {
        const res = await adminApi.createFare(payload);
        showToast(res.message);
      }
      setModalOpen(false);
      loadFares();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCompleted = async (fare) => {
    const markCompleted = fare.booking_status === 'available';
    try {
      const res = await adminApi.toggleBookingStatus(fare.id, markCompleted);
      showToast(res.message);
      loadFares();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = (fare) => {
    setConfirmState({
      title: 'Delete Flight Fare',
      message: `Are you sure you want to delete ${fare.origin} → ${fare.destination} (${formatPrice(fare.display_price, fare.currency)}) from ${fare.vendor_name}?`,
      confirmText: 'Delete Fare',
      action: async () => {
        const res = await adminApi.deleteFare(fare.id);
        showToast(res.message);
        loadFares();
      },
    });
  };

  const toggleSelectFare = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allSelected = fares.length > 0 && selectedIds.length === fares.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(fares.map((f) => f.id));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setConfirmState({
      title: 'Delete Selected Fares',
      message: `Are you sure you want to delete ${selectedIds.length} selected flight fare${selectedIds.length === 1 ? '' : 's'}? This action cannot be undone.`,
      confirmText: `Delete ${selectedIds.length} Fare${selectedIds.length === 1 ? '' : 's'}`,
      action: async () => {
        const res = await adminApi.bulkDeleteFares(selectedIds);
        showToast(res.message);
        setSelectedIds([]);
        loadFares();
      },
    });
  };

  const selectedFilterVendor = useMemo(
    () => vendors.find((v) => String(v.id) === String(filterVendor)) || null,
    [vendors, filterVendor]
  );

  const getDateRangeLabel = () => {
    if (dateFrom && dateTo) {
      return dateFrom === dateTo
        ? formatDisplayDate(dateFrom)
        : `${formatDisplayDate(dateFrom)} – ${formatDisplayDate(dateTo)}`;
    }
    if (dateFrom) return `From ${formatDisplayDate(dateFrom)}`;
    if (dateTo) return `Until ${formatDisplayDate(dateTo)}`;
    return 'All Dates';
  };

  const handleDeleteVendorItems = () => {
    if (!selectedFilterVendor) return;
    const scopeLabel =
      dateFrom || dateTo ? `between ${getDateRangeLabel()}` : 'across ALL dates';
    setConfirmState({
      title: `Delete ${selectedFilterVendor.vendor_code} Fares`,
      message: `Are you sure you want to delete ALL flight fares from "${selectedFilterVendor.vendor_name}" (${selectedFilterVendor.vendor_code}) ${scopeLabel}? This action cannot be undone.`,
      confirmText: 'Delete Vendor Fares',
      action: async () => {
        const res = await adminApi.deleteVendorFares(selectedFilterVendor.id, {
          date_from: dateFrom,
          date_to: dateTo,
        });
        showToast(res.message);
        setSelectedIds([]);
        loadFares();
      },
    });
  };

  const handleClearAllData = () => {
    setConfirmState({
      title: 'Clear All Flight Prices',
      message:
        'Are you sure you want to permanently DELETE ALL flight pricing data across all vendors and all dates? Vendors, sectors, and airlines will be kept.',
      confirmText: 'Clear All Data',
      action: async () => {
        const res = await adminApi.clearAllFares();
        showToast(res.message);
        setSelectedIds([]);
        loadFares();
      },
    });
  };

  const executeConfirm = async () => {
    if (!confirmState) return;
    setBulkDeleting(true);
    try {
      await confirmState.action();
      setConfirmState(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleCopyFareWhatsApp = async (fare) => {
    try {
      const text = `${formatFareForWhatsApp(fare)}\n\n🔗 ${window.location.origin}`;
      await copyToClipboard(text);
      setCopiedFareId(fare.id);
      showToast('Copied customer fare for WhatsApp (vendor details hidden).');
      setTimeout(() => setCopiedFareId((id) => (id === fare.id ? null : id)), 2000);
    } catch {
      showToast('Could not copy to clipboard.', 'error');
    }
  };

  const uniqueOrigins = useMemo(() => {
    const map = new Map();
    sectors.forEach((s) => {
      if (destFilter && s.destination.toUpperCase() !== destFilter.toUpperCase()) return;
      const k = s.origin.toUpperCase();
      if (!map.has(k)) {
        map.set(k, {
          value: s.origin,
          label: s.origin_code ? `${s.origin} (${s.origin_code})` : s.origin,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [sectors, destFilter]);

  const uniqueDestinations = useMemo(() => {
    const map = new Map();
    sectors.forEach((s) => {
      if (originFilter && s.origin.toUpperCase() !== originFilter.toUpperCase()) return;
      const k = s.destination.toUpperCase();
      if (!map.has(k)) {
        map.set(k, {
          value: s.destination,
          label: s.destination_code ? `${s.destination} (${s.destination_code})` : s.destination,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [sectors, originFilter]);

  const groupedRegions = useMemo(
    () => groupFaresByRegionSectorFlight(fares),
    [fares]
  );

  const handleCopyAllLiveWhatsApp = async () => {
    const liveFares = fares
      .filter((f) => f.booking_status === 'available')
      .sort((a, b) => a.travel_date.localeCompare(b.travel_date) || a.display_price - b.display_price);
    if (liveFares.length === 0) {
      showToast('No live available fares in the current list to copy.', 'error');
      return;
    }
    try {
      const text = formatFaresListForWhatsApp(liveFares, 'I MART SPECIAL FARE UPDATED');
      await copyToClipboard(text);
      showToast(`Copied ${liveFares.length} live fare${liveFares.length === 1 ? '' : 's'} in grouped WhatsApp format (vendor details hidden).`);
    } catch {
      showToast('Could not copy to clipboard.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Flight Prices
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add prices received via WhatsApp. Marking a fare as <strong>Booking Completed</strong> automatically hides it and displays the next least price to users.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onFindDuplicates && (
            <button
              type="button"
              onClick={onFindDuplicates}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 px-3.5 py-2.5 text-sm font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
              title="Scan database for duplicate fares"
            >
              <CopyCheck className="h-4 w-4" />
              <span>Find Duplicates</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 px-3.5 py-2.5 text-sm font-semibold text-orange-700 dark:text-amber-300 cursor-pointer"
            title="Paste WhatsApp price message to add multiple fares at once"
          >
            <ClipboardPaste className="h-4 w-4" />
            <span>Bulk Import</span>
          </button>
          <button
            type="button"
            onClick={handleCopyAllLiveWhatsApp}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 px-3.5 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300 cursor-pointer"
            title="Copy all live fares in this list for WhatsApp (no vendor info)"
          >
            <Copy className="h-4 w-4" />
            <span>Copy for WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={handleClearAllData}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 px-3.5 py-2.5 text-sm font-semibold text-red-700 dark:text-red-300 cursor-pointer"
            title="Clear all flight pricing records at once"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear All</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 py-2.5 text-sm font-bold text-white shadow-sm cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Flight Price</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {/* Date From */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => {
                const v = e.target.value;
                setDateFrom(v);
                if (v && dateTo && v > dateTo) setDateTo(v);
              }}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => {
                const v = e.target.value;
                setDateTo(v);
                if (v && dateFrom && v < dateFrom) setDateFrom(v);
              }}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              From
            </label>
            <select
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500"
            >
              <option value="">Any Origin</option>
              {uniqueOrigins.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              To
            </label>
            <select
              value={destFilter}
              onChange={(e) => setDestFilter(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500"
            >
              <option value="">Any Destination</option>
              {uniqueDestinations.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Vendor
            </label>
            <select
              value={filterVendor}
              onChange={(e) => setFilterVendor(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500"
            >
              <option value="">All Vendors</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.vendor_name} ({v.vendor_code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500"
            >
              <option value="">All Status</option>
              <option value="available">Live / Available</option>
              <option value="completed">Booking Completed</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-3 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Quick Date Range Shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">Quick Range:</span>
            <button
              type="button"
              onClick={() => {
                const t = getTodayISO();
                setDateFrom(t);
                setDateTo(t);
              }}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                dateFrom === getTodayISO() && dateTo === getTodayISO()
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/60 text-orange-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                const start = new Date();
                const end = new Date();
                end.setDate(end.getDate() + 7);
                const fmt = (d) =>
                  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                setDateFrom(fmt(start));
                setDateTo(fmt(end));
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Next 7 Days
            </button>
            <button
              type="button"
              onClick={() => {
                const start = new Date();
                const end = new Date();
                end.setDate(end.getDate() + 30);
                const fmt = (d) =>
                  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                setDateFrom(fmt(start));
                setDateTo(fmt(end));
              }}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Next 30 Days
            </button>
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                !dateFrom && !dateTo
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/60 text-orange-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              All Dates
            </button>
          </div>
          <div className="flex items-center gap-2">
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
                  if (dateFrom && dateTo && dateFrom === dateTo) {
                    setDateFrom('');
                    setDateTo('');
                  }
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
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Showing: <span className="text-slate-900 dark:text-white">{getDateRangeLabel()}</span> ({fares.length} fare{fares.length === 1 ? '' : 's'})
            </div>
          </div>
        </div>
      </div>

      {/* Selection & Bulk Delete Bar */}
      {(fares.length > 0 || selectedFilterVendor) && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              disabled={fares.length === 0}
              className="h-4 w-4 rounded border-slate-300 accent-orange-500 cursor-pointer"
            />
            <span>
              {selectedIds.length > 0
                ? `${selectedIds.length} of ${fares.length} selected`
                : `Select All (${fares.length})`}
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Clear Selection
                </button>
                <button
                  type="button"
                  disabled={bulkDeleting}
                  onClick={handleBulkDelete}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    {bulkDeleting ? 'Deleting...' : `Delete Selected (${selectedIds.length})`}
                  </span>
                </button>
              </>
            )}

            {selectedFilterVendor && (
              <button
                type="button"
                disabled={bulkDeleting}
                onClick={handleDeleteVendorItems}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 disabled:opacity-60 px-3.5 py-1.5 text-xs font-bold text-red-700 dark:text-red-300 cursor-pointer"
                title={`Delete all fares for ${selectedFilterVendor.vendor_name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  Delete {selectedFilterVendor.vendor_code} Fares ({getDateRangeLabel()})
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Fare Cards / Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : fares.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No flight fares match your filter. Click <strong>Add Flight Price</strong> to add one.
        </div>
      ) : viewMode === 'calendar' ? (
        <>
          <CalendarFareView
            fares={fares}
            mode="admin"
            onEditFare={openEdit}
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
                  <span>✨ {reg.region}</span>
                </span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>

              <div className="space-y-3">
                {reg.sectors.map((sec) => (
                  <div
                    key={sec.sectorKey}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs"
                  >
                    <div className="bg-amber-50/70 dark:bg-amber-950/30 border-b border-amber-200/70 dark:border-amber-900/50 px-4 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                        <span>✈️ {sec.origin} - {sec.destination}</span>
                      </div>
                      {sec.origin_code && sec.destination_code && (
                        <span className="text-[11px] font-mono font-bold text-orange-700 dark:text-amber-300 bg-white/80 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                          {sec.origin_code} → {sec.destination_code}
                        </span>
                      )}
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {sec.flights.map((fl) => (
                        <div key={fl.flightLabel} className="p-3.5 space-y-2">
                          <div className="flex items-center gap-2.5">
                            <AirlineBadge
                              size="sm"
                              name={fl.airline_name}
                              code={fl.airline_code}
                              color={fl.color_hex}
                              logo={fl.airline_logo}
                            />
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                              {fl.airline_name}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                              ({fl.flightLabel})
                            </span>
                            {fl.baggage && (
                              <span className="text-[11px] font-bold text-orange-600 dark:text-amber-400">
                                🎒 {fl.baggage}
                              </span>
                            )}
                          </div>

                          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-100 dark:border-slate-800 overflow-hidden">
                            {fl.fares.map((f) => {
                              const isCompleted = f.booking_status === 'completed';
                              const isChecked = selectedIds.includes(f.id);
                              const vendorColor = f.vendor_color || '#6366f1';
                              return (
                                <div
                                  key={f.id}
                                  style={{ borderLeft: `4px solid ${vendorColor}` }}
                                  className={`px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${
                                    isChecked
                                      ? 'bg-red-50/50 dark:bg-red-950/20'
                                      : isCompleted
                                      ? 'bg-slate-50 dark:bg-slate-800/40 opacity-65'
                                      : 'bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => toggleSelectFare(f.id)}
                                      className="h-4 w-4 rounded border-slate-300 accent-orange-500 cursor-pointer"
                                    />
                                    <span className="text-xs font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                                      {formatShortDate(f.travel_date)}
                                    </span>
                                    <span
                                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                                      style={{ backgroundColor: vendorColor }}
                                      title={`${f.vendor_name} (${f.vendor_mobile})`}
                                    >
                                      {f.vendor_code}
                                    </span>
                                    {f.seats_info && (
                                      <span className="rounded bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold text-orange-700 dark:text-amber-300">
                                        {f.seats_info}
                                      </span>
                                    )}
                                    {isCompleted && (
                                      <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                        Completed
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    <div className="text-right mr-1">
                                      <span className="text-[10px] text-slate-400 mr-1.5">
                                        {formatPrice(f.base_price, f.currency)}+{formatPrice(f.margin_amount, f.currency)}
                                      </span>
                                      <span className={`text-sm font-extrabold ${isCompleted ? 'line-through text-slate-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                        {formatPrice(f.display_price, f.currency)}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleCompleted(f)}
                                      title={isCompleted ? 'Reopen fare' : 'Mark Booking Completed'}
                                      className={`rounded-lg px-2 py-1 text-[10px] font-bold cursor-pointer ${
                                        isCompleted
                                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                      }`}
                                    >
                                      {isCompleted ? 'Reopen' : 'Complete'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyFareWhatsApp(f)}
                                      title="Copy for WhatsApp"
                                      className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                                    >
                                      {copiedFareId === f.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEdit(f)}
                                      title="Edit fare"
                                      className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(f)}
                                      title="Delete fare"
                                      className="rounded-lg border border-red-200 dark:border-red-900/70 p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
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
          {fares.map((f) => {
            const isCompleted = f.booking_status === 'completed';
            const isChecked = selectedIds.includes(f.id);
            const vendorColor = f.vendor_color || '#6366f1';
            return (
              <div
                key={f.id}
                style={{ borderLeftColor: vendorColor, borderLeftWidth: '5px' }}
                className={`rounded-2xl border bg-white dark:bg-slate-900 p-4 transition-all ${
                  isChecked
                    ? 'border-red-300 dark:border-red-700 ring-1 ring-red-300/60'
                    : isCompleted
                    ? 'border-slate-200 dark:border-slate-800 opacity-75'
                    : 'border-slate-200 dark:border-slate-800 hover:shadow-sm'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Checkbox + Airline & Sector */}
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSelectFare(f.id)}
                      aria-label={`Select fare ${f.origin} to ${f.destination}`}
                      className="mt-2.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-orange-500 cursor-pointer"
                    />
                    <AirlineBadge
                      name={f.airline_name}
                      code={f.airline_code}
                      color={f.color_hex}
                      logo={f.airline_logo}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {f.origin}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-orange-500" />
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {f.destination}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          <Calendar className="h-3 w-3" />
                          {formatDisplayDate(f.travel_date)}
                        </span>
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            Booking Completed
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-sky-100 dark:bg-sky-900/50 px-2 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                            Live to Users
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {f.airline_name}
                          {f.flight_number ? ` • ${f.flight_number}` : ''}
                        </span>
                        {f.departure_time && <span>Dep: {f.departure_time}</span>}
                        {f.seats_info && (
                          <span className="text-amber-600 dark:text-amber-400 font-semibold">
                            {f.seats_info}
                          </span>
                        )}
                      </div>

                      {/* Vendor Private Info with Color Code */}
                      <div
                        className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-1 text-xs"
                        style={{
                          borderColor: `${vendorColor}55`,
                          backgroundColor: `${vendorColor}14`,
                        }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: vendorColor }}
                          title={`Vendor color: ${vendorColor}`}
                        />
                        {f.vendor_logo ? (
                          <img
                            src={f.vendor_logo}
                            alt={f.vendor_name}
                            className="h-4 w-4 rounded object-cover"
                          />
                        ) : null}
                        <span className="font-bold text-slate-900 dark:text-white">
                          {f.vendor_name}
                        </span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: vendorColor }}
                        >
                          {f.vendor_code}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                          <Phone className="h-3 w-3" />
                          {f.vendor_mobile}
                        </span>
                      </div>
                      {f.notes && (
                        <p className="mt-1 text-[11px] italic text-slate-400">Note: {f.notes}</p>
                      )}
                    </div>
                  </div>

                  {/* Right: Pricing Breakdown + Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center gap-3 shrink-0 border-t lg:border-t-0 border-slate-100 dark:border-slate-800 pt-3 lg:pt-0">
                    <div className="text-left sm:text-right mr-1">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Base {formatPrice(f.base_price, f.currency)} +{' '}
                        <span className="text-sky-600 dark:text-sky-400 font-semibold">
                          Margin {formatPrice(f.margin_amount, f.currency)}
                        </span>
                      </div>
                      <div className={`text-xl font-extrabold ${isCompleted ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                        {formatPrice(f.display_price, f.currency)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleCompleted(f)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                          isCompleted
                            ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs'
                        }`}
                      >
                        {isCompleted ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reopen</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark Completed</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyFareWhatsApp(f)}
                        title="Copy customer-ready fare for WhatsApp (no vendor info)"
                        className={`rounded-xl border p-2 transition-colors cursor-pointer ${
                          copiedFareId === f.id
                            ? 'border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300'
                        }`}
                      >
                        {copiedFareId === f.id ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEdit(f)}
                        title="Edit fare"
                        className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(f)}
                        title="Delete fare"
                        className="rounded-xl border border-red-200 dark:border-red-900/70 p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingFare ? 'Edit Flight Price' : 'Add Flight Price'}
        subtitle="Enter the vendor's WhatsApp quote. Margin is added automatically."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Vendor (Private) *
              </label>
              <select
                required
                value={form.vendor_id}
                onChange={(e) => setForm((p) => ({ ...p, vendor_id: e.target.value }))}
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              >
                <option value="">Select vendor...</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vendor_name} ({v.vendor_code}) — Margin: {formatPrice(v.margin_amount)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sector *
              </label>
              <select
                required
                value={form.sector_id}
                onChange={(e) => setForm((p) => ({ ...p, sector_id: e.target.value }))}
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              >
                <option value="">Select sector...</option>
                {sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.origin} → {s.destination}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Airline *
              </label>
              <select
                required
                value={form.airline_id}
                onChange={(e) => setForm((p) => ({ ...p, airline_id: e.target.value }))}
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              >
                <option value="">Select airline...</option>
                {airlines.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.airline_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Travel Date *
              </label>
              <input
                type="date"
                required
                value={form.travel_date}
                onChange={(e) => setForm((p) => ({ ...p, travel_date: e.target.value }))}
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Vendor Ticket Price (Base) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={form.base_price}
                onChange={(e) => setForm((p) => ({ ...p, base_price: e.target.value }))}
                placeholder="e.g. 10000"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Flight No (Optional)
              </label>
              <input
                type="text"
                value={form.flight_number}
                onChange={(e) => setForm((p) => ({ ...p, flight_number: e.target.value }))}
                placeholder="e.g. 6E-1421"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Departure Time (Optional)
              </label>
              <input
                type="text"
                value={form.departure_time}
                onChange={(e) => setForm((p) => ({ ...p, departure_time: e.target.value }))}
                placeholder="e.g. 09:30"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Currency
              </label>
              <select
                value={form.currency}
                onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              >
                <option value="INR">INR (₹)</option>
                <option value="AED">AED</option>
                <option value="BHD">BHD</option>
                <option value="SAR">SAR</option>
                <option value="QAR">QAR</option>
                <option value="USD">USD</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Seats Info (Optional)
              </label>
              <input
                type="text"
                value={form.seats_info}
                onChange={(e) => setForm((p) => ({ ...p, seats_info: e.target.value }))}
                placeholder="e.g. 3 Seats Left"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Internal Admin Note (Hidden from users)
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="e.g. Sent on WhatsApp at 10:15 AM"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Live margin calculation preview */}
          <div className="rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/40 px-4 py-3 flex items-center justify-between">
            <div className="text-xs text-sky-800 dark:text-sky-200">
              <div className="font-semibold">User Display Price Preview</div>
              <div className="opacity-80">
                Base {formatPrice(form.base_price || 0, form.currency)} + Vendor Margin{' '}
                {formatPrice(selectedVendorObj?.margin_amount || 0, form.currency)}
              </div>
            </div>
            <div className="text-xl font-extrabold text-sky-700 dark:text-sky-300">
              {formatPrice(previewDisplayPrice, form.currency)}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-60 px-5 py-2 text-sm font-bold text-white cursor-pointer"
            >
              {saving ? 'Saving...' : editingFare ? 'Save Changes' : 'Add Flight Price'}
            </button>
          </div>
        </form>
      </Modal>

      <BulkImportModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        vendors={vendors}
        showToast={showToast}
        onImported={() => {
          loadLookups();
          loadFares();
        }}
      />

      <ConfirmModal
        open={!!confirmState}
        onClose={() => setConfirmState(null)}
        onConfirm={executeConfirm}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmText={confirmState?.confirmText}
        loading={bulkDeleting}
      />
    </div>
  );
}
