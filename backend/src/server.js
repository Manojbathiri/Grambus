import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import { randomUUID, createHash } from 'crypto';
import { z } from 'zod';
import { pool, initializeDatabase } from './db.js';
import { requireAdmin, requireUser, optionalUser } from './auth.js';
import { registerAdminRoutes } from './adminRoutes.js';

dotenv.config();
const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req,res) => {
  try { await pool.query('SELECT 1'); res.json({status:'ok',database:'connected'}); }
  catch { res.status(503).json({status:'error',database:'unavailable'}); }
});

app.post('/api/admin/login', async (req,res) => {
  const schema = z.object({email:z.string().email(),password:z.string().min(1)});
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({error:'Enter a valid email and password'});
  const {email,password} = parsed.data;
  // Demo admin is provisioned from environment variables on first login.
  if (email !== process.env.ADMIN_EMAIL) return res.status(401).json({error:'Invalid credentials'});
  const stored = await pool.query('SELECT * FROM admins WHERE email=$1',[email]);
  let admin = stored.rows[0];
  if (!admin) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'ChangeMe123!',12);
    const created = await pool.query(
      'INSERT INTO admins(email,password_hash) VALUES($1,$2) RETURNING *',[email,hash]);
    admin = created.rows[0];
  }
  const ok = await bcrypt.compare(password,admin.password_hash);
  if (!ok) return res.status(401).json({error:'Invalid credentials'});
  const token = jwt.sign({sub:admin.id,role:'admin'},process.env.JWT_SECRET,{expiresIn:'8h'});
  res.json({token,email:admin.email});
});

app.post('/api/auth/register', async (req,res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(20).optional().default(''),
    email: z.string().trim().email().max(255),
    password: z.string().min(6).max(100)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter name, valid email, and password (min 6 characters)' });
  const { name, phone, password } = parsed.data;
  const email = parsed.data.email.toLowerCase();
  const exists = await pool.query('SELECT id FROM users WHERE email=$1', [email]);
  if (exists.rowCount) return res.status(409).json({ error: 'An account with this email already exists' });
  const hash = await bcrypt.hash(password, 10);
  const created = await pool.query(
    'INSERT INTO users(name,phone,email,password_hash) VALUES($1,$2,$3,$4) RETURNING id,name,phone,email,created_at',
    [name, phone, email, hash]);
  const user = created.rows[0];
  const token = jwt.sign({ sub: user.id, role: 'user', name: user.name, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user });
});

app.post('/api/auth/login', async (req,res) => {
  const schema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Enter a valid email and password' });
  const email = parsed.data.email.toLowerCase();
  const stored = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
  const user = stored.rows[0];
  if (!user) return res.status(401).json({ error: 'Invalid email or password' });
  const ok = await bcrypt.compare(parsed.data.password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
  const token = jwt.sign({ sub: user.id, role: 'user', name: user.name, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, phone: user.phone, email: user.email, created_at: user.created_at } });
});

app.get('/api/auth/me', requireUser, async (req,res) => {
  const q = await pool.query('SELECT id,name,phone,email,created_at FROM users WHERE id=$1', [req.user.sub]);
  if (!q.rowCount) return res.status(404).json({ error: 'User not found' });
  res.json(q.rows[0]);
});

app.get('/api/user/tickets', requireUser, async (req,res) => {
  const q = await pool.query(
    `SELECT t.ticket_ref,t.status,t.fare_amount,t.currency,t.payment_ref,t.issued_at,t.created_at,
      COALESCE(NULLIF(t.distance_km,0), f.distance_km, 0) AS distance_km,
      TO_CHAR(t.travel_date,'YYYY-MM-DD') AS travel_date,t.travel_time,
      t.passenger_name,t.passenger_phone,t.is_guest,
      b.bus_code,b.service_type,b.route_name,b.departure_time,b.arrival_time,b.frequency,
      sf.name_en AS from_en,sf.name_te AS from_te,
      st.name_en AS to_en,st.name_te AS to_te
     FROM tickets t JOIN buses b ON b.id=t.bus_id
     JOIN stops sf ON sf.id=t.from_stop_id JOIN stops st ON st.id=t.to_stop_id
     LEFT JOIN fares f ON f.bus_id=t.bus_id AND f.from_stop_id=t.from_stop_id AND f.to_stop_id=t.to_stop_id
     WHERE t.user_id=$1
     ORDER BY t.created_at DESC LIMIT 50`, [req.user.sub]);
  res.json(q.rows);
});

