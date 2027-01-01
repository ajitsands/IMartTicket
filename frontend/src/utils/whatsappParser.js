/**
 * Smart WhatsApp Flight Fare Parser for IMart Admin
 * Supports all common vendor WhatsApp formats:
 *  1) "DXB CCJ - (30+7 KG)" / "31 DEC : 19200/- (IX 390) 1seat"
 *  2) "COK ➜ DMM - SV775" / "31 Dec - 36500"
 *  3) "✈️CALICUT - DUBAI (IX-391) 🎒30KG" / "07,08,09,10 Jan-28300" / "IX 507" / "-(IX-389)-"
 */

export const AIRPORT_CITIES = {
  COK: 'COCHIN',
  CCJ: 'KOZHIKODE',
  CNN: 'KANNUR',
  TRV: 'TRIVANDRUM',
  TRZ: 'TRICHY',
  IXE: 'MANGALORE',
  DXB: 'Dubai',
  SHJ: 'Sharjah',
  AUH: 'Abu Dhabi',
  AAN: 'Al Ain',
  RKT: 'Ras Al Khaimah',
  DOH: 'Doha',
  BAH: 'Bahrain',
  DMM: 'Dammam',
  JED: 'Jeddah',
  RUH: 'Riyadh',
  MED: 'Madinah',
  MCT: 'Muscat',
  SLL: 'Salalah',
  KWI: 'Kuwait',
  BOM: 'Mumbai',
  DEL: 'Delhi',
  BLR: 'Bengaluru',
  MAA: 'Chennai',
  HYD: 'Hyderabad',
};

// Maps city names (including common WhatsApp variations/typos) to canonical { code, name }
const CITY_ALIASES = [
  ['RAS AL KHAIMAH', { code: 'RKT', name: 'Ras Al Khaimah' }],
  ['THIRUVANANTHAPURAM', { code: 'TRV', name: 'TRIVANDRUM' }],
  ['TRIVANDRUM', { code: 'TRV', name: 'TRIVANDRUM' }],
  ['TIRUCHIRAPPALLI', { code: 'TRZ', name: 'TRICHY' }],
  ['TRICHY', { code: 'TRZ', name: 'TRICHY' }],
  ['ABU DHABI', { code: 'AUH', name: 'Abu Dhabi' }],
  ['ABUDHABI', { code: 'AUH', name: 'Abu Dhabi' }],
  ['MANGALURU', { code: 'IXE', name: 'MANGALORE' }],
  ['MANGALORE', { code: 'IXE', name: 'MANGALORE' }],
  ['KOZHIKODE', { code: 'CCJ', name: 'KOZHIKODE' }],
  ['CALICUT', { code: 'CCJ', name: 'KOZHIKODE' }],
  ['BENGALURU', { code: 'BLR', name: 'Bengaluru' }],
  ['BANGALORE', { code: 'BLR', name: 'Bengaluru' }],
  ['HYDERABAD', { code: 'HYD', name: 'Hyderabad' }],
  ['SHARJAH', { code: 'SHJ', name: 'Sharjah' }],
  ['BAHRAIN', { code: 'BAH', name: 'Bahrain' }],
  ['CHENNAI', { code: 'MAA', name: 'Chennai' }],
  ['MADINAH', { code: 'MED', name: 'Madinah' }],
  ['SALALAH', { code: 'SLL', name: 'Salalah' }],
  ['COCHIN', { code: 'COK', name: 'COCHIN' }],
  ['KOCHI', { code: 'COK', name: 'COCHIN' }],
  ['KANNUR', { code: 'CNN', name: 'KANNUR' }],
  ['DAMMAM', { code: 'DMM', name: 'Dammam' }],
  ['JEDDAH', { code: 'JED', name: 'Jeddah' }],
  ['RIYADH', { code: 'RUH', name: 'Riyadh' }],
  ['MUSCUAT', { code: 'MCT', name: 'Muscat' }],
  ['MUSCAT', { code: 'MCT', name: 'Muscat' }],
  ['KUWAIT', { code: 'KWI', name: 'Kuwait' }],
  ['MUMBAI', { code: 'BOM', name: 'Mumbai' }],
  ['AL AIN', { code: 'AAN', name: 'Al Ain' }],
  ['ALAIN', { code: 'AAN', name: 'Al Ain' }],
  ['DUBAI', { code: 'DXB', name: 'Dubai' }],
  ['DELHI', { code: 'DEL', name: 'Delhi' }],
  ['DOHA', { code: 'DOH', name: 'Doha' }],
];

