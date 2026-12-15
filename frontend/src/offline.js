const CATALOG_KEY = 'grambus_offline_catalog';
const MY_TICKETS_KEY = 'grambus_my_tickets';
const OFFLINE_TICKETS_KEY = 'grambus_offline_tickets';
const OFFLINE_QUEUE_KEY = 'grambus_offline_queue';

export function saveOfflineCatalog(buses, busCode, stops) {
  try {
    const cur = loadOfflineCatalog();
    if (Array.isArray(buses) && buses.length) cur.buses = buses;
    if (busCode && Array.isArray(stops) && stops.length) {
      cur.stopsByBus = cur.stopsByBus || {};
      cur.stopsByBus[busCode] = stops;
    }
    cur.updatedAt = new Date().toISOString();
    localStorage.setItem(CATALOG_KEY, JSON.stringify(cur));
  } catch {}
}

export function loadOfflineCatalog() {
  try {
    const raw = JSON.parse(localStorage.getItem(CATALOG_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function roadDistanceKm(a, b) {
  if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return 12.0;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const cosVal = Math.min(1, Math.max(-1,
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng)) +
    Math.sin(toRad(a.lat)) * Math.sin(toRad(b.lat))
  ));
  const km = 6371 * Math.acos(cosVal) * 1.35;
  return Math.round(Math.max(4.0, km) * 10) / 10;
}

export function computeLocalFare(distKm, serviceType) {
  if (serviceType === 'ULTRA_DELUXE') return Math.max(25, Math.round((distKm * 2.25) / 5) * 5);
  if (serviceType === 'EXPRESS') return Math.max(15, Math.round((distKm * 1.55) / 5) * 5);
  return Math.max(10, Math.round((distKm * 1.15) / 5) * 5);
}

export async function computeOfflineSigBrowser({ ticketRef, busCode, fromStopId, toStopId, fareAmount, travelDate }) {
  const raw = `GRAMBUS-OFFLINE-V1|${ticketRef}|${busCode}|${Number(fromStopId)}|${Number(toStopId)}|${Number(fareAmount).toFixed(2)}|${travelDate}`;
  if (window.crypto?.subtle) {
    const data = new TextEncoder().encode(raw);
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    return hex.slice(0, 16).toUpperCase();
  }
  // Fallback deterministic hash if SubtleCrypto unavailable in non-secure context
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(16, '0').toUpperCase();
}

export async function verifyOfflinePayloadLocal(payload) {
  if (!payload?.ticketRef || !payload?.offlineSig || !payload?.busCode) return false;
  const expected = await computeOfflineSigBrowser(payload);
  return String(payload.offlineSig).toUpperCase() === expected;
}

export function loadMyTickets() {
  try {
    const raw = JSON.parse(localStorage.getItem(MY_TICKETS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function saveMyTicket(ref) {
  const list = [ref, ...loadMyTickets().filter((x) => x !== ref)].slice(0, 30);
  localStorage.setItem(MY_TICKETS_KEY, JSON.stringify(list));
}

export function loadOfflineMap() {
  try {
    const raw = JSON.parse(localStorage.getItem(OFFLINE_TICKETS_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function cacheOfflineTicket(ticket) {
  if (!ticket?.ticket_ref) return;
  saveMyTicket(ticket.ticket_ref);
  const map = loadOfflineMap();
  map[ticket.ticket_ref] = { ...ticket, cachedAt: new Date().toISOString() };
  localStorage.setItem(OFFLINE_TICKETS_KEY, JSON.stringify(map));
}

export function getOfflineTicket(ref) {
  return loadOfflineMap()[ref] || null;
}

export function loadOfflineQueue() {
  try {
    const raw = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueue(list) {
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list));
}

function generateUuid() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export async function createOfflineBooking({ busObj, busCode, fromStop, toStop, travelDate, travelTime, passengerName, passengerPhone, isGuest }) {
  const ticketRef = generateUuid();
  const distanceKm = roadDistanceKm(fromStop, toStop);
  const serviceType = busObj?.service_type || 'PALLE_VELUGU';
  const fareAmount = computeLocalFare(distanceKm, serviceType);
  const offlineSig = await computeOfflineSigBrowser({
    ticketRef,
    busCode,
    fromStopId: fromStop.id,
    toStopId: toStop.id,
    fareAmount,
    travelDate
  });

  const qrPayload = {
    ticketRef,
    busCode,
    fromStopId: Number(fromStop.id),
    toStopId: Number(toStop.id),
    fareAmount,
    travelDate,
    travelTime,
    offlineSig,
    mode: 'OFFLINE'
  };

  const ticketObj = {
    ticket_ref: ticketRef,
    status: 'VALID',
    fare_amount: fareAmount.toFixed(2),
    currency: 'INR',
    distance_km: distanceKm,
    travel_date: travelDate,
    travel_time: travelTime,
    bus_code: busCode,
    service_type: serviceType,
    route_name: busObj?.route_name || busCode,
    departure_time: busObj?.departure_time || travelTime,
    arrival_time: busObj?.arrival_time || '',
    frequency: busObj?.frequency || 'Daily',
    from_en: fromStop.name_en,
    from_te: fromStop.name_te,
    to_en: toStop.name_en,
    to_te: toStop.name_te,
    passenger_name: passengerName || null,
    passenger_phone: passengerPhone || null,
    is_guest: isGuest !== false,
    payment_ref: `OFFLINE-${offlineSig}`,
    issued_at: new Date().toISOString(),
    offlineBooked: true,
    offlineSynced: false,
    offlineSig,
    qrPayloadJson: JSON.stringify(qrPayload)
  };

  cacheOfflineTicket(ticketObj);
  const queue = loadOfflineQueue();
  queue.push({
    ...qrPayload,
    passengerName: passengerName || null,
    passengerPhone: passengerPhone || null,
    isGuest: isGuest !== false
  });
  saveOfflineQueue(queue);
  return ticketObj;
}

export async function syncPendingOfflineTickets(apiFn) {
  const queue = loadOfflineQueue();
  if (!queue.length) return { synced: 0, remaining: 0 };
  const remaining = [];
  let synced = 0;
  for (const item of queue) {
    try {
      await apiFn('/tickets/offline-sync', { method: 'POST', body: JSON.stringify(item) });
      synced++;
      const cached = getOfflineTicket(item.ticketRef);
      if (cached) cacheOfflineTicket({ ...cached, offlineSynced: true });
    } catch {
      remaining.push(item);
    }
  }
  saveOfflineQueue(remaining);
  return { synced, remaining: remaining.length };
}

// Voice command matcher supporting Telugu & English stop names (e.g., "పాడేరు నుంచి చింతపల్లి వెళ్లాలి")
const EXTRA_ALIASES = {
  'ASR-STOP-04': ['araku', 'araku valley', 'అరకు', 'అరకులోయ'],
  'ASR-STOP-08': ['paderu', 'పాడేరు', 'పాడేరుకు'],
  'ASR-STOP-15': ['lambasingi', 'lammasingi', 'లంబసింగి'],
  'ASR-STOP-17': ['chintapalle', 'chintapalli', 'చింతపల్లి', 'చింతపల్లె'],
  'ASR-STOP-20': ['sileru', 'సీలేరు'],
  'ASR-STOP-27': ['rampachodavaram', 'rampa', 'రంపచోడవరం'],
  'ASR-STOP-29': ['maredumilli', 'మారేడుమిల్లి'],
  'ASR-STOP-33': ['chinturu', 'chintoor', 'చింతూరు'],
  'ASR-STOP-39': ['chodavaram', 'చోడవరం'],
  'ASR-STOP-40': ['anakapalle', 'anakapalli', 'అనకాపల్లి', 'అనకాపల్లె'],
  'ASR-STOP-42': ['gajuwaka', 'గాజువాక'],
  'ASR-STOP-45': ['visakhapatnam', 'vizag', 'rtc complex', 'dwaraka', 'విశాఖపట్నం', 'విశాఖ', 'వైజాగ్']
};

function stopAliases(stop) {
  const baseEn = stop.name_en.toLowerCase().split('(')[0].replace(/bus station/gi, '').trim();
  const baseTe = stop.name_te.toLowerCase().split('(')[0].replace(/బస్ స్టేషన్/g, '').trim();
  const list = [baseEn, baseTe, stop.name_en.toLowerCase(), stop.name_te.toLowerCase()];
  if (baseEn.split(' ')[0].length >= 4) list.push(baseEn.split(' ')[0]);
  if (EXTRA_ALIASES[stop.stop_code]) list.push(...EXTRA_ALIASES[stop.stop_code]);
  return [...new Set(list.filter((x) => x && x.length >= 3))];
}

export function parseVoiceBookingCommand(spoken, stops) {
  const low = (spoken || '').toLowerCase();
  const hits = [];
  for (const s of stops) {
    let bestIdx = -1;
    for (const alias of stopAliases(s)) {
      const idx = low.indexOf(alias);
      if (idx !== -1 && (bestIdx === -1 || idx < bestIdx)) bestIdx = idx;
    }
    if (bestIdx !== -1) hits.push({ stop: s, index: bestIdx });
  }
  hits.sort((a, b) => a.index - b.index);
  if (hits.length >= 2) return { fromStop: hits[0].stop, toStop: hits[1].stop };
  if (hits.length === 1) return { fromStop: null, toStop: hits[0].stop };
  return { fromStop: null, toStop: null };
}

export function speakText(text, lang) {
  if (!('speechSynthesis' in window) || !text) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'te' ? 'te-IN' : 'en-IN';
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

export function buildFareSpeech({ fromStop, toStop, distanceKm, fareAmount, lang }) {
  if (lang === 'te') {
    return `${fromStop.name_te} నుండి ${toStop.name_te} వరకు. దూరం ${Number(distanceKm).toFixed(0)} కిలోమీటర్లు. టికెట్ ధర ${Number(fareAmount).toFixed(0)} రూపాయలు. టికెట్ పొందడానికి చెల్లించండి బటన్ నొక్కండి.`;
  }
  return `From ${fromStop.name_en} to ${toStop.name_en}. Distance ${Number(distanceKm).toFixed(0)} kilometers. Ticket price ${Number(fareAmount).toFixed(0)} rupees. Press Pay to get your ticket.`;
}

export function buildTicketSpeech({ ticket, lang }) {
  if (lang === 'te') {
    return `మీ టికెట్ సిద్ధంగా ఉంది. బస్సు ${ticket.bus_code}. ఎక్కే ప్రదేశం ${ticket.from_te}. దిగే ప్రదేశం ${ticket.to_te}. ప్రయాణ తేదీ ${ticket.travel_date}, సమయం ${ticket.travel_time}. టికెట్ ధర ${Number(ticket.fare_amount).toFixed(0)} రూపాయలు.`;
  }
  return `Your ticket is ready. Bus ${ticket.bus_code}. Boarding at ${ticket.from_en}. Destination ${ticket.to_en}. Travel date ${ticket.travel_date} at ${ticket.travel_time}. Ticket price ${Number(ticket.fare_amount).toFixed(0)} rupees.`;
}