app.get('/api/buses', async (_req,res) => {
  const q = await pool.query('SELECT id,bus_code,registration_number,service_type,route_name,departure_time,arrival_time,frequency,driver_name,driver_phone,conductor_name,depot_name FROM buses WHERE active=true ORDER BY id');
  res.json(q.rows);
});
app.get('/api/buses/:busCode', async (req,res) => {
  const q = await pool.query('SELECT id,bus_code,registration_number,service_type,route_name,departure_time,arrival_time,frequency,driver_name,driver_phone,conductor_name,depot_name FROM buses WHERE bus_code=$1 AND active=true',[req.params.busCode]);
  if (!q.rowCount) return res.status(404).json({error:'Bus not found'});
  res.json(q.rows[0]);
});
app.get('/api/buses/:busCode/stops', async (req,res) => {
  const q = await pool.query(
    `SELECT s.id,s.stop_code,s.name_en,s.name_te,s.stop_order,s.lat,s.lng
     FROM stops s JOIN bus_stops bs ON bs.stop_id=s.id JOIN buses b ON b.id=bs.bus_id
     WHERE b.bus_code=$1 ORDER BY s.stop_order`,[req.params.busCode]);
  res.json(q.rows);
});

function roadDistanceKm(a, b) {
  if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return 8.0;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const cosVal = Math.min(1, Math.max(-1,
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng)) +
    Math.sin(toRad(a.lat)) * Math.sin(toRad(b.lat))
  ));
  const km = 6371 * Math.acos(cosVal) * 1.35;
  return Math.round(Math.max(4.0, km) * 10) / 10;
}

app.get('/api/routes', async (_req,res) => {
  const [busesQ, stopsQ] = await Promise.all([
    pool.query('SELECT id,bus_code,registration_number,service_type,route_name,departure_time,arrival_time,frequency FROM buses WHERE active=true ORDER BY id'),
    pool.query(
      `SELECT bs.bus_id,s.id,s.stop_code,s.name_en,s.name_te,s.stop_order,s.lat,s.lng
       FROM bus_stops bs JOIN stops s ON s.id=bs.stop_id
       ORDER BY bs.bus_id,s.stop_order`)
  ]);
  const byBus = new Map();
  for (const row of stopsQ.rows) {
    if (!byBus.has(row.bus_id)) byBus.set(row.bus_id, []);
    byBus.get(row.bus_id).push({
      id: row.id,
      stop_code: row.stop_code,
      name_en: row.name_en,
      name_te: row.name_te,
      stop_order: row.stop_order,
      lat: row.lat,
      lng: row.lng
    });
  }
  res.json(busesQ.rows.map(b => {
    const rawStops = byBus.get(b.id) || [];
    let cumKm = 0;
    const stops = rawStops.map((s, idx) => {
      if (idx > 0) cumKm = Math.round((cumKm + roadDistanceKm(rawStops[idx - 1], s)) * 10) / 10;
      return { id: s.id, stop_code: s.stop_code, name_en: s.name_en, name_te: s.name_te, stop_order: s.stop_order, km_from_start: cumKm };
    });
    return { ...b, total_distance_km: cumKm, stops };
  }));
});