// Build lookup of known 3-letter codes as well
const CITY_CODE_MAP = {};
Object.entries(AIRPORT_CITIES).forEach(([code, name]) => {
  CITY_CODE_MAP[code] = { code, name };
});

export const AIRLINE_PREFIXES = {
  IX: { name: 'Air India Express', code: 'IX', color: '#dc2626' },
  '6E': { name: 'IndiGo', code: '6E', color: '#1d4ed8' },
  AI: { name: 'Air India', code: 'AI', color: '#b91c1c' },
  G9: { name: 'Air Arabia', code: 'G9', color: '#e11d48' },
  SV: { name: 'Saudia', code: 'SV', color: '#15803d' },
  GF: { name: 'Gulf Air', code: 'GF', color: '#b45309' },
  EK: { name: 'Emirates', code: 'EK', color: '#991b1b' },
  FZ: { name: 'flydubai', code: 'FZ', color: '#ea580c' },
  EY: { name: 'Etihad Airways', code: 'EY', color: '#a16207' },
  QR: { name: 'Qatar Airways', code: 'QR', color: '#701a75' },
  WY: { name: 'Oman Air', code: 'WY', color: '#0369a1' },
  OV: { name: 'SalamAir', code: 'OV', color: '#0284c7' },
  UL: { name: 'SriLankan Airlines', code: 'UL', color: '#1e3a8a' },
  KU: { name: 'Kuwait Airways', code: 'KU', color: '#1e40af' },
  J9: { name: 'Jazeera Airways', code: 'J9', color: '#0e7490' },
  XY: { name: 'flynas', code: 'XY', color: '#059669' },
  F3: { name: 'flyadeal', code: 'F3', color: '#6d28d9' },
  UK: { name: 'Vistara', code: 'UK', color: '#581c87' },
  SG: { name: 'SpiceJet', code: 'SG', color: '#dc2626' },
  QP: { name: 'Akasa Air', code: 'QP', color: '#ea580c' },
  '3L': { name: 'Air Arabia Abu Dhabi', code: '3L', color: '#e11d48' },
};

