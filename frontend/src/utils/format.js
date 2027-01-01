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

const COUNTRY_BY_CODE = {
  // India
  COK: 'INDIA', CCJ: 'INDIA', CNN: 'INDIA', TRV: 'INDIA', TRZ: 'INDIA',
  IXE: 'INDIA', BOM: 'INDIA', DEL: 'INDIA', BLR: 'INDIA', MAA: 'INDIA', HYD: 'INDIA',
  // UAE
  DXB: 'UAE', AUH: 'UAE', SHJ: 'UAE', AAN: 'UAE', RKT: 'UAE',
  // Saudi
  JED: 'SAUDI', RUH: 'SAUDI', DMM: 'SAUDI', MED: 'SAUDI',
  // Qatar
  DOH: 'QATAR',
  // Bahrain
  BAH: 'BAHRAIN',
  // Oman
  MCT: 'OMAN', SLL: 'OMAN',
  // Kuwait
  KWI: 'KUWAIT',
};

const REGION_ORDER = [
  'INDIA-UAE',
  'INDIA-SAUDI',
  'INDIA-QATAR',
  'INDIA-BAHRAIN',
  'INDIA-OMAN',
  'INDIA-KUWAIT',
  'UAE-INDIA',
  'SAUDI-INDIA',
  'QATAR-INDIA',
  'BAHRAIN-INDIA',
  'OMAN-INDIA',
  'KUWAIT-INDIA',
  'DOMESTIC',
];

export function getSectorRegion(fare) {
  const o = (fare.origin_code || '').toUpperCase();
  const d = (fare.destination_code || '').toUpperCase();
  const c1 = COUNTRY_BY_CODE[o] || '';
  const c2 = COUNTRY_BY_CODE[d] || '';
  if (c1 && c2) {
    if (c1 === c2) return c1 === 'INDIA' ? 'DOMESTIC' : `${c1}-${c2}`;
    return `${c1}-${c2}`;
  }
  return 'OTHER SECTORS';
}

export function extractShortBaggage(text) {
  if (!text) return '';
  const m1 = String(text).match(/(\d+\s*\+\s*\d+\s*(?:KG)?|\d+\s*(?:x|\*)\s*\d+\s*KG|\d+\s*KG|\d+\s*PC)/i);
  if (!m1) return '';
  return m1[1].toUpperCase().replace(/\s+/g, '');
}

/**
 * Groups fares into:
 * Region (e.g. INDIA-UAE) -> Sector (e.g. KOZHIKODE - DUBAI) -> Flight (e.g. IX-391) -> Entries[]
 */