// EDUCATIONAL PROTOTYPE: simulated live bus tracking telemetry along seeded ASR District stops.
app.get('/api/buses/:busCode/track', async (req,res) => {
  const busQ = await pool.query(
    'SELECT id,bus_code,registration_number,service_type,route_name,departure_time,arrival_time,frequency,driver_name,driver_phone,conductor_name,depot_name FROM buses WHERE bus_code=$1 AND active=true',
    [req.params.busCode]);
  if (!busQ.rowCount) return res.status(404).json({error:'Bus not found'});
  const bus = busQ.rows[0];
  const stopsQ = await pool.query(
    `SELECT s.id,s.stop_code,s.name_en,s.name_te,s.stop_order,s.lat,s.lng
     FROM stops s JOIN bus_stops bs ON bs.stop_id=s.id
     WHERE bs.bus_id=$1 ORDER BY s.stop_order`, [bus.id]);
  const stops = stopsQ.rows;
  if (!stops.length) return res.status(404).json({error:'No stops configured for this bus'});

  // Deterministic simulated movement advancing smoothly every few seconds based on bus ID + clock
  const nowSec = Math.floor(Date.now() / 1000);
  const seedOffset = Number(bus.id) * 47;
  const segmentDurationSec = 45; // simulated 45s per stop segment for live demo visibility
  const totalSegments = Math.max(1, stops.length - 1);
  const cyclePos = ((nowSec + seedOffset) % (totalSegments * segmentDurationSec));
  const currentStopIndex = Math.min(stops.length - 1, Math.floor(cyclePos / segmentDurationSec));
  const progressBetweenStops = Math.round(((cyclePos % segmentDurationSec) / segmentDurationSec) * 100);
  const nextStopIndex = Math.min(stops.length - 1, currentStopIndex + 1);
  const speedBase = bus.service_type === 'PALLE_VELUGU' ? 32 : bus.service_type === 'EXPRESS' ? 40 : 46;
  const speedKmh = speedBase + ((nowSec + Number(bus.id)) % 9);

  // Compute segment distances (km) between consecutive stops
  const legKms = [0];
  let totalRouteKm = 0;
  for (let i = 1; i < stops.length; i++) {
    const leg = roadDistanceKm(stops[i - 1], stops[i]);
    legKms.push(leg);
    totalRouteKm = Math.round((totalRouteKm + leg) * 10) / 10;
  }

  const currentLegKm = currentStopIndex === nextStopIndex ? 0 : legKms[nextStopIndex];
  const distanceToNextStopKm = currentStopIndex === nextStopIndex
    ? 0
    : Math.round(currentLegKm * ((100 - progressBetweenStops) / 100) * 10) / 10;
  const etaNextStopMins = distanceToNextStopKm <= 0
    ? 0
    : Math.max(1, Math.ceil((distanceToNextStopKm / speedKmh) * 60));
  const delayMins = (Number(bus.id) % 3 === 0) ? 8 : (Number(bus.id) % 4 === 0 ? 5 : 0);
  const delayReasons = ['Ghat road slow traffic', 'Hill fog & hairpin curves', 'Heavy boarding at market junction'];
  const delayReason = delayMins > 0 ? delayReasons[Number(bus.id) % delayReasons.length] : null;
  const status = delayMins > 0 ? 'SLIGHT_DELAY' : (progressBetweenStops < 12 ? 'AT_STOP' : 'ON_TIME');

  // Interpolated live GPS coordinates between currentStop and nextStop
  const curS = stops[currentStopIndex];
  const nxtS = stops[nextStopIndex];
  const frac = progressBetweenStops / 100;
  const currentLat = Number(((curS.lat ?? 18.0815) + ((nxtS.lat ?? curS.lat ?? 18.0815) - (curS.lat ?? 18.0815)) * frac).toFixed(5));
  const currentLng = Number(((curS.lng ?? 82.6606) + ((nxtS.lng ?? curS.lng ?? 82.6606) - (curS.lng ?? 82.6606)) * frac).toFixed(5));
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${currentLat},${currentLng}`;
  const googleMapsEmbedUrl = `https://maps.google.com/maps?q=${currentLat},${currentLng}&z=12&output=embed`;
  const googleMapsRouteUrl = `https://www.google.com/maps/dir/?api=1&origin=${stops[0].lat},${stops[0].lng}&destination=${stops[stops.length - 1].lat},${stops[stops.length - 1].lng}&travelmode=driving`;

  const nowMs = Date.now();
  let cumFromStart = 0;
  let distAhead = 0;
  const timeline = stops.map((s, idx) => {
    if (idx > 0) cumFromStart = Math.round((cumFromStart + legKms[idx]) * 10) / 10;
    let state = 'UPCOMING';
    let etaMins = 0;
    let distanceKm = 0;
    if (idx < currentStopIndex) {
      state = 'PASSED';
    } else if (idx === currentStopIndex) {
      state = 'CURRENT';
    } else {
      distAhead = idx === nextStopIndex
        ? distanceToNextStopKm
        : Math.round((distAhead + legKms[idx]) * 10) / 10;
      distanceKm = distAhead;
      etaMins = Math.max(1, Math.ceil((distanceKm / speedKmh) * 60) + delayMins);
    }
    const etaTime = state === 'UPCOMING'
      ? new Date(nowMs + etaMins * 60000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
      : null;
    return {
      id: s.id,
      stop_code: s.stop_code,
      name_en: s.name_en,
      name_te: s.name_te,
      stop_order: s.stop_order,
      lat: s.lat,
      lng: s.lng,
      kmFromStart: cumFromStart,
      state,
      distanceKm,
      etaMins,
      etaTime
    };
  });

  const remainingRouteKm = timeline.length ? timeline[timeline.length - 1].distanceKm : 0;

  res.json({
    simulated: true,
    bus,
    driver: {
      name: bus.driver_name,
      phone: bus.driver_phone,
      conductor: bus.conductor_name,
      depot: bus.depot_name
    },
    gps: {
      lat: currentLat,
      lng: currentLng,
      googleMapsUrl,
      googleMapsEmbedUrl,
      googleMapsRouteUrl
    },
    status,
    delayMins,
    delayReason,
    speedKmh,
    totalRouteKm,
    remainingRouteKm,
    distanceToNextStopKm,
    currentStopIndex,
    progressBetweenStops,
    currentStop: stops[currentStopIndex],
    nextStop: stops[nextStopIndex],
    etaNextStopMins: etaNextStopMins + delayMins,
    lastUpdated: new Date(nowMs).toISOString(),
    stops: timeline
  });
});

app.get('/api/stops/nearest', async (req,res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'Valid lat and lng query parameters are required' });
  }
  const [stopsQ, busStopsQ] = await Promise.all([
    pool.query('SELECT id,stop_code,name_en,name_te,stop_order,lat,lng FROM stops WHERE lat IS NOT NULL AND lng IS NOT NULL'),
    pool.query(
      `SELECT bs.stop_id,b.bus_code,b.service_type,b.departure_time,b.route_name
       FROM bus_stops bs JOIN buses b ON b.id=bs.bus_id WHERE b.active=true ORDER BY b.id`)
  ]);
  const busesByStop = new Map();
  for (const row of busStopsQ.rows) {
    if (!busesByStop.has(row.stop_id)) busesByStop.set(row.stop_id, []);
    busesByStop.get(row.stop_id).push({
      bus_code: row.bus_code,
      service_type: row.service_type,
      departure_time: row.departure_time,
      route_name: row.route_name
    });
  }
  const userPoint = { lat, lng };
  const ranked = stopsQ.rows
    .map((s) => ({
      ...s,
      distance_km: roadDistanceKm(userPoint, s),
      googleMapsUrl: `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${s.lat},${s.lng}&travelmode=walking`,
      buses: (busesByStop.get(s.id) || []).slice(0, 6)
    }))
    .sort((a, b) => a.distance_km - b.distance_km)
    .slice(0, 5);
  res.json(ranked);
});
app.get('/api/fares', async (req,res) => {
  const {busCode,fromStopId,toStopId}=req.query;
  if (!busCode || !fromStopId || !toStopId) return res.status(400).json({error:'busCode, fromStopId and toStopId are required'});
  const q = await pool.query(
    `SELECT f.amount,f.currency,f.distance_km FROM fares f JOIN buses b ON b.id=f.bus_id
     WHERE b.bus_code=$1 AND f.from_stop_id=$2 AND f.to_stop_id=$3`,
    [busCode,fromStopId,toStopId]);
  if (!q.rowCount) return res.status(404).json({error:'Fare not configured for this journey'});
  res.json(q.rows[0]);
});

