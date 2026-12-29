import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import Modal from '../../components/Modal';
import { adminApi } from '../../services/api';
import { formatDisplayDate, formatPrice } from '../../utils/format';
import {
  getDefaultCalendarYearMonth,
  isCalendarFormat,
  parseWhatsAppFares,
} from '../../utils/whatsappParser';

export default function BulkImportModal({ open, onClose, vendors, onImported, showToast }) {
  const defaultYM = getDefaultCalendarYearMonth();
  const [vendorId, setVendorId] = useState('');
  const [rawText, setRawText] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(
    `${defaultYM.year}-${String(defaultYM.month).padStart(2, '0')}`
  );
  const [rows, setRows] = useState([]);
  const [existingFares, setExistingFares] = useState([]);
  const [parsedOnce, setParsedOnce] = useState(false);
  const [importing, setImporting] = useState(false);

  const selectedVendor = useMemo(
    () => vendors.find((v) => String(v.id) === String(vendorId)) || null,
    [vendors, vendorId]
  );

  const selectedCount = useMemo(
    () => rows.filter((r) => r.selected).length,
    [rows]
  );

  const handleClose = () => {
    if (importing) return;
    setVendorId('');
    setRawText('');
    setRows([]);
    setParsedOnce(false);
    onClose();
  };

  const calendarDetected = useMemo(() => isCalendarFormat(rawText), [rawText]);

  const handleParse = async (overrideYM = null) => {
    const ym = overrideYM || calendarMonth;
    const [cy, cm] = ym.split('-').map(Number);
    const parsed = parseWhatsAppFares(rawText, {
      calendarYear: cy,
      calendarMonth: cm,
    });
    // Load existing fares from DB to detect duplicates (same date + sector + airline + flight/timing)
    let dbFares = existingFares;
    try {
      const res = await adminApi.getFares({});
      dbFares = res.data || [];
      setExistingFares(dbFares);
    } catch {
      // proceed with in-message duplicate check even if fetch fails
    }

    // Only flag as duplicate if it belongs to the SAME vendor (different vendors are allowed)
    const makeDupKey = (vId, originCode, destCode, travelDate, airlineCode, flightNo, depTime) => {
      const sec = `${(originCode || '').toUpperCase()}-${(destCode || '').toUpperCase()}`;
      const fl = (flightNo || '').toUpperCase().replace(/[\s\-]/g, '');
      const tm = (depTime || '').toUpperCase().replace(/\s+/g, '');
      return `${vId || ''}|${sec}|${travelDate}|${(airlineCode || '').toUpperCase()}|${fl}|${tm}`;
    };

    const dbMap = new Map();
    dbFares.forEach((f) => {
      const k = makeDupKey(f.vendor_id, f.origin_code, f.destination_code, f.travel_date, f.airline_code, f.flight_number, f.departure_time);
      if (!dbMap.has(k)) dbMap.set(k, f);
    });

    const seenInMsg = new Set();
    const annotated = parsed.map((r) => {
      const k = makeDupKey(vendorId, r.origin_code, r.destination_code, r.travel_date, r.airline_code, r.flight_number, r.departure_time);
      const dbMatch = vendorId ? dbMap.get(k) : null;
      let duplicate_reason = '';
      if (seenInMsg.has(k)) {
        duplicate_reason = 'Duplicate in message';
      } else if (dbMatch) {
        duplicate_reason = `Exists for same vendor (${formatPrice(dbMatch.base_price, dbMatch.currency)})`;
      }
      seenInMsg.add(k);
      return {
        ...r,
        duplicate_reason,
      };
    });

    const dupCount = annotated.filter((r) => r.duplicate_reason).length;
    setRows(annotated);
    setParsedOnce(true);
    if (annotated.length === 0) {
      showToast('Could not detect any fares. Check the pasted message format.', 'error');
    } else if (dupCount > 0) {
      showToast(`Detected ${annotated.length} fares (${dupCount} duplicate${dupCount === 1 ? '' : 's'} highlighted).`);
    } else {
      showToast(`Detected ${annotated.length} flight fare${annotated.length === 1 ? '' : 's'}. Review and click Import.`);
    }
  };

  const duplicateCount = useMemo(
    () => rows.filter((r) => r.duplicate_reason).length,
    [rows]
  );

  const uncheckDuplicates = () => {
    setRows((prev) => prev.map((r) => (r.duplicate_reason ? { ...r, selected: false } : r)));
  };

  const updateRow = (key, field, value) => {
    setRows((prev) =>
      prev.map((r) => (r._key === key ? { ...r, [field]: value } : r))
    );
  };

  const removeRow = (key) => {
    setRows((prev) => prev.filter((r) => r._key !== key));
  };

  const toggleAll = (checked) => {
    setRows((prev) => prev.map((r) => ({ ...r, selected: checked })));
  };

  const handleImport = async () => {
    if (!vendorId) {
      showToast('Please select a vendor first.', 'error');
      return;
    }
    const chosen = rows.filter((r) => r.selected);
    if (chosen.length === 0) {
      showToast('Please select at least one fare row to import.', 'error');
      return;
    }

    setImporting(true);
    try {
      const payload = {
        vendor_id: Number(vendorId),
        fares: chosen.map((r) => ({
          origin_code: r.origin_code,
          destination_code: r.destination_code,
          origin: r.origin,
          destination: r.destination,
          airline_code: r.airline_code,
          airline_name: r.airline_name,
          airline_color: r.airline_color,
          travel_date: r.travel_date,
          flight_number: r.flight_number,
          departure_time: r.departure_time || '',
          base_price: Number(r.base_price),
          currency: r.currency || 'INR',
          seats_info: r.seats_info,
          notes: r.notes,
        })),
      };
      const res = await adminApi.bulkImportFares(payload);
      showToast(res.message);
      setVendorId('');
      setRawText('');
      setRows([]);
      setParsedOnce(false);
      onImported();
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  const margin = Number(selectedVendor?.margin_amount || 0);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Bulk Import from WhatsApp"
      subtitle="Select a vendor, paste their WhatsApp price message, preview, and import all fares in one click."
      maxWidth="max-w-5xl"
    >
      <div className="space-y-4">
        {/* Step 1: Select Vendor */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              1. Select Vendor *
            </label>
            <select
              value={vendorId}
              onChange={(e) => setVendorId(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500"
            >
              <option value="">Choose vendor...</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.vendor_name} ({v.vendor_code}) — Margin: +{formatPrice(v.margin_amount)}
                </option>
              ))}
            </select>
          </div>

          {selectedVendor && (
            <div
              className="flex items-center gap-3 rounded-xl border px-3.5 py-2 text-xs self-end h-10"
              style={{
                borderColor: `${selectedVendor.color_hex || '#6366f1'}66`,
                backgroundColor: `${selectedVendor.color_hex || '#6366f1'}14`,
              }}
            >
              <span
                className="h-3 w-3 rounded-full shrink-0"
                style={{ backgroundColor: selectedVendor.color_hex || '#6366f1' }}
              />
              <span className="font-bold text-slate-900 dark:text-white truncate">
                {selectedVendor.vendor_name}
              </span>
              <span className="ml-auto font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                Margin +{formatPrice(selectedVendor.margin_amount)}
              </span>
            </div>
          )}
        </div>

        {/* Step 2: Paste WhatsApp text */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <ClipboardPaste className="h-3.5 w-3.5 text-orange-500" />
              <span>2. Paste WhatsApp Message</span>
            </label>
            {rawText && (
              <button
                type="button"
                onClick={() => {
                  setRawText('');
                  setRows([]);
                  setParsedOnce(false);
                }}
                className="text-[11px] font-semibold text-slate-500 hover:text-red-600 cursor-pointer"
              >
                Clear Text
              </button>
            )}
          </div>
          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={`Paste vendor WhatsApp message here, e.g.:\n\nDXB CCJ - (30+7 KG)\n31 DEC : 19200/- (IX 390)\n--------------------------\nCOK ➜ DMM - SV775\n31 Dec - 36500\n01 Jan - 37500`}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-amber-500 focus:bg-white dark:focus:bg-slate-800"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {calendarDetected ? (
                <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 text-[11px] font-semibold text-orange-800 dark:text-amber-200">
                  <span>Calendar Month:</span>
                  <input
                    type="month"
                    value={calendarMonth}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        setCalendarMonth(val);
                        if (parsedOnce) handleParse(val);
                      }
                    }}
                    className="rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-[11px] font-bold text-slate-900 dark:text-white outline-none"
                  />
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Supports WhatsApp lists &amp; monthly calendar copy-paste (<code>Mon Tue Wed...</code>). Missing sectors/airlines are auto-created.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => handleParse()}
              disabled={!rawText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 disabled:opacity-50 px-4 py-2 text-xs font-bold text-white dark:text-slate-950 transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Parse &amp; Preview</span>
            </button>
          </div>
        </div>

        {/* Step 3: Preview Table */}
        {parsedOnce && rows.length === 0 && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              No fares could be recognized. Make sure each sector starts with two 3-letter airport codes (like <code>DXB CCJ</code> or <code>COK ➜ DMM</code>) followed by date &amp; price lines.
            </span>
          </div>
        )}

        {rows.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>
                  3. Preview &amp; Edit ({selectedCount} of {rows.length} selected)
                </span>
                {duplicateCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-950/70 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    {duplicateCount} Duplicate{duplicateCount === 1 ? '' : 's'} Found
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {duplicateCount > 0 && (
                  <button
                    type="button"
                    onClick={uncheckDuplicates}
                    className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
                  >
                    Uncheck Duplicates
                  </button>
                )}
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Edit any cell before importing
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto max-h-[320px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-2.5 py-2 w-8">
                      <input
                        type="checkbox"
                        checked={selectedCount === rows.length && rows.length > 0}
                        onChange={(e) => toggleAll(e.target.checked)}
                        className="rounded cursor-pointer"
                      />
                    </th>
                    <th className="px-2.5 py-2">Sector</th>
                    <th className="px-2.5 py-2">Date</th>
                    <th className="px-2.5 py-2">Airline / Flight</th>
                    <th className="px-2.5 py-2 text-right">Base Price</th>
                    <th className="px-2.5 py-2 text-right">Display Price</th>
                    <th className="px-2.5 py-2">Seats / Note</th>
                    <th className="px-2.5 py-2 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((r) => {
                    const displayPrice = Number(r.base_price || 0) + margin;
                    return (
                      <tr
                        key={r._key}
                        className={
                          !r.selected
                            ? 'bg-slate-50 dark:bg-slate-900/40 opacity-50'
                            : r.duplicate_reason
                            ? 'bg-rose-50/70 dark:bg-rose-950/30'
                            : 'bg-white dark:bg-slate-900'
                        }
                      >
                        <td className="px-2.5 py-2">
                          <input
                            type="checkbox"
                            checked={r.selected}
                            onChange={(e) => updateRow(r._key, 'selected', e.target.checked)}
                            className="rounded cursor-pointer"
                          />
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <div className="flex items-center gap-1 font-bold text-slate-900 dark:text-white">
                            <span>{r.origin_code}</span>
                            <ArrowRight className="h-3 w-3 text-orange-500" />
                            <span>{r.destination_code}</span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {r.origin} → {r.destination}
                          </div>
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <input
                            type="date"
                            value={r.travel_date}
                            onChange={(e) => updateRow(r._key, 'travel_date', e.target.value)}
                            className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5 text-[11px] font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500"
                          />
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {formatDisplayDate(r.travel_date)}
                          </div>
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {r.airline_name}
                          </div>
                          <input
                            type="text"
                            value={r.flight_number}
                            onChange={(e) => updateRow(r._key, 'flight_number', e.target.value.toUpperCase())}
                            placeholder="Flight No"
                            className="mt-0.5 h-6 w-20 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-1.5 text-[10px] font-mono text-slate-900 dark:text-white outline-none focus:border-amber-500"
                          />
                          {r.departure_time && (
                            <div className="text-[10px] font-medium text-sky-600 dark:text-sky-400 mt-0.5">
                              {r.departure_time}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-right whitespace-nowrap">
                          <input
                            type="number"
                            value={r.base_price}
                            onChange={(e) => updateRow(r._key, 'base_price', e.target.value)}
                            className="h-7 w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-right text-[11px] font-bold text-slate-900 dark:text-white outline-none focus:border-amber-500"
                          />
                        </td>
                        <td className="px-2.5 py-2 text-right whitespace-nowrap font-extrabold text-emerald-600 dark:text-emerald-400">
                          {formatPrice(displayPrice)}
                          {margin > 0 && (
                            <div className="text-[10px] font-medium text-slate-400">
                              +{formatPrice(margin)}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-2 min-w-[140px]">
                          {r.duplicate_reason && (
                            <span className="inline-block rounded bg-rose-100 dark:bg-rose-900/60 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-200 mr-1 mb-0.5">
                              ⚠ {r.duplicate_reason}
                            </span>
                          )}
                          {r.seats_info && (
                            <span className="inline-block rounded bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold text-orange-700 dark:text-amber-300 mr-1">
                              {r.seats_info}
                            </span>
                          )}
                          {r.notes && (
                            <div className="text-[10px] text-slate-400 truncate max-w-[180px]" title={r.notes}>
                              {r.notes}
                            </div>
                          )}
                        </td>
                        <td className="px-2.5 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => removeRow(r._key)}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Remove row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importing || selectedCount === 0 || !vendorId}
            onClick={handleImport}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 px-5 py-2 text-sm font-bold text-white shadow-sm cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>
              {importing
                ? 'Importing...'
                : `Import ${selectedCount} Fare${selectedCount === 1 ? '' : 's'}`}
            </span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