export function groupFaresByRegionSectorFlight(fares = []) {
  const regionMap = new Map();

  for (const fare of fares) {
    const region = getSectorRegion(fare);
    if (!regionMap.has(region)) {
      regionMap.set(region, { region, sectors: new Map() });
    }
    const rObj = regionMap.get(region);

    const sectorKey = `${(fare.origin || fare.origin_code || '').toUpperCase()}|${(fare.destination || fare.destination_code || '').toUpperCase()}`;
    if (!rObj.sectors.has(sectorKey)) {
      rObj.sectors.set(sectorKey, {
        sectorKey,
        origin: fare.origin || fare.origin_code || '',
        destination: fare.destination || fare.destination_code || '',
        origin_code: fare.origin_code || '',
        destination_code: fare.destination_code || '',
        flights: new Map(),
      });
    }
    const sObj = rObj.sectors.get(sectorKey);

    const flightLabel = (fare.flight_number || fare.airline_code || fare.airline_name || 'FLIGHT').toUpperCase();
    if (!sObj.flights.has(flightLabel)) {
      sObj.flights.set(flightLabel, {
        flightLabel,
        airline_name: fare.airline_name || '',
        airline_code: fare.airline_code || '',
        airline_logo: fare.airline_logo || '',
        color_hex: fare.color_hex || '#0284c7',
        baggage: '',
        fares: [],
      });
    }
    const flObj = sObj.flights.get(flightLabel);
    if (!flObj.baggage) {
      flObj.baggage = extractShortBaggage(fare.description || fare.notes || '');
    }
    flObj.fares.push(fare);
  }

  const regions = Array.from(regionMap.values()).map((r) => ({
    region: r.region,
    sectors: Array.from(r.sectors.values()).map((s) => ({
      ...s,
      flights: Array.from(s.flights.values()).map((fl) => ({
        ...fl,
        fares: [...fl.fares].sort(
          (a, b) => a.travel_date.localeCompare(b.travel_date) || Number(a.display_price) - Number(b.display_price)
        ),
      })),
    })),
  }));

  regions.sort((a, b) => {
    const ia = REGION_ORDER.indexOf(a.region);
    const ib = REGION_ORDER.indexOf(b.region);
    if (ia === -1 && ib === -1) return a.region.localeCompare(b.region);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  return regions;
}

/**
 * Keeps ONLY the single lowest price per travel_date within a flight,
 * then compresses dates within the same month that share the exact same price:
 * e.g. [08 Jan 28300, 09 Jan 28300, 10 Jan 28300] -> "08,09,10 Jan - 28300"
 */
function formatCompressedDatePriceLines(fares) {
  // Step 1: Deduplicate by travel_date, keeping only the single lowest display_price
  const lowestByDate = new Map();
  for (const f of fares) {
    const price = Math.round(Number(f.display_price || 0));
    const existing = lowestByDate.get(f.travel_date);
    if (!existing || price < existing.price) {
      lowestByDate.set(f.travel_date, { travel_date: f.travel_date, price });
    }
  }

  // Step 2: Compress dates in the same month sharing the same lowest price
  const buckets = new Map();
  for (const { travel_date, price } of lowestByDate.values()) {
    const [y, m, d] = travel_date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const mon = dt.toLocaleDateString('en-GB', { month: 'short' });
    const key = `${y}-${m}|${mon}|${price}`;
    if (!buckets.has(key)) {
      buckets.set(key, { sortDate: travel_date, mon, price, days: [] });
    }
    const dayStr = String(d).padStart(2, '0');
    const b = buckets.get(key);
    if (!b.days.includes(dayStr)) {
      b.days.push(dayStr);
    }
  }

  return Array.from(buckets.values())
    .sort((a, b) => a.sortDate.localeCompare(b.sortDate))
    .map((b) => {
      b.days.sort((x, y) => Number(x) - Number(y));
      return `${b.days.join(',')} ${b.mon} - ${b.price}`;
    });
}

/**
 * Formats a list of flight fares as a grouped WhatsApp message:
 *
 * I MART SPECIAL FARE UPDATED
 * DD/MM/YYYY
 * ✈️✈️✈️✈️✈️✈️
 *
 * ✨INDIA-UAE✨
 *
 * ✈️KOZHIKODE - DUBAI (IX-391) 🎒30KG
 * 01 Jan - 36800
 * 08,09,10 Jan - 28300
 *
 * PRIVACY: Never includes vendor details, base price, or margin.
 */
export function formatFaresListForWhatsApp(fares, title = 'I MART SPECIAL FARE UPDATED') {
  if (!fares || fares.length === 0) return '';

  // Step 0: Keep ONLY the single lowest price per (travel_date + sector + airline)
  // so the same airline never appears twice on the same date in WhatsApp output.
  const lowestPerSectorAirlineDate = new Map();
  for (const f of fares) {
    const oKey = (f.origin || f.origin_code || '').toUpperCase();
    const dKey = (f.destination || f.destination_code || '').toUpperCase();
    const aKey = (f.airline_code || f.airline_name || '').toUpperCase();
    const key = `${f.travel_date}|${oKey}|${dKey}|${aKey}`;
    const price = Number(f.display_price || 0);
    const existing = lowestPerSectorAirlineDate.get(key);
    if (!existing || price < Number(existing.display_price || 0)) {
      lowestPerSectorAirlineDate.set(key, f);
    }
  }
  const dedupedFares = Array.from(lowestPerSectorAirlineDate.values());

  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();

  const regions = groupFaresByRegionSectorFlight(dedupedFares);
  const out = [
    title && title.toUpperCase().includes('I MART') ? title.toUpperCase() : 'I MART SPECIAL FARE UPDATED',
    `${dd}/${mm}/${yyyy}`,
    '✈️✈️✈️✈️✈️✈️',
  ];

  for (const r of regions) {
    out.push('');
    out.push(`✨${r.region}✨`);

    for (const s of r.sectors) {
      s.flights.forEach((fl, idx) => {
        out.push('');
        const bag = fl.baggage ? ` 🎒${fl.baggage}` : '';
        if (idx === 0) {
          out.push(`✈️${s.origin.toUpperCase()} - ${s.destination.toUpperCase()} (${fl.flightLabel})${bag}`);
        } else {
          out.push(`(${fl.flightLabel})${bag}`);
        }
        const lines = formatCompressedDatePriceLines(fl.fares);
        out.push(...lines);
      });
    }
  }

  return out.join('\n');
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