app.post('/api/tickets', optionalUser, async (req,res) => {
  const schema=z.object({
    busCode:z.string(),
    fromStopId:z.coerce.number().int(),
    toStopId:z.coerce.number().int(),
    travelDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    travelTime:z.string().min(1).max(20).optional(),
    passengerName:z.string().trim().max(120).optional(),
    passengerPhone:z.string().trim().max(20).optional(),
    guestMode:z.boolean().optional()
  });
  const parsed=schema.safeParse(req.body);
  if(!parsed.success) return res.status(400).json({error:'Invalid booking details'});
  const {busCode,fromStopId,toStopId}=parsed.data;
  if(fromStopId===toStopId) return res.status(400).json({error:'Choose two different stops'});
  const fare=await pool.query(
    `SELECT b.id AS bus_id,b.departure_time,f.amount,f.currency,f.distance_km FROM fares f JOIN buses b ON b.id=f.bus_id
     WHERE b.bus_code=$1 AND f.from_stop_id=$2 AND f.to_stop_id=$3 AND b.active=true`,
    [busCode,fromStopId,toStopId]);
  if(!fare.rowCount) return res.status(404).json({error:'Fare not found'});
  const isGuest = parsed.data.guestMode || !req.user;
  const userId = isGuest ? null : req.user.sub;
  let passengerName = parsed.data.passengerName || null;
  let passengerPhone = parsed.data.passengerPhone || null;
  if (!isGuest && req.user && (!passengerName || !passengerPhone)) {
    const uq = await pool.query('SELECT name,phone FROM users WHERE id=$1', [req.user.sub]);
    if (uq.rowCount) {
      if (!passengerName) passengerName = uq.rows[0].name;
      if (!passengerPhone) passengerPhone = uq.rows[0].phone || null;
    }
  }
  const ticketRef=randomUUID();
  const travelDate=parsed.data.travelDate || new Date().toISOString().slice(0,10);
  const travelTime=parsed.data.travelTime || fare.rows[0].departure_time || '06:00 AM';
  const inserted=await pool.query(
    `INSERT INTO tickets(ticket_ref,bus_id,from_stop_id,to_stop_id,distance_km,fare_amount,currency,travel_date,travel_time,user_id,passenger_name,passenger_phone,is_guest,status)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'PENDING')
     RETURNING id,ticket_ref,distance_km,fare_amount,currency,TO_CHAR(travel_date,'YYYY-MM-DD') AS travel_date,travel_time,passenger_name,is_guest,status`,
    [ticketRef,fare.rows[0].bus_id,fromStopId,toStopId,fare.rows[0].distance_km,fare.rows[0].amount,fare.rows[0].currency,travelDate,travelTime,userId,passengerName,passengerPhone,isGuest]);
  res.status(201).json(inserted.rows[0]);
});

