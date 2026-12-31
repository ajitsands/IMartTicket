import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Globe,
  Plane,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { formatDisplayDate, formatPrice } from '../../utils/format';
import AirlineBadge from '../../components/AirlineBadge';

export default function AdminDashboard({ onNavigate, onAddFare }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getDashboard()
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
          />
        ))}
      </div>
    );
  }

  const stats = data?.stats || {};
  const cards = [
    {
      label: "Today's Live Fares",
      value: stats.today_available_fares ?? 0,
      icon: Plane,
      color: 'text-orange-600 dark:text-amber-400 bg-sky-50 dark:bg-sky-950/60',
      action: () => onNavigate('fares'),
    },
    {
      label: 'Active Vendors',
      value: `${stats.active_vendors ?? 0} / ${stats.total_vendors ?? 0}`,
      icon: Building2,
      color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
      action: () => onNavigate('vendors'),
    },
    {
      label: 'Booking Completed',
      value: stats.completed_bookings ?? 0,
      icon: CheckCircle2,
      color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
      action: () => onNavigate('fares'),
    },
    {
      label: 'Active Sectors',
      value: stats.total_sectors ?? 0,
      icon: Globe,
      color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
      action: () => onNavigate('sectors'),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Dashboard</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Overview of vendor pricing, margins &amp; live public fares ({formatDisplayDate(data?.today)})
          </p>
        </div>
        <button
          type="button"
          onClick={onAddFare}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 py-2.5 text-sm font-bold text-white shadow-sm cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Flight Price</span>
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={c.action}
              className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-sky-300 dark:hover:border-sky-700 hover:shadow-sm transition-all cursor-pointer"
            >
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${c.color} mb-3`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{c.value}</div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                {c.label}
              </div>
            </button>
          );
        })}
      </div>

      {/* Today's Best Displayed Price Per Sector */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Today&apos;s Lowest Price Shown to Users
            </h3>
          </div>
          <span className="text-[11px] font-medium text-slate-400">
            Includes vendor margin
          </span>
        </div>

        {(data?.today_best_by_sector || []).length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            No active fares added for today yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {data.today_best_by_sector.map((b) => (
              <div
                key={b.sector_id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span>{b.origin}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-orange-500" />
                  <span>{b.destination}</span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatPrice(b.lowest_display_price)}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {b.options_count} option{b.options_count === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Entries */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Recently Updated Fares (Admin View)
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('fares')}
            className="text-xs font-semibold text-orange-600 dark:text-amber-400 hover:underline cursor-pointer"
          >
            View All
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-semibold">Sector &amp; Date</th>
                <th className="px-4 py-3 font-semibold">Airline</th>
                <th className="px-4 py-3 font-semibold">Vendor (Private)</th>
                <th className="px-4 py-3 font-semibold text-right">Base + Margin</th>
                <th className="px-4 py-3 font-semibold text-right">Display Price</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.recent_fares || []).map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {f.origin} → {f.destination}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {formatDisplayDate(f.travel_date)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <AirlineBadge
                        size="sm"
                        name={f.airline_name}
                        code={f.airline_code}
                        color={f.color_hex}
                        logo={f.airline_logo}
                      />
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {f.airline_name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: f.vendor_color || '#6366f1' }}
                      />
                      <div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {f.vendor_name}
                        </div>
                        <div className="text-slate-400">{f.vendor_code}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-300">
                    {formatPrice(f.base_price, f.currency)}{' '}
                    <span className="text-orange-600 dark:text-amber-400 font-semibold">
                      +{formatPrice(f.margin_amount, f.currency)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-extrabold text-slate-900 dark:text-white">
                    {formatPrice(f.display_price, f.currency)}
                  </td>
                  <td className="px-4 py-3">
                    {f.booking_status === 'completed' ? (
                      <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        Booking Completed
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-sky-100 dark:bg-sky-900/50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
                        Live
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
