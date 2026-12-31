import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { adminApi } from '../../services/api';
import AirlineBadge from '../../components/AirlineBadge';
import Modal from '../../components/Modal';
import ConfirmModal from '../../components/ConfirmModal';

const emptyAirline = {
  airline_name: '',
  airline_code: '',
  color_hex: '#0284C7',
  is_active: 1,
};

export default function AdminAirlines({ showToast }) {
  const [airlines, setAirlines] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyAirline);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [removeLogo, setRemoveLogo] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAirlines();
      setAirlines(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyAirline);
    setLogoFile(null);
    setLogoPreview('');
    setRemoveLogo(false);
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a);
    setForm({
      airline_name: a.airline_name,
      airline_code: a.airline_code || '',
      color_hex: (a.color_hex || '#0284C7').toUpperCase(),
      is_active: a.is_active,
    });
    setLogoFile(null);
    setLogoPreview(a.logo_path || '');
    setRemoveLogo(false);
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setRemoveLogo(false);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('airline_name', form.airline_name.trim());
      fd.append('airline_code', form.airline_code.trim().toUpperCase());
      fd.append('color_hex', form.color_hex || '#0284C7');
      fd.append('is_active', String(form.is_active));
      if (removeLogo) {
        fd.append('remove_logo', '1');
      }
      if (logoFile) {
        fd.append('logo', logoFile);
      }

      const res = editing
        ? await adminApi.updateAirline(editing.id, fd, true)
        : await adminApi.createAirline(fd, true);

      showToast(res.message);
      setModalOpen(false);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Airlines</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage airlines, badge colors, and airline logos displayed on both public and admin views.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 py-2.5 text-sm font-bold text-white shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Airline</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {airlines.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <AirlineBadge
                  name={a.airline_name}
                  code={a.airline_code}
                  color={a.color_hex}
                  logo={a.logo_path}
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {a.airline_name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span>{a.airline_code || '—'}</span>
                    <span>•</span>
                    <span>{a.fare_count} fares</span>
                    {!a.is_active && (
                      <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.2 text-[10px] font-bold">
                        Inactive
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(a)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  title="Edit airline"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(a)}
                  className="rounded-lg border border-red-200 dark:border-red-900/60 p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                  title="Delete airline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Airline Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Airline' : 'Add Airline'}
        subtitle="Upload an airline logo or customize its badge color."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Airline Name *
              </label>
              <input
                type="text"
                required
                value={form.airline_name}
                onChange={(e) => setForm((p) => ({ ...p, airline_name: e.target.value }))}
                placeholder="e.g. Air India Express"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                IATA Code
              </label>
              <input
                type="text"
                maxLength={5}
                value={form.airline_code}
                onChange={(e) => setForm((p) => ({ ...p, airline_code: e.target.value.toUpperCase() }))}
                placeholder="e.g. IX"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                value={form.is_active}
                onChange={(e) => setForm((p) => ({ ...p, is_active: Number(e.target.value) }))}
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              >
                <option value={1}>Active (Show fares)</option>
                <option value={0}>Inactive (Hide fares)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Badge Fallback Color
              </label>
              <div className="flex items-center gap-2 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3">
                <input
                  type="color"
                  value={form.color_hex}
                  onChange={(e) => setForm((p) => ({ ...p, color_hex: e.target.value.toUpperCase() }))}
                  className="h-7 w-10 cursor-pointer border-0 bg-transparent"
                />
                <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
                  {form.color_hex}
                </span>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Airline Logo (Optional)
              </label>
              <div className="flex items-center gap-3">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Preview"
                    className="h-12 w-12 rounded-xl object-contain bg-white border border-slate-200 dark:border-slate-700 p-1"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400">
                    <Upload className="h-5 w-5" />
                  </div>
                )}
                <div className="flex-1 space-y-1.5">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-50 dark:file:bg-amber-950 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-orange-700 dark:file:text-amber-300 hover:file:bg-amber-100 cursor-pointer"
                  />
                  {logoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoFile(null);
                        setLogoPreview('');
                        setRemoveLogo(true);
                      }}
                      className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      Remove logo
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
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
              {saving ? 'Saving...' : editing ? 'Update Airline' : 'Save Airline'}
            </button>
          </div>
        </form>
      </Modal>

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