// EDUCATIONAL SANDBOX ONLY: simulates a successful payment; no money is transferred.
app.post('/api/payments/sandbox', async (req,res) => {
  const schema=z.object({ticketRef:z.string().uuid(),outcome:z.enum(['SUCCESS','FAILED']).default('SUCCESS')});
  const parsed=schema.safeParse(req.body);
  if(!parsed.success) return res.status(400).json({error:'Invalid sandbox request'});
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    const t=await client.query('SELECT * FROM tickets WHERE ticket_ref=$1 FOR UPDATE',[parsed.data.ticketRef]);
    if(!t.rowCount) { await client.query('ROLLBACK'); return res.status(404).json({error:'Ticket not found'}); }
    if(t.rows[0].status==='VALID') { await client.query('COMMIT'); return res.json({status:'SUCCESS',message:'Ticket already paid'}); }
    if(t.rows[0].status!=='PENDING') { await client.query('ROLLBACK'); return res.status(409).json({error:'Ticket cannot be paid'}); }
    const paymentRef='SBX-'+randomUUID();
    const status=parsed.data.outcome;
    await client.query('INSERT INTO payments(ticket_id,payment_ref,amount,status,mode) VALUES($1,$2,$3,$4,$5)',
      [t.rows[0].id,paymentRef,t.rows[0].fare_amount,status,'SANDBOX']);
    if(status==='SUCCESS') {
      await client.query("UPDATE tickets SET status='VALID',payment_ref=$1,issued_at=NOW() WHERE id=$2",[paymentRef,t.rows[0].id]);
    } else {
      await client.query("UPDATE tickets SET status='CANCELLED' WHERE id=$1",[t.rows[0].id]);
    }
    await client.query('COMMIT');
    res.json({status,message:status==='SUCCESS'?'Sandbox payment successful':'Sandbox payment failed',paymentRef});
  } catch(e) { await client.query('ROLLBACK'); console.error(e); res.status(500).json({error:'Payment sandbox error'}); }
  finally { client.release(); }
});

