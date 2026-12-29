export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatWeekday(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', { weekday: 'short' });
}

export function formatPrice(amount, currency = 'INR') {
  const num = Number(amount || 0);
  if (currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    }).format(num);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatTimeAgo(sqlDateTime) {
  if (!sqlDateTime) return '';
  const normalized = sqlDateTime.replace(' ', 'T');
  const dt = new Date(normalized);
  if (Number.isNaN(dt.getTime())) return '';
  const diffSec = Math.floor((Date.now() - dt.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

/**
 * Formats a single flight fare for WhatsApp sharing.
 * PRIVACY: Never includes vendor details, base price, or margin.
 */
export function formatFareForWhatsApp(fare, { includeSeats = false } = {}) {
  const sector = `${fare.origin}${fare.origin_code ? ` (${fare.origin_code})` : ''} → ${fare.destination}${fare.destination_code ? ` (${fare.destination_code})` : ''}`;
  const lines = [
    `✈️ *${sector}*`,
    `📅 Date: ${formatDisplayDate(fare.travel_date)}`,
    `🛫 Airline: ${fare.airline_name}${fare.flight_number ? ` (${fare.flight_number})` : ''}`,
  ];
  if (fare.departure_time) {
    lines.push(`🕒 Departure: ${fare.departure_time}`);
  }
  lines.push(`💰 *Price: ${formatPrice(fare.display_price, fare.currency)}*`);
  if (includeSeats && fare.seats_info) {
    lines.push(`🪑 Availability: ${fare.seats_info}`);
  }
  return lines.join('\n');
}

/**
 * Formats a list of flight fares as a WhatsApp broadcast message.
 * PRIVACY: Never includes vendor details, base price, or margin.
 */
export function formatFaresListForWhatsApp(fares, title = 'iMart Available Flight Fares') {
  if (!fares || fares.length === 0) return '';
  const header = `*${title}*\n${'─'.repeat(24)}`;
  const body = fares.map((f, idx) => `${idx + 1}. ${formatFareForWhatsApp(f)}`).join('\n\n');
  const footer = `${'─'.repeat(24)}\n_Subject to seat availability at booking._`;
  return `${header}\n\n${body}\n\n${footer}`;
}

export async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}

