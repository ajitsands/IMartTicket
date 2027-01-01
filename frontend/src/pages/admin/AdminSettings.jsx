import React, { useEffect, useState } from 'react';
import {
  Building2,
  Clock,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
  Save,
  Share2,
} from 'lucide-react';
import { adminApi } from '../../services/api';

const DEFAULT_FORM = {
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
};

export default function AdminSettings({ showToast }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((res) => {
        if (res.data) {
          setForm((prev) => ({ ...prev, ...res.data }));
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const cleanWaDigits = (form.whatsapp_booking_number || '').replace(/\D+/g, '');

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.updateSettings({
        ...form,
        whatsapp_booking_number: cleanWaDigits,
      });
      if (res.data) {
        setForm((prev) => ({ ...prev, ...res.data }));
      }
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          Settings
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Update booking WhatsApp, emergency support, fare update timings, company details, and social media links displayed on the public page.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Booking & Support */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <MessageCircle className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Booking &amp; Emergency Contact
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Used by the <strong>Book Now</strong> button and contact section on the public link.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Booking &amp; Enquiry WhatsApp *
              </label>
              <input
                type="text"
                required
                disabled={loading}
                value={form.whatsapp_booking_number}
                onChange={(e) => update('whatsapp_booking_number', e.target.value)}
                placeholder="918590260420"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-amber-500 disabled:opacity-60"
              />
              <a
                href={`https://wa.me/${cleanWaDigits || '918590260420'}?text=${encodeURIComponent('Hi, testing iMart Flight Booking WhatsApp link.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <span>Test wa.me/{cleanWaDigits || '918590260420'}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Emergency Support Phone
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  disabled={loading}
                  value={form.emergency_support_phone}
                  onChange={(e) => update('emergency_support_phone', e.target.value)}
                  placeholder="+919895491290"
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 text-sm font-mono font-semibold text-slate-900 dark:text-white outline-none focus:border-amber-500 disabled:opacity-60"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Fare Update Time */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/60 text-orange-600 dark:text-amber-400">
              <Clock className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Fare Update Time
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Displayed on the public page so customers know when fares are updated.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                MON – SAT
              </label>
              <input
                type="text"
                disabled={loading}
                value={form.fare_update_mon_sat}
                onChange={(e) => update('fare_update_mon_sat', e.target.value)}
                placeholder="10 AM - 8 PM"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                SUN
              </label>
              <input
                type="text"
                disabled={loading}
                value={form.fare_update_sun}
                onChange={(e) => update('fare_update_sun', e.target.value)}
                placeholder="10 AM - 5 PM"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 disabled:opacity-60"
              />
            </div>
          </div>
        </section>

        {/* Company Details */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <Building2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Company Details
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Shown in the footer/contact section of the public link.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Company Name
              </label>
              <input
                type="text"
                disabled={loading}
                value={form.company_name}
                onChange={(e) => update('company_name', e.target.value)}
                placeholder="I MART TOURS & TRAVELS"
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-semibold text-slate-900 dark:text-white outline-none focus:border-amber-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Address
              </label>
              <textarea
                rows={2}
                disabled={loading}
                value={form.company_address}
                onChange={(e) => update('company_address', e.target.value)}
                placeholder="Office address..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  disabled={loading}
                  value={form.company_email}
                  onChange={(e) => update('company_email', e.target.value)}
                  placeholder="imart.travels@gmail.com"
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 disabled:opacity-60"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Social Media Links */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
              <Share2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Social Media Links
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Displayed as clickable icons on the public page.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Instagram URL
              </label>
              <input
                type="url"
                disabled={loading}
                value={form.instagram_url}
                onChange={(e) => update('instagram_url', e.target.value)}
                placeholder="https://www.instagram.com/..."
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Facebook URL
              </label>
              <input
                type="url"
                disabled={loading}
                value={form.facebook_url}
                onChange={(e) => update('facebook_url', e.target.value)}
                placeholder="https://www.facebook.com/..."
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 disabled:opacity-60"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || loading}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-60 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save All Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