app.get('/api/tickets/:ticketRef', async (req,res) => {
  const validUuid = z.string().uuid().safeParse(req.params.ticketRef);
  if (!validUuid.success) return res.status(400).json({error:'Enter a valid ticket reference ID'});
  const q=await pool.query(
    `SELECT t.id,t.ticket_ref,t.status,t.fare_amount,t.currency,t.payment_ref,t.issued_at,t.created_at,
      t.passenger_name,t.passenger_phone,t.is_guest,
      COALESCE(NULLIF(t.distance_km,0), f.distance_km, 0) AS distance_km,
      TO_CHAR(t.travel_date,'YYYY-MM-DD') AS travel_date,t.travel_time,
      b.bus_code,b.registration_number,b.service_type,b.route_name,b.departure_time,b.arrival_time,b.frequency,
      sf.name_en AS from_en,sf.name_te AS from_te,
      st.name_en AS to_en,st.name_te AS to_te,
      (SELECT COUNT(*)::int FROM inspections i WHERE i.ticket_id=t.id) AS inspection_count,
      (SELECT MAX(i.inspected_at) FROM inspections i WHERE i.ticket_id=t.id) AS last_inspected_at
     FROM tickets t JOIN buses b ON b.id=t.bus_id
     JOIN stops sf ON sf.id=t.from_stop_id JOIN stops st ON st.id=t.to_stop_id
     LEFT JOIN fares f ON f.bus_id=t.bus_id AND f.from_stop_id=t.from_stop_id AND f.to_stop_id=t.to_stop_id
     WHERE t.ticket_ref=$1`,[validUuid.data]);
  if(!q.rowCount) return res.status(404).json({error:'Ticket not found'});
  const ticket=q.rows[0];
  const qrData=JSON.stringify({ticketRef:ticket.ticket_ref});
  ticket.qrDataUrl=await QRCode.toDataURL(qrData,{width:320,margin:2,errorCorrectionLevel:'M'});
  res.json(ticket);
});

function computeOfflineSig({ ticketRef, busCode, fromStopId, toStopId, fareAmount, travelDate }) {
  const raw = `GRAMBUS-OFFLINE-V1|${ticketRef}|${busCode}|${Number(fromStopId)}|${Number(toStopId)}|${Number(fareAmount).toFixed(2)}|${travelDate}`;
  return createHash('sha256').update(raw).digest('hex').slice(0, 16).toUpperCase();
}

