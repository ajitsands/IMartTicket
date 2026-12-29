import React, { useEffect, useState } from 'react';
import { ExternalLink, MessageCircle, Save } from 'lucide-react';
import { adminApi } from '../../services/api';

export default function AdminSettings({ showToast }) {
  const [waNumber, setWaNumber] = useState('919895491290');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((res) => {
        if (res.data?.whatsapp_booking_number) {
          setWaNumber(res.data.whatsapp_booking_number);
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const cleanDigits = waNumber.replace(/\D+/g, '');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.updateSettings({
        whatsapp_booking_number: cleanDigits,
      });
      setWaNumber(res.data.whatsapp_booking_number);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          Settings
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configure the WhatsApp number used when customers click <strong>Book Now</strong> on the public link.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              WhatsApp Booking Number
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Include country code without spaces or <code>+</code> sign (example: <code>919895491290</code>).
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            WhatsApp Number (with Country Code) *
          </label>
          <input
            type="text"
            required
            disabled={loading}
            value={waNumber}
            onChange={(e) => setWaNumber(e.target.value)}
            placeholder="919895491290"
            className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60"
          />
          <p className="mt-1.5 text-[11px] text-slate-400">
            Booking messages will open: <span className="font-mono">https://wa.me/{cleanDigits || '919895491290'}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <a
            href={`https://wa.me/${cleanDigits || '919895491290'}?text=${encodeURIComponent('Hi, testing iMart Flight Booking WhatsApp link.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Test WhatsApp Link</span>
          </a>

          <button
            type="submit"
            disabled={saving || loading}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
