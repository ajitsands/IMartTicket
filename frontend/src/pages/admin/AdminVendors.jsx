import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  IndianRupee,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { formatPrice } from '../../utils/format';
import Modal from '../../components/Modal';
import ConfirmModal from '../../components/ConfirmModal';

const COLOR_PRESETS = [
  '#0284C7',
  '#7C3AED',
  '#059669',
  '#EA580C',
  '#DC2626',
  '#DB2777',
  '#0D9488',
  '#CA8A04',
  '#4F46E5',
  '#475569',
];

const emptyVendor = {
  vendor_name: '',
  vendor_code: '',
  mobile: '',
  color_hex: '#0284C7',
  margin_amount: '0',
  details: '',
  logo_url: '',
  is_active: 1,
};

export default function AdminVendors({ showToast }) {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyVendor);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [removeLogo, setRemoveLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadVendors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getVendors(search.trim());
      setVendors(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    const t = setTimeout(loadVendors, search ? 200 : 0);
    return () => clearTimeout(t);
  }, [loadVendors, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyVendor);
    setLogoFile(null);
    setLogoPreview('');
    setRemoveLogo(false);
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      vendor_name: v.vendor_name,
      vendor_code: v.vendor_code,
      mobile: v.mobile,
      color_hex: (v.color_hex || '#6366F1').toUpperCase(),
      margin_amount: String(v.margin_amount),
      details: v.details || '',
      logo_url: v.logo_path && !v.logo_path.startsWith('/uploads/') ? v.logo_path : '',
      is_active: v.is_active,
    });
    setLogoFile(null);
    setLogoPreview(v.logo_path || '');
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
      fd.append('vendor_name', form.vendor_name.trim());
      fd.append('vendor_code', form.vendor_code.trim().toUpperCase());
      fd.append('mobile', form.mobile.trim());
      fd.append('color_hex', (form.color_hex || '#6366F1').toUpperCase());
      fd.append('margin_amount', form.margin_amount === '' ? '0' : form.margin_amount);
      fd.append('details', form.details.trim());
      fd.append('is_active', String(form.is_active));
      if (form.logo_url.trim()) {
        fd.append('logo_url', form.logo_url.trim());
      }
      if (removeLogo) {
        fd.append('remove_logo', '1');
      }
      if (logoFile) {
        fd.append('logo', logoFile);
      }

      const res = editing
        ? await adminApi.updateVendor(editing.id, fd, true)
        : await adminApi.createVendor(fd, true);

      showToast(res.message);
      setModalOpen(false);
      loadVendors();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (v) => {
    setDeleteTarget(v);
  };

  const confirmDeleteVendor = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await adminApi.deleteVendor(deleteTarget.id);
      showToast(res.message);
      setDeleteTarget(null);
      loadVendors();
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
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Vendors &amp; Margins
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Vendor info is <strong>never shown</strong> to public users. Updating a vendor&apos;s margin immediately updates their displayed ticket prices.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 py-2.5 text-sm font-bold text-white shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Vendor</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search vendor name, code or mobile..."
          className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vendors.map((v) => (
            <div
              key={v.id}
              style={{ borderLeftColor: v.color_hex || '#6366f1', borderLeftWidth: '4px' }}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {v.logo_path ? (
                      <img
                        src={v.logo_path}
                        alt={v.vendor_name}
                        className="h-12 w-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm shrink-0">
                        <Building2 className="h-6 w-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {v.vendor_name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: v.color_hex || '#6366f1' }}
                        >
                          {v.vendor_code}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {(v.color_hex || '#6366f1').toUpperCase()}
                        </span>
                        {v.is_active ? (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-1.5 py-0.5 rounded">
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded">
                            Inactive
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-semibold">{v.mobile}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <IndianRupee className="h-3.5 w-3.5 text-sky-500" />
                    <span>
                      Margin Added:{' '}
                      <strong className="text-sky-600 dark:text-sky-400">
                        +{formatPrice(v.margin_amount)}
                      </strong>{' '}
                      per ticket
                    </span>
                  </div>
                  {v.details && (
                    <p className="text-slate-500 dark:text-slate-400 pt-1">{v.details}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-medium text-slate-400">
                  {v.fare_count || 0} fare{v.fare_count === 1 ? '' : 's'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(v)}
                    className="rounded-lg border border-red-200 dark:border-red-900/60 p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                    title="Delete vendor"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Vendor' : 'Add New Vendor'}
        subtitle="Name, Vendor Code, and Mobile Number are compulsory."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Vendor Name *
              </label>
              <input
                type="text"
                required
                value={form.vendor_name}
                onChange={(e) => setForm((p) => ({ ...p, vendor_name: e.target.value }))}
                placeholder="e.g. SkyLine Travels"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Vendor Code *
              </label>
              <input
                type="text"
                required
                value={form.vendor_code}
                onChange={(e) => setForm((p) => ({ ...p, vendor_code: e.target.value.toUpperCase() }))}
                placeholder="e.g. VND-004"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Mobile Number *
              </label>
              <input
                type="text"
                required
                value={form.mobile}
                onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
                placeholder="e.g. 9847011223"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ticket Margin Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.margin_amount}
                onChange={(e) => setForm((p) => ({ ...p, margin_amount: e.target.value }))}
                placeholder="e.g. 300"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-bold text-sky-600 dark:text-sky-400 outline-none focus:border-amber-500"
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
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Vendor Color Code (Admin View Only)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="color"
                  value={form.color_hex}
                  onChange={(e) => setForm((p) => ({ ...p, color_hex: e.target.value.toUpperCase() }))}
                  className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-0.5"
                />
                <input
                  type="text"
                  value={form.color_hex}
                  onChange={(e) => setForm((p) => ({ ...p, color_hex: e.target.value.toUpperCase() }))}
                  maxLength={7}
                  placeholder="#0284C7"
                  className="h-9 w-28 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-mono font-semibold text-slate-900 dark:text-white outline-none focus:border-amber-500"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, color_hex: hex }))}
                      title={hex}
                      className={`h-6 w-6 rounded-full cursor-pointer transition-transform hover:scale-110 ${
                        form.color_hex.toUpperCase() === hex
                          ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900'
                          : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Vendor Logo (Optional)
              </label>
              <div className="flex items-center gap-3">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Preview"
                    className="h-12 w-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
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
                    className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-50 dark:file:bg-sky-950 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-700 dark:file:text-sky-300 hover:file:bg-sky-100 cursor-pointer"
                  />
                  {logoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoFile(null);
                        setLogoPreview('');
                        setRemoveLogo(true);
                        setForm((p) => ({ ...p, logo_url: '' }));
                      }}
                      className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      Remove logo
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Additional Details (Optional)
              </label>
              <textarea
                rows={2}
                value={form.details}
                onChange={(e) => setForm((p) => ({ ...p, details: e.target.value }))}
                placeholder="WhatsApp group name, contact person, payment terms..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
            Example: Ticket price <strong>₹10,000</strong> + margin{' '}
            <strong>₹{form.margin_amount || 0}</strong> = User sees{' '}
            <strong className="text-sky-600 dark:text-sky-400">
              {formatPrice(10000 + Number(form.margin_amount || 0))}
            </strong>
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
              {saving ? 'Saving...' : editing ? 'Update Vendor' : 'Save Vendor'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteVendor}
        title="Delete Vendor"
        message={deleteTarget ? `Are you sure you want to delete vendor "${deleteTarget.vendor_name}" (${deleteTarget.vendor_code})?` : ''}
        confirmText="Delete Vendor"
        loading={deleting}
      />
    </div>
  );
}