const MONTHS = {
  JAN: 1, JANUARY: 1,
  FEB: 2, FEBRUARY: 2,
  MAR: 3, MARCH: 3,
  APR: 4, APRIL: 4,
  MAY: 5,
  JUN: 6, JUNE: 6,
  JUL: 7, JULY: 7,
  AUG: 8, AUGUST: 8,
  SEP: 9, SEPT: 9, SEPTEMBER: 9,
  OCT: 10, OCTOBER: 10,
  NOV: 11, NOVEMBER: 11,
  DEC: 12, DECEMBER: 12,
};

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function resolveTravelDate(dayNum, monthNum, explicitYear = null) {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let year = explicitYear ? Number(explicitYear) : now.getFullYear();
  if (year < 100) year += 2000;

  let candidate = new Date(year, monthNum - 1, dayNum);
  // If no explicit year was given and date is more than 3 days in the past, assume next year
  if (!explicitYear) {
    const cutoff = new Date(todayMidnight);
    cutoff.setDate(cutoff.getDate() - 3);
    if (candidate < cutoff) {
      year += 1;
      candidate = new Date(year, monthNum - 1, dayNum);
    }
  }

  const y = candidate.getFullYear();
  const m = String(candidate.getMonth() + 1).padStart(2, '0');
  const d = String(candidate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeFlightNumber(rawPrefix, rawDigits) {
  return `${rawPrefix.toUpperCase()}-${rawDigits}`;
}

function resolveAirline(code) {
  const upper = (code || '').toUpperCase();
  if (upper && AIRLINE_PREFIXES[upper]) {
    return AIRLINE_PREFIXES[upper];
  }
  return { name: upper || 'Air India Express', code: upper || 'IX', color: '#0284c7' };
}

function stripEmojis(str) {
  return str
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isDividerLine(line) {
  return /^[\-=_━─—–*•·\s]{3,}$/.test(line);
}

function isSectionBannerLine(line) {
  const stripped = stripEmojis(line);
  if (/^INDIA\s*[-–—]\s*[A-Z ]+$/i.test(stripped)) return true;
  return false;
}

function isInfantLine(line) {
  return /infant\s*fare|\binfant\b/i.test(line.replace(/\*/g, ''));
}

function isB2BLine(line) {
  return /\bb2b\b/i.test(line.replace(/\*/g, ''));
}

function parseDepartureTimeLine(line) {
  // e.g. "(09.30 AM -11.50 AM TIME )" or "(13.20 PM -16.00 PM TIME )"
  const m = line.match(/\(?\s*(\d{1,2}[:.]\d{2}\s*(?:AM|PM)?)\s*[-–—]\s*(\d{1,2}[:.]\d{2}\s*(?:AM|PM)?)(?:\s*TIME)?\s*\)?/i);
  if (!m) return '';
  return `${m[1].replace('.', ':').trim()} - ${m[2].replace('.', ':').trim()}`;
}

function isMetaInfoLine(line) {
  return /^(cabin\s*baggage|baggage\s*[:\-]|\(?meal\b)/i.test(stripEmojis(line).replace(/\*/g, '').trim());
}

function parseInlineBulletFareLine(rawLine) {
  // Matches Format A (with or without WhatsApp bold asterisks):
  //   "* 02 JAN CCJ JED   - 6E - 42900"
  //   "* 03 JAN CCJ *JED*   - *6E* - 42900"
  //   "* 12 JAN CCJ *JED*   - *SV 717* - 40900"
  //   "* 08 JAN CCJ *DMM*   - *6E 87* - 26500"
  const cleaned = stripEmojis(rawLine)
    .replace(/^[*•·\-]\s*/, '')
    .replace(/\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const m = cleaned.match(
    /^(\d{1,2})\s*[\-\/]?\s*(JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|AUG(?:UST)?|SEPT?|SEPTEMBER|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)\.?(?:\s+(\d{2,4}))?\s+([A-Za-z]{3})\s*[\-\/]?\s*([A-Za-z]{3})\s*[-–—:]+\s*([A-Za-z]{2}|[0-9][A-Za-z]|[A-Za-z][0-9])(?:\s*[\-]?\s*(\d{2,4}(?:\s*\/\s*\d{2,4})?))?\s*[-–—:]+\s*(?:RS\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  if (!m) return null;

  const dayNum = parseInt(m[1], 10);
  const monthNum = MONTHS[m[2].toUpperCase()];
  const explicitYear = m[3] || null;
  const originCode = m[4].toUpperCase();
  const destCode = m[5].toUpperCase();
  const airlineCode = m[6].toUpperCase();
  const flightDigits = m[7] ? m[7].replace(/\s+/g, '') : '';
  const basePrice = parseFloat(m[8].replace(/,/g, ''));

  if (!monthNum || dayNum < 1 || dayNum > 31) return null;
  if (MONTHS[originCode] || MONTHS[destCode] || originCode === destCode) return null;
  if (!Number.isFinite(basePrice) || basePrice <= 0) return null;

  return {
    origin_code: originCode,
    destination_code: destCode,
    origin: (CITY_CODE_MAP[originCode] && CITY_CODE_MAP[originCode].name) || originCode,
    destination: (CITY_CODE_MAP[destCode] && CITY_CODE_MAP[destCode].name) || destCode,
    airline_code: airlineCode,
    flight_number: flightDigits ? normalizeFlightNumber(airlineCode, flightDigits) : '',
    travel_date: resolveTravelDate(dayNum, monthNum, explicitYear),
    base_price: basePrice,
  };
}

/**
 * Matches a city name or 3-letter airport code at the start of `text`.
 * Returns { place: { code, name }, rest } or null.
 */
function consumePlace(text) {
  const trimmed = text.replace(/^[\-\/➜➔→➝➤>\s]+/, '').trim();
  if (!trimmed) return null;

  const upper = trimmed.toUpperCase();

  // First try known multi-word & full city names
  for (const [alias, info] of CITY_ALIASES) {
    if (upper.startsWith(alias)) {
      const nextChar = trimmed[alias.length] || '';
      if (nextChar === '' || /[\s\-\/➜➔→➝➤>(]/.test(nextChar)) {
        return { place: info, rest: trimmed.slice(alias.length).trim() };
      }
    }
  }

  // Fallback: 3-letter airport code
  const codeMatch = trimmed.match(/^([A-Za-z]{3})(?=[\s\-\/➜➔→➝➤>(]|$)/);
  if (codeMatch) {
    const code = codeMatch[1].toUpperCase();
    if (!MONTHS[code] && !['KG', 'RS', 'INR', 'THE', 'AND', 'FOR'].includes(code)) {
      const info = CITY_CODE_MAP[code] || { code, name: code };
      return { place: info, rest: trimmed.slice(3).trim() };
    }
  }

  return null;
}

/**
 * Extracts flight number (including connecting flights like UL-168/225) or standalone airline code.
 */
function extractAirlineAndFlight(text) {
  let airlineCode = '';
  let flightNumber = '';

  // Normalize WhatsApp bold asterisks between airline code and digits like "OV*774"
  const norm = text.replace(/([A-Za-z0-9]{2})\*(\d)/g, '$1-$2').replace(/\*/g, ' ');

  const connMatch = norm.match(/\b([A-Za-z]{2}|[0-9][A-Za-z]|[A-Za-z][0-9])\s*[\-]?\s*(\d{2,4}(?:\s*\/\s*\d{2,4})?)\b/);
  if (connMatch) {
    const prefix = connMatch[1].toUpperCase();
    if (!MONTHS[prefix] && !['KG', 'RS', 'IN', 'PC', 'ON', 'AT', 'TO', 'AM', 'PM'].includes(prefix)) {
      airlineCode = prefix;
      flightNumber = normalizeFlightNumber(prefix, connMatch[2].replace(/\s+/g, ''));
      return { airline_code: airlineCode, flight_number: flightNumber };
    }
  }

  const acMatch = norm.match(/\b([A-Za-z]{2}|[0-9][A-Za-z]|[A-Za-z][0-9])\s*[\-]?(?=\s|\)|$)/);
  if (acMatch) {
    const candidate = acMatch[1].toUpperCase();
    if (AIRLINE_PREFIXES[candidate]) {
      return { airline_code: candidate, flight_number: '' };
    }
  }

  return { airline_code: '', flight_number: '' };
}

function extractBaggage(text) {
  const cleaned = text.replace(/(\d)\*(\d)/g, '$1x$2').replace(/\*/g, ' ').replace(/\s+/g, ' ').trim();
  const mFull = cleaned.match(/BAGGAGE\s*[:\-]\s*(.+)$/i);
  if (mFull) {
    return mFull[1].replace(/\s+/g, ' ').trim();
  }
  const m1 = cleaned.match(/(\d+\s*\+\s*\d+\s*(?:KG)?|\d+\s*KG|\d+\s*PC)/i);
  if (!m1) return '';
  let val = m1[1].toUpperCase().replace(/\s+/g, '');
  if (!val.endsWith('KG') && !val.endsWith('PC')) val += ' KG';
  else if (val.endsWith('KG')) val = val.replace(/KG$/, ' KG');
  else if (val.endsWith('PC')) val = val.replace(/PC$/, ' PC');
  const meal = /\bMEAL\b/i.test(text) ? ' + Meal' : '';
  return `${val}${meal}`;
}

/**
 * Parses a sector header line (supports both airport codes and full city names).
 */
function parseHeaderLine(rawLine) {
  // Prefer lines starting with ✈️ or containing two places; strip WhatsApp bold asterisks
  const hasPlaneEmoji = rawLine.includes('✈');
  const cleaned = stripEmojis(rawLine)
    .replace(/[➜➔→➝➤>]/g, ' ')
    .replace(/([A-Za-z0-9]{2})\*(\d)/g, '$1-$2')
    .replace(/\*/g, ' ')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;

  // Reject lines that start with a number (fare lines or baggage subheaders)
  if (/^\d/.test(cleaned)) return null;

  const first = consumePlace(cleaned);
  if (!first) return null;

  const second = consumePlace(first.rest);
  if (!second) return null;

  if (first.place.code === second.place.code) return null;

  // If neither a known city alias nor plane emoji, ensure it looks like a header (avoid random English text)
  const rest = second.rest || '';
  if (!hasPlaneEmoji && !CITY_CODE_MAP[first.place.code] && !CITY_CODE_MAP[second.place.code]) {
    return null;
  }

  const baggage = extractBaggage(rest);
  const { airline_code, flight_number } = extractAirlineAndFlight(rest);

  return {
    origin_code: first.place.code,
    destination_code: second.place.code,
    origin: first.place.name,
    destination: second.place.name,
    airline_code,
    flight_number,
    baggage,
    departure_time: '',
    infant_note: '',
  };
}

/**
 * Parses an inline flight number subheader like:
 *  - "-(IX-389)-"
 *  - "IX 505"
 *  - "IX-837"
 *  - "6E 1435"
 *  - "6E 1438"
 */
function parseFlightSubheaderLine(rawLine) {
  const cleaned = stripEmojis(rawLine).replace(/^[\-\s()]+|[\-\s()]+$/g, '').trim();
  const match = cleaned.match(/^([A-Za-z]{2}|[0-9][A-Za-z]|[A-Za-z][0-9])\s*[\-]?\s*(\d{2,4}(?:\s*\/\s*\d{2,4})?)$/);
  if (!match) return null;
  const prefix = match[1].toUpperCase();
  if (!AIRLINE_PREFIXES[prefix]) return null;
  return {
    airline_code: prefix,
    flight_number: normalizeFlightNumber(prefix, match[2].replace(/\s+/g, '')),
  };
}

/**
 * Parses a standalone baggage subheader like "20KG🎒" or "30+7 KG".
 */
function parseBaggageSubheaderLine(rawLine) {
  const cleaned = stripEmojis(rawLine);
  if (/^\d+\s*(?:\+\s*\d+\s*)?(?:KG|PC)(?:\s*\+\s*MEAL)?$/i.test(cleaned)) {
    return extractBaggage(cleaned);
  }
  return '';
}

/**
 * Parses a single-date or multi-date fare line:
 *  - "31 DEC : 19200/- (IX 390)"
 *  - "29 DEC :10200/-(IX 672)1seat"
 *  - "01 JAN  : 18,200/-"
 *  - "07,08,09,10  Jan-28300"
 *  - "06  08 Jan 25300"
 *  - "06,07 -15Jan -26800"
 *  - "01  Jan.- 30800"
 *  - "27 DEC -41800-SV-713"
 *  - "30  Dec 36800 IX-507"
 *  - "28  DEC 00" (returns empty array with matched: true so caller skips it cleanly)
 */
function parseFareLine(rawLine) {
  const cleaned = stripEmojis(rawLine);

  // Match one or more day numbers followed by a month name (optional hyphen/dot/year)
  // Supports: "01-Jan\t37900\t:- IX 391", "07,08-Jan\t33900", "09-11-Jan\t30500", "07,08,09,10 Jan-28300"
  const dateBlockMatch = cleaned.match(
    /^([\d\s,\-\/]+?)\s*(JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUN(?:E)?|JUL(?:Y)?|AUG(?:UST)?|SEPT?|SEPTEMBER|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)\.?(?:\s+(\d{2,4}))?(?:\s*[:\-–—]\s*|\s+)(.+)$/i
  );
  if (!dateBlockMatch) return null;

  const daysRaw = dateBlockMatch[1].replace(/[\-\s]+$/, '').trim();
  const monthKey = dateBlockMatch[2].toUpperCase();
  const monthNum = MONTHS[monthKey];
  const explicitYear = dateBlockMatch[3] || null;
  const tail = dateBlockMatch[4].trim();

  if (!monthNum) return null;

  // Ensure daysRaw contains only day tokens (digits separated by commas, spaces, or hyphens)
  if (!/^\d{1,2}(?:[\s,\-]+\d{1,2})*$/.test(daysRaw)) return null;

  // Expand day ranges like "09-11" (when separated by hyphen with no comma) into [9, 10, 11]
  let dayNumbers = [];
  if (/^\d{1,2}\s*-\s*\d{1,2}$/.test(daysRaw)) {
    const [d1, d2] = daysRaw.split('-').map((n) => parseInt(n.trim(), 10));
    if (d1 >= 1 && d2 <= 31 && d1 < d2 && d2 - d1 <= 15) {
      for (let d = d1; d <= d2; d++) {
        dayNumbers.push(d);
      }
    } else {
      dayNumbers = [d1, d2].filter((n) => n >= 1 && n <= 31);
    }
  } else {
    dayNumbers = daysRaw
      .match(/\d{1,2}/g)
      .map((n) => parseInt(n, 10))
      .filter((n) => n >= 1 && n <= 31);
  }
  if (dayNumbers.length === 0) return null;

  // Extract price (supports "00", "18,200/-", "19200/-", "36500", "Rs. 10000")
  const priceMatch = tail.match(/^(?:RS\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (!priceMatch) return null;
  const basePrice = parseFloat(priceMatch[1].replace(/,/g, ''));

  // Skip 0 / 00 (sold out / unavailable)
  if (!Number.isFinite(basePrice) || basePrice <= 0) {
    return [];
  }

  // Extract optional trailing flight number override (e.g. "(IX 390)", "SV - 715", "IX-507")
  const afterPrice = tail.slice(priceMatch[0].length);
  const { airline_code, flight_number } = extractAirlineAndFlight(afterPrice);

  // Extract seat info e.g. "1seat", "2 seats"
  let seatsInfo = '';
  const seatMatch = afterPrice.match(/(\d+\s*seats?(?:\s*left)?)/i);
  if (seatMatch) {
    seatsInfo = seatMatch[1].replace(
      /(\d+)\s*seat(s?)/i,
      (_, n) => `${n} Seat${Number(n) === 1 ? '' : 's'}`
    );
  }

  // Deduplicate days preserving order
  const uniqueDays = [...new Set(dayNumbers)];
  return uniqueDays.map((day) => ({
    travel_date: resolveTravelDate(day, monthNum, explicitYear),
    base_price: basePrice,
    airline_code,
    flight_number,
    seats_info: seatsInfo,
  }));
}

/**
 * Detects whether raw text is a monthly calendar fare paste
 * (e.g. "Mon  Tue  Wed  Thu  Fri  Sat  Sun" followed by day numbers & "₹39500.00SV-775").
 */
export function isCalendarFormat(rawText) {
  if (!rawText) return false;
  const hasWeekdayHeader = /\bMon\s+Tue\s+Wed\s+Thu\s+Fri\s+Sat\s+Sun\b/i.test(rawText);
  const hasCompactPriceFlight = /₹\s*[\d,]+(?:\.\d{1,2})?\s*[A-Z0-9]{2}\s*[-–]?\s*\d{2,4}/i.test(rawText);
  return hasWeekdayHeader || hasCompactPriceFlight;
}

/**
 * Computes default YYYY-MM for calendar pastes.
 * If today is on/after the 20th of the month, defaults to next month (e.g., Dec 29 -> Jan next year).
 */
export function getDefaultCalendarYearMonth() {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1; // 1-12
  if (now.getDate() >= 20) {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return { year, month };
}

/**
 * Parses monthly calendar copy-paste format:
 *   Mon  Tue  Wed  Thu  Fri  Sat  Sun
 *   1
 *   COK - JED
 *   ₹39500.00SV-775
 *   ...
 *   Optional detail lines:
 *   Seat(s) : 2
 *   Sector : DOH - COK
 *   Fare : ₹16000.00
 *   Flight : IX - 494
 *   Time : 11:55 - 18:45
 *   Airline : Air India Express - IX
 */
function parseCalendarFares(rawText, options = {}) {
  const def = getDefaultCalendarYearMonth();
  const year = Number(options.calendarYear) || def.year;
  const month = Number(options.calendarMonth) || def.month;
  const todayISO = getTodayISO();

  const lines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\u00a0/g, ' ').trim())
    .filter((l) => l.length > 0);

  const results = [];
  let currentDay = null;
  let pendingSector = null;
  let lastAdded = null;

  for (const line of lines) {
    // Skip weekday header line
    if (/^Mon\s+Tue\s+Wed\s+Thu\s+Fri\s+Sat\s+Sun$/i.test(line)) {
      continue;
    }

    // Day-of-month number on its own line (1..31)
    if (/^\d{1,2}$/.test(line)) {
      const d = parseInt(line, 10);
      if (d >= 1 && d <= 31) {
        currentDay = d;
        pendingSector = null;
        lastAdded = null;
      }
      continue;
    }

    // Optional tooltip detail lines (enrich the most recently parsed entry)
    const seatDetail = line.match(/^Seat\(s\)\s*:\s*(\d+)/i);
    if (seatDetail && lastAdded) {
      const n = parseInt(seatDetail[1], 10);
      lastAdded.seats_info = `${n} Seat${n === 1 ? '' : 's'}`;
      continue;
    }
    const timeDetail = line.match(/^Time\s*:\s*(.+)$/i);
    if (timeDetail && lastAdded) {
      lastAdded.departure_time = timeDetail[1].trim();
      continue;
    }
    if (/^(Sector|Fare|Flight|Airline)\s*:/i.test(line)) {
      continue;
    }

    // Compact price + flight line: "₹39500.00SV-775" or "₹16000.00 IX-494"
    const pfMatch = line.match(
      /^₹?\s*([\d,]+(?:\.\d{1,2})?)\s*([A-Za-z]{2}|[0-9][A-Za-z]|[A-Za-z][0-9])\s*[-–]?\s*(\d{2,4}(?:\/\d{2,4})?)$/
    );
    if (pfMatch && pendingSector && currentDay) {
      const basePrice = parseFloat(pfMatch[1].replace(/,/g, ''));
      const airlineCode = pfMatch[2].toUpperCase();
      const flightNumber = normalizeFlightNumber(airlineCode, pfMatch[3]);
      if (!Number.isFinite(basePrice) || basePrice <= 0) {
        pendingSector = null;
        continue;
      }
      const airlineInfo = resolveAirline(airlineCode);
      const travelDate = `${year}-${String(month).padStart(2, '0')}-${String(currentDay).padStart(2, '0')}`;
      const isPast = travelDate < todayISO;

      const entry = {
        _key: `${results.length}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        selected: !isPast,
        origin_code: pendingSector.origin_code,
        destination_code: pendingSector.destination_code,
        origin: pendingSector.origin,
        destination: pendingSector.destination,
        airline_code: airlineInfo.code || airlineCode,
        airline_name: airlineInfo.name,
        airline_color: airlineInfo.color,
        travel_date: travelDate,
        flight_number: flightNumber,
        departure_time: '',
        base_price: basePrice,
        currency: 'INR',
        seats_info: '',
        notes: '',
      };
      results.push(entry);
      lastAdded = entry;
      pendingSector = null;
      continue;
    }

    // Sector line: "COK - JED" or "DXB - CCJ"
    const secMatch = line.match(/^([A-Za-z]{3})\s*[-–—\/]\s*([A-Za-z]{3})$/);
    if (secMatch) {
      const oCode = secMatch[1].toUpperCase();
      const dCode = secMatch[2].toUpperCase();
      if (oCode !== dCode) {
        pendingSector = {
          origin_code: oCode,
          destination_code: dCode,
          origin: (CITY_CODE_MAP[oCode] && CITY_CODE_MAP[oCode].name) || oCode,
          destination: (CITY_CODE_MAP[dCode] && CITY_CODE_MAP[dCode].name) || dCode,
        };
      }
      continue;
    }
  }

  return results;
}

/**
 * Main entry point: parses full multi-sector WhatsApp text OR monthly calendar paste.
 * Returns array of parsed fare items ready for admin review/import.
 */
export function parseWhatsAppFares(rawText, options = {}) {
  if (!rawText || !rawText.trim()) return [];

  if (isCalendarFormat(rawText)) {
    return parseCalendarFares(rawText, options);
  }

  const todayISO = getTodayISO();
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let currentSector = null;
  const results = [];

  for (const line of lines) {
    if (isDividerLine(line) || isSectionBannerLine(line)) {
      currentSector = null;
      continue;
    }

    if (isInfantLine(line)) {
      if (currentSector) {
        currentSector.infant_note = stripEmojis(line).replace(/\*/g, '').replace(/\s+/g, ' ').trim();
      }
      continue;
    }

    // Never leak wholesale "B2B LESS - ..." lines into public fare description
    if (isB2BLine(line)) {
      continue;
    }

    if (currentSector) {
      const depTime = parseDepartureTimeLine(line);
      if (depTime) {
        currentSector.departure_time = depTime;
        continue;
      }
      if (isMetaInfoLine(line)) {
        const b = extractBaggage(line);
        if (b) currentSector.baggage = b;
        continue;
      }
    }

    // Format A: bulleted inline fare line ("* 02 JAN CCJ JED - 6E - 42900" or "* 12 JAN CCJ JED - SV 717 - 40900")
    const inlineFare = parseInlineBulletFareLine(line);
    if (inlineFare) {
      const airlineInfo = resolveAirline(inlineFare.airline_code);
      const noteParts = [];
      if (currentSector && currentSector.baggage) {
        noteParts.push(`Baggage: ${currentSector.baggage}`);
      }
      if (currentSector && currentSector.infant_note) {
        noteParts.push(currentSector.infant_note);
      }
      const isPast = inlineFare.travel_date < todayISO;
      results.push({
        _key: `${results.length}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        selected: !isPast,
        origin_code: inlineFare.origin_code,
        destination_code: inlineFare.destination_code,
        origin: inlineFare.origin,
        destination: inlineFare.destination,
        airline_code: airlineInfo.code || inlineFare.airline_code,
        airline_name: airlineInfo.name,
        airline_color: airlineInfo.color,
        travel_date: inlineFare.travel_date,
        flight_number: inlineFare.flight_number,
        departure_time: '',
        base_price: inlineFare.base_price,
        currency: 'INR',
        seats_info: '',
        notes: noteParts.join(' | ').slice(0, 250),
      });
      continue;
    }

    const baggageSub = parseBaggageSubheaderLine(line);
    if (baggageSub && currentSector) {
      currentSector.baggage = baggageSub;
      continue;
    }

    const flightSub = parseFlightSubheaderLine(line);
    if (flightSub && currentSector) {
      currentSector.airline_code = flightSub.airline_code;
      currentSector.flight_number = flightSub.flight_number;
      continue;
    }

    const header = parseHeaderLine(line);
    if (header) {
      currentSector = header;
      continue;
    }

    const parsedFares = parseFareLine(line);
    if (parsedFares && currentSector) {
      for (const fare of parsedFares) {
        const effectiveAirlineCode = fare.airline_code || currentSector.airline_code || 'IX';
        const airlineInfo = resolveAirline(effectiveAirlineCode);
        const effectiveFlightNumber = fare.flight_number || currentSector.flight_number || '';

        const noteParts = [];
        if (currentSector.baggage) noteParts.push(`Baggage: ${currentSector.baggage}`);
        if (currentSector.infant_note) noteParts.push(currentSector.infant_note);

        // Auto-uncheck past dates (e.g. yesterday "27 DEC") so admin doesn't accidentally import expired fares
        const isPast = fare.travel_date < todayISO;

        results.push({
          _key: `${results.length}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          selected: !isPast,
          origin_code: currentSector.origin_code,
          destination_code: currentSector.destination_code,
          origin: currentSector.origin,
          destination: currentSector.destination,
          airline_code: airlineInfo.code || effectiveAirlineCode,
          airline_name: airlineInfo.name,
          airline_color: airlineInfo.color,
          travel_date: fare.travel_date,
          flight_number: effectiveFlightNumber,
          departure_time: currentSector.departure_time || '',
          base_price: fare.base_price,
          currency: 'INR',
          seats_info: fare.seats_info,
          notes: noteParts.join(' | ').slice(0, 250),
        });
      }
    }
  }

  return results;
}
