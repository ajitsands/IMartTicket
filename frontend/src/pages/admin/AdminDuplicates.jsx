import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { formatDisplayDate, formatPrice } from '../../utils/format';
import AirlineBadge from '../../components/AirlineBadge';
import ConfirmModal from '../../components/ConfirmModal';

export default function AdminDuplicates({ showToast }) {
  const [groups, setGroups] = useState([]);
  const [summary, setSummary] = useState({
    group_count: 0,
    same_price_groups: 0,
    extra_duplicate_rows: 0,
  });
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('');
  const [samePriceOnly, setSamePriceOnly] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadDuplicates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getDuplicates({
        date: dateFilter,
        same_price_only: samePriceOnly ? '1' : '',
      });
      setGroups(res.data.groups || []);
      setSummary(res.data.summary || { group_count: 0, same_price_groups: 0, extra_duplicate_rows: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [dateFilter, samePriceOnly, showToast]);

  useEffect(() => {
    loadDuplicates();
  }, [loadDuplicates]);

  const askDeleteSingle = (group, entry) => {
    setConfirmState({
      title: 'Delete Duplicate Fare',
      message: `Delete ${group.origin} → ${group.destination} on ${formatDisplayDate(group.travel_date)} (${formatPrice(entry.base_price, entry.currency)} base) from ${entry.vendor_name}?`,
      confirmText: 'Delete Fare',
      action: async () => {
        const res = await adminApi.deleteFare(entry.id);
        showToast(res.message);
        loadDuplicates();
      },
    });
  };

  const askKeepLowest = (group) => {
    // Keep the entry with the lowest display price (already sorted by base_price ASC)
    const sorted = [...group.entries].sort((a, b) => a.display_price - b.display_price || a.id - b.id);
    const keep = sorted[0];
    const removeIds = sorted.slice(1).map((e) => e.id);
    if (removeIds.length === 0) return;

    setConfirmState({
      title: 'Keep Lowest & Delete Others',
      message: `Keep ${keep.vendor_name} (${formatPrice(keep.display_price, keep.currency)} display) and delete the other ${removeIds.length} duplicate entr${removeIds.length === 1 ? 'y' : 'ies'} for ${group.origin} → ${group.destination} on ${formatDisplayDate(group.travel_date)}?`,
      confirmText: `Delete ${removeIds.length} Duplicate${removeIds.length === 1 ? '' : 's'}`,
      action: async () => {
        const res = await adminApi.bulkDeleteFares(removeIds);
        showToast(res.message);
        loadDuplicates();
      },
    });
  };

  const runConfirm = async () => {
    if (!confirmState) return;
    setBusy(true);
    try {
      await confirmState.action();
      setConfirmState(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Find Duplicates
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Scans for duplicate entries from the <strong>same vendor</strong> matching the same <strong>Date + Sector + Airline + Flight Number</strong>. Different vendors are allowed (public link automatically shows only the lowest price).
          </p>
        </div>
        <button
          type="button"
          onClick={loadDuplicates}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Scan Again</span>
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Duplicate Groups
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {summary.group_count}
          </div>
        </div>
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 p-4">
          <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
            Exact Same Price Groups
          </div>
          <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
            {summary.same_price_groups}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 p-4">
          <div className="text-xs font-semibold text-orange-700 dark:text-amber-300">
            Extra Duplicate Entries
          </div>
          <div className="text-2xl font-extrabold text-orange-600 dark:text-amber-400 mt-1">
            {summary.extra_duplicate_rows}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              All Dates
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none ml-auto">
          <input
            type="checkbox"
            checked={samePriceOnly}
            onChange={(e) => setSamePriceOnly(e.target.checked)}
            className="h-4 w-4 rounded accent-rose-600 cursor-pointer"
          />
          <span>Show Exact Same Price Only</span>
        </label>
      </div>

      {/* Groups */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
            />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-10 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No duplicates found
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            All flight pricing entries look clean for the current filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <div
              key={g.group_key}
              className={`rounded-2xl border bg-white dark:bg-slate-900 overflow-hidden ${
                g.is_same_price
                  ? 'border-rose-300 dark:border-rose-800'
                  : 'border-amber-200 dark:border-amber-800/70'
              }`}
            >
              {/* Group Header */}
              <div
                className={`px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b ${
                  g.is_same_price
                    ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60'
                    : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/70 dark:border-amber-900/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AirlineBadge
                    size="sm"
                    name={g.airline_name}
                    code={g.airline_code}
                    color={g.airline_color}
                    logo={g.airline_logo}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      <span>{g.origin}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-orange-500" />
                      <span>{g.destination}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/80 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        <Calendar className="h-3 w-3" />
                        {formatDisplayDate(g.travel_date)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold">{g.airline_name}</span>
                      {g.flight_number && (
                        <span className="font-mono bg-white/70 dark:bg-slate-800 px-1.5 rounded">
                          {g.flight_number}
                        </span>
                      )}
                      {g.is_same_price ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          <AlertTriangle className="h-3 w-3" />
                          Exact Same Price ({formatPrice(g.min_base_price)})
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-200/80 dark:bg-amber-900/60 px-2 py-0.5 text-[10px] font-bold text-orange-800 dark:text-amber-200">
                          {formatPrice(g.min_base_price)} – {formatPrice(g.max_base_price)}
                        </span>
                      )}
                      <span className="rounded-full bg-slate-200/80 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                        Same Vendor Duplicate
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => askKeepLowest(g)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Keep Lowest (Delete {g.entries.length - 1})</span>
                </button>
              </div>

              {/* Group Entries */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {g.entries.map((e) => (
                  <div
                    key={e.id}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    style={{ borderLeft: `4px solid ${e.vendor_color}` }}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: e.vendor_color }}
                        />
                        <span className="font-bold text-slate-900 dark:text-white">
                          {e.vendor_name}
                        </span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: e.vendor_color }}
                        >
                          {e.vendor_code}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          ID #{e.id}
                        </span>
                        {e.booking_status === 'completed' && (
                          <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            Completed
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2">
                        {e.departure_time && <span>Dep: {e.departure_time}</span>}
                        {e.seats_info && <span>{e.seats_info}</span>}
                        {e.notes && <span className="italic truncate max-w-md">{e.notes}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-[11px] text-slate-400">
                          Base {formatPrice(e.base_price, e.currency)} + {formatPrice(e.margin_amount, e.currency)}
                        </div>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {formatPrice(e.display_price, e.currency)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => askDeleteSingle(g, e)}
                        title="Delete this entry"
                        className="rounded-xl border border-red-200 dark:border-red-900/70 p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!confirmState}
        onClose={() => setConfirmState(null)}
        onConfirm={runConfirm}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmText={confirmState?.confirmText}
        loading={busy}
      />
    </div>
  );
}
