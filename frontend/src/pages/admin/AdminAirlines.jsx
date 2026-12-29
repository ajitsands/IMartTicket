import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/api';
import AirlineBadge from '../../components/AirlineBadge';
import ConfirmModal from '../../components/ConfirmModal';

export default function AdminAirlines({ showToast }) {
  const [airlines, setAirlines] = useState([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [color, setColor] = useState('#0284c7');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getAirlines();
      setAirlines(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.createAirline({
        airline_name: name.trim(),
        airline_code: code.trim().toUpperCase(),
        color_hex: color,
      });
      showToast(res.message);
      setName('');
      setCode('');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (a) => {
    setDeleteTarget(a);
  };

  const confirmDeleteAirline = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await adminApi.deleteAirline(deleteTarget.id);
      showToast(res.message);
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Airlines</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage airlines displayed to users (e.g. IndiGo, Air India Express).
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Airline Name (e.g. IndiGo)"
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
        />
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="IATA Code (e.g. 6E)"
          maxLength={5}
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
        />
        <div className="flex items-center gap-2 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">Badge Color</span>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-7 w-10 cursor-pointer border-0 bg-transparent ml-auto"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="h-10 rounded-xl bg-orange-500 hover:bg-orange-400 text-sm font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Airline</span>
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {airlines.map((a) => (
          <div
            key={a.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <AirlineBadge name={a.airline_name} code={a.airline_code} color={a.color_hex} />
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {a.airline_name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {a.airline_code || '—'} • {a.fare_count} fares
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(a)}
              className="rounded-lg border border-red-200 dark:border-red-900/60 p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
              title="Delete airline"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteAirline}
        title="Delete Airline"
        message={deleteTarget ? `Are you sure you want to delete airline "${deleteTarget.airline_name}"?` : ''}
        confirmText="Delete Airline"
        loading={deleting}
      />
    </div>
  );
}