app.post('/api/tickets/offline-sync', optionalUser, async (req,res) => {
  const schema = z.object({
    ticketRef: z.string().uuid(),
    busCode: z.string(),
    fromStopId: z.coerce.number().int(),
    toStopId: z.coerce.number().int(),
    fareAmount: z.coerce.number().nonnegative(),
    travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    travelTime: z.string().min(1).max(20),
    passengerName: z.string().trim().max(120).optional().nullable(),
    passengerPhone: z.string().trim().max(20).optional().nullable(),
    isGuest: z.boolean().optional(),
    offlineSig: z.string().min(8).max(64)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid offline ticket payload' });
  const p = parsed.data;
  const expectedSig = computeOfflineSig(p);
  if (p.offlineSig.toUpperCase() !== expectedSig) {
    return res.status(400).json({ error: 'Offline ticket verification signature mismatch' });
  }
  const fareQ = await pool.query(
    `SELECT b.id AS bus_id,f.amount,f.currency,f.distance_km FROM fares f JOIN buses b ON b.id=f.bus_id
     WHERE b.bus_code=$1 AND f.from_stop_id=$2 AND f.to_stop_id=$3 AND b.active=true`,
    [p.busCode, p.fromStopId, p.toStopId]);
  if (!fareQ.rowCount) return res.status(404).json({ error: 'Route/fare not found for offline ticket' });

  const existing = await pool.query('SELECT ticket_ref,status FROM tickets WHERE ticket_ref=$1', [p.ticketRef]);
  if (existing.rowCount) {
    return res.json({ synced: true, alreadySynced: true, ticketRef: p.ticketRef, status: existing.rows[0].status });
  }
  const paymentRef = 'OFFLINE-' + p.offlineSig;
  const userId = (!p.isGuest && req.user) ? req.user.sub : null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const ins = await client.query(
      `INSERT INTO tickets(ticket_ref,bus_id,from_stop_id,to_stop_id,distance_km,fare_amount,currency,travel_date,travel_time,user_id,passenger_name,passenger_phone,is_guest,status,payment_ref,issued_at)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'VALID',$14,NOW()) RETURNING id,ticket_ref,status`,
      [p.ticketRef, fareQ.rows[0].bus_id, p.fromStopId, p.toStopId, fareQ.rows[0].distance_km, fareQ.rows[0].amount, fareQ.rows[0].currency, p.travelDate, p.travelTime, userId, p.passengerName || null, p.passengerPhone || null, userId === null, paymentRef]);
    await client.query(
      `INSERT INTO payments(ticket_id,payment_ref,amount,status,mode) VALUES($1,$2,$3,'SUCCESS','OFFLINE_SYNC') ON CONFLICT (payment_ref) DO NOTHING`,
      [ins.rows[0].id, paymentRef, fareQ.rows[0].amount]);
    await client.query('COMMIT');
    res.status(201).json({ synced: true, ticketRef: p.ticketRef, status: 'VALID', paymentRef });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(e);
    res.status(500).json({ error: 'Failed to sync offline ticket' });
  } finally {
    client.release();
  }
});

app.post('/api/tickets/validate', requireAdmin, async (req,res) => {
  const offlineSchema = z.object({
    ticketRef: z.string().uuid(),
    busCode: z.string(),
    fromStopId: z.coerce.number().int(),
    toStopId: z.coerce.number().int(),
    fareAmount: z.coerce.number().nonnegative(),
    travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    travelTime: z.string().min(1).max(20).optional().default('06:00 AM'),
    offlineSig: z.string().min(8).max(64)
  }).optional();
  const schema=z.object({ticketRef:z.string().uuid(),offlinePayload:offlineSchema});
  const parsed=schema.safeParse(req.body);
  if(!parsed.success) return res.status(400).json({error:'Invalid ticket reference'});
  let q=await pool.query(
    `SELECT t.id,t.ticket_ref,t.status,t.fare_amount,t.currency,t.distance_km,
      TO_CHAR(t.travel_date,'YYYY-MM-DD') AS travel_date,t.travel_time,
      b.bus_code,sf.name_en AS from_en,st.name_en AS to_en
     FROM tickets t JOIN buses b ON b.id=t.bus_id
     JOIN stops sf ON sf.id=t.from_stop_id JOIN stops st ON st.id=t.to_stop_id
     WHERE t.ticket_ref=$1`,[parsed.data.ticketRef]);
  let offlineVerified = false;
  if(!q.rowCount && parsed.data.offlinePayload) {
    const op = parsed.data.offlinePayload;
    const expected = computeOfflineSig(op);
    if (op.offlineSig.toUpperCase() !== expected) {
      return res.status(400).json({ valid: false, error: 'Offline ticket signature invalid (possible tampering)' });
    }
    const fareQ = await pool.query(
      `SELECT b.id AS bus_id,f.amount,f.currency,f.distance_km FROM fares f JOIN buses b ON b.id=f.bus_id
       WHERE b.bus_code=$1 AND f.from_stop_id=$2 AND f.to_stop_id=$3 AND b.active=true`,
      [op.busCode, op.fromStopId, op.toStopId]);
    if (!fareQ.rowCount) return res.status(404).json({ valid: false, error: 'Offline ticket route not found' });
    const paymentRef = 'OFFLINE-' + op.offlineSig.toUpperCase();
    const ins = await pool.query(
      `INSERT INTO tickets(ticket_ref,bus_id,from_stop_id,to_stop_id,distance_km,fare_amount,currency,travel_date,travel_time,is_guest,status,payment_ref,issued_at)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE,'VALID',$10,NOW()) RETURNING id`,
      [op.ticketRef, fareQ.rows[0].bus_id, op.fromStopId, op.toStopId, fareQ.rows[0].distance_km, fareQ.rows[0].amount, fareQ.rows[0].currency, op.travelDate, op.travelTime, paymentRef]);
    await pool.query(
      `INSERT INTO payments(ticket_id,payment_ref,amount,status,mode) VALUES($1,$2,$3,'SUCCESS','OFFLINE_SCAN') ON CONFLICT (payment_ref) DO NOTHING`,
      [ins.rows[0].id, paymentRef, fareQ.rows[0].amount]);
    offlineVerified = true;
    q = await pool.query(
      `SELECT t.id,t.ticket_ref,t.status,t.fare_amount,t.currency,t.distance_km,
        TO_CHAR(t.travel_date,'YYYY-MM-DD') AS travel_date,t.travel_time,
        b.bus_code,sf.name_en AS from_en,st.name_en AS to_en
       FROM tickets t JOIN buses b ON b.id=t.bus_id
       JOIN stops sf ON sf.id=t.from_stop_id JOIN stops st ON st.id=t.to_stop_id
       WHERE t.ticket_ref=$1`,[op.ticketRef]);
  }
  if(!q.rowCount) return res.status(404).json({valid:false,error:'Ticket not found'});
  const t=q.rows[0];
  const valid=t.status==='VALID';
  await pool.query('INSERT INTO inspections(ticket_id,result) VALUES($1,$2)',[t.id,valid?'VALID':t.status]);
  res.json({valid,offlineVerified,ticket:{ticketRef:t.ticket_ref,status:t.status,busCode:t.bus_code,from:t.from_en,to:t.to_en,distanceKm:Number(t.distance_km),travelDate:t.travel_date,travelTime:t.travel_time,fare:t.fare_amount,currency:t.currency}});
});

app.get('/api/admin/summary',requireAdmin,async (_req,res)=>{
  const q=await pool.query(`SELECT
    (SELECT COUNT(*) FROM buses WHERE active=true) AS active_buses,
    (SELECT COUNT(*) FROM tickets) AS total_tickets,
    (SELECT COUNT(*) FROM tickets WHERE status='VALID') AS valid_tickets,
    (SELECT COALESCE(SUM(amount),0) FROM payments WHERE status='SUCCESS') AS sandbox_revenue`);
  res.json(q.rows[0]);
});
app.get('/api/admin/tickets',requireAdmin,async (_req,res)=>{
  const q=await pool.query(`SELECT t.ticket_ref,t.status,t.fare_amount,t.distance_km,t.created_at,
    TO_CHAR(t.travel_date,'YYYY-MM-DD') AS travel_date,t.travel_time,
    b.bus_code,sf.name_en AS from_stop,st.name_en AS to_stop
    FROM tickets t JOIN buses b ON b.id=t.bus_id
    JOIN stops sf ON sf.id=t.from_stop_id JOIN stops st ON st.id=t.to_stop_id
    ORDER BY t.created_at DESC LIMIT 100`);
  res.json(q.rows);
});
app.get('/api/admin/bus-qr/:busCode',requireAdmin,async(req,res)=>{
  const base=process.env.FRONTEND_URL || 'http://localhost:5173';
  const url=`${base}/?bus=${encodeURIComponent(req.params.busCode)}`;
  const dataUrl=await QRCode.toDataURL(url,{width:420,margin:2});
  res.json({url,dataUrl});
});

registerAdminRoutes(app);

app.use((err,_req,res,_next)=>{ console.error(err); res.status(500).json({error:'Unexpected server error'}); });
const port=process.env.PORT || 5000;
await initializeDatabase();
app.listen(port,'0.0.0.0',()=>console.log(`GramBus API listening on port ${port}`));
