import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/api';
import ConfirmModal from '../../components/ConfirmModal';

export default function AdminSectors({ showToast }) {
  const [sectors, setSectors] = useState([]);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [originCode, setOriginCode] = useState('');
  const [destCode, setDestCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getSectors();
      setSectors(res.data);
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
      const res = await adminApi.createSector({
        origin: origin.trim(),
        destination: destination.trim(),
        origin_code: originCode.trim().toUpperCase(),
        destination_code: destCode.trim().toUpperCase(),
      });
      showToast(res.message);
      setOrigin('');
      setDestination('');
      setOriginCode('');
      setDestCode('');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (s) => {
    setDeleteTarget(s);
  };

  const confirmDeleteSector = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await adminApi.deleteSector(deleteTarget.id);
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
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Sectors (Routes)</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Add travel routes such as COCHIN → Bahrain.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
      >
        <input
          type="text"
          required
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          placeholder="Origin (e.g. COCHIN)"
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
        />
        <input
          type="text"
          value={originCode}
          onChange={(e) => setOriginCode(e.target.value.toUpperCase())}
          placeholder="Code (COK)"
          maxLength={5}
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
        />
        <input
          type="text"
          required
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="Destination (e.g. Bahrain)"
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
        />
        <input
          type="text"
          value={destCode}
          onChange={(e) => setDestCode(e.target.value.toUpperCase())}
          placeholder="Code (BAH)"
          maxLength={5}
          className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          disabled={saving}
          className="h-10 rounded-xl bg-orange-500 hover:bg-orange-400 text-sm font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Sector</span>
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {sectors.map((s) => (
          <div
            key={s.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5 flex items-center justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <span>{s.origin}</span>
                <ArrowRight className="h-4 w-4 text-orange-500" />
                <span>{s.destination}</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {s.origin_code || '—'} / {s.destination_code || '—'} • {s.fare_count} fares
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(s)}
              className="rounded-lg border border-red-200 dark:border-red-900/60 p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
              title="Delete sector"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteSector}
        title="Delete Sector"
        message={deleteTarget ? `Are you sure you want to delete sector ${deleteTarget.origin} → ${deleteTarget.destination}?` : ''}
        confirmText="Delete Sector"
        loading={deleting}
      />
    </div>
  );
}
