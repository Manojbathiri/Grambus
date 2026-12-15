import { z } from 'zod';
import { pool } from './db.js';
import { requireAdmin } from './auth.js';

function roadDistanceKm(a, b) {
  if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return 10.0;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const cosVal = Math.min(1, Math.max(-1,
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng)) +
    Math.sin(toRad(a.lat)) * Math.sin(toRad(b.lat))
  ));
  return Math.round(Math.max(4.0, 6371 * Math.acos(cosVal) * 1.35) * 10) / 10;
}

function calcFare(distKm, serviceType) {
  if (serviceType === 'ULTRA_DELUXE') return Math.max(25, Math.round((distKm * 2.25) / 5) * 5);
  if (serviceType === 'EXPRESS') return Math.max(15, Math.round((distKm * 1.55) / 5) * 5);
  return Math.max(10, Math.round((distKm * 1.15) / 5) * 5);
}

export function registerAdminRoutes(app) {
  // Public passenger complaint submission
  app.post('/api/complaints', async (req, res) => {
    const schema = z.object({
      passengerName: z.string().trim().max(120).optional().default('Anonymous'),
      passengerPhone: z.string().trim().max(20).optional().default(''),
      busCode: z.string().trim().max(60).optional().default(''),
      category: z.string().trim().max(60).optional().default('GENERAL'),
      message: z.string().trim().min(5).max(1000)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please enter complaint details (min 5 characters)' });
    const d = parsed.data;
    const q = await pool.query(
      `INSERT INTO complaints(passenger_name,passenger_phone,bus_code,category,message)
       VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [d.passengerName || 'Anonymous', d.passengerPhone, d.busCode, d.category, d.message]);
    res.status(201).json(q.rows[0]);
  });

  // 1. Overview KPIs + Daily/Monthly Revenue Series
  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    const [kpiQ, dailyQ, monthlyQ, svcQ] = await Promise.all([
      pool.query(`SELECT
        (SELECT COUNT(*)::int FROM buses WHERE active=true) AS active_buses,
        (SELECT COUNT(*)::int FROM buses) AS total_buses,
        (SELECT COUNT(*)::int FROM stops) AS total_stops,
        (SELECT COUNT(*)::int FROM tickets) AS total_tickets,
        (SELECT COUNT(*)::int FROM tickets WHERE status='VALID') AS valid_tickets,
        (SELECT COUNT(*)::int FROM tickets WHERE created_at::date = CURRENT_DATE) AS today_tickets,
        (SELECT COALESCE(SUM(amount),0)::numeric FROM payments WHERE status='SUCCESS') AS total_revenue,
        (SELECT COALESCE(SUM(amount),0)::numeric FROM payments WHERE status='SUCCESS' AND created_at::date = CURRENT_DATE) AS today_revenue,
        (SELECT COUNT(*)::int FROM users) AS total_users,
        (SELECT COUNT(*)::int FROM staff WHERE status='ACTIVE') AS active_staff,
        (SELECT COUNT(*)::int FROM complaints WHERE status <> 'RESOLVED') AS open_complaints,
        (SELECT COUNT(*)::int FROM inspections) AS total_qr_scans`),
      pool.query(`SELECT TO_CHAR(d::date,'YYYY-MM-DD') AS day,
        TO_CHAR(d::date,'DD Mon') AS label,
        COALESCE((SELECT COUNT(*)::int FROM tickets t WHERE t.created_at::date = d::date),0) AS tickets,
        COALESCE((SELECT SUM(p.amount)::numeric FROM payments p WHERE p.status='SUCCESS' AND p.created_at::date = d::date),0) AS revenue
        FROM generate_series(CURRENT_DATE - INTERVAL '13 days', CURRENT_DATE, INTERVAL '1 day') AS d
        ORDER BY d`),
      pool.query(`SELECT TO_CHAR(m,'YYYY-MM') AS month_key,
        TO_CHAR(m,'Mon YY') AS label,
        COALESCE((SELECT COUNT(*)::int FROM tickets t WHERE DATE_TRUNC('month',t.created_at) = DATE_TRUNC('month',m)),0) AS tickets,
        COALESCE((SELECT SUM(p.amount)::numeric FROM payments p WHERE p.status='SUCCESS' AND DATE_TRUNC('month',p.created_at) = DATE_TRUNC('month',m)),0) AS revenue
        FROM generate_series(DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months', DATE_TRUNC('month', CURRENT_DATE), INTERVAL '1 month') AS m
        ORDER BY m`),
      pool.query(`SELECT b.service_type,
        COUNT(DISTINCT b.id)::int AS buses,
        COUNT(t.id)::int AS tickets,
        COALESCE(SUM(CASE WHEN t.status='VALID' THEN t.fare_amount ELSE 0 END),0)::numeric AS revenue
        FROM buses b LEFT JOIN tickets t ON t.bus_id=b.id
        GROUP BY b.service_type ORDER BY b.service_type`)
    ]);
    res.json({
      kpis: kpiQ.rows[0],
      dailySeries: dailyQ.rows.map(r => ({ ...r, revenue: Number(r.revenue) })),
      monthlySeries: monthlyQ.rows.map(r => ({ ...r, revenue: Number(r.revenue) })),
      byService: svcQ.rows.map(r => ({ ...r, revenue: Number(r.revenue) }))
    });
  });

  // 2. Buses CRUD
  app.get('/api/admin/buses', requireAdmin, async (_req, res) => {
    const q = await pool.query(
      `SELECT b.*,
        (SELECT COUNT(*)::int FROM bus_stops bs WHERE bs.bus_id=b.id) AS stop_count,
        (SELECT COUNT(*)::int FROM tickets t WHERE t.bus_id=b.id) AS ticket_count
       FROM buses b ORDER BY b.id DESC`);
    res.json(q.rows);
  });

  app.post('/api/admin/buses', requireAdmin, async (req, res) => {
    const schema = z.object({
      bus_code: z.string().trim().min(3).max(60),
      registration_number: z.string().trim().min(3).max(30),
      service_type: z.enum(['PALLE_VELUGU', 'EXPRESS', 'ULTRA_DELUXE']),
      route_name: z.string().trim().min(3).max(160),
      departure_time: z.string().trim().min(3).max(20).default('06:00 AM'),
      arrival_time: z.string().trim().min(3).max(20).default('10:00 AM'),
      frequency: z.string().trim().max(60).default('Daily'),
      driver_name: z.string().trim().max(100).default('K. Appa Rao'),
      driver_phone: z.string().trim().max(20).default('98480-10001'),
      conductor_name: z.string().trim().max(100).default('M. Satyavathi'),
      depot_name: z.string().trim().max(80).default('Paderu Depot'),
      active: z.boolean().optional().default(true)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Fill all required bus fields' });
    const d = parsed.data;
    try {
      const q = await pool.query(
        `INSERT INTO buses(bus_code,registration_number,service_type,route_name,departure_time,arrival_time,frequency,driver_name,driver_phone,conductor_name,depot_name,active)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
        [d.bus_code.toUpperCase(), d.registration_number, d.service_type, d.route_name, d.departure_time, d.arrival_time, d.frequency, d.driver_name, d.driver_phone, d.conductor_name, d.depot_name, d.active]);
      res.status(201).json(q.rows[0]);
    } catch (e) {
      if (String(e.message).includes('duplicate') || String(e.message).includes('unique')) {
        return res.status(409).json({ error: 'Bus code already exists' });
      }
      throw e;
    }
  });

  app.put('/api/admin/buses/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid bus ID' });
    const schema = z.object({
      bus_code: z.string().trim().min(3).max(60),
      registration_number: z.string().trim().min(3).max(30),
      service_type: z.enum(['PALLE_VELUGU', 'EXPRESS', 'ULTRA_DELUXE']),
      route_name: z.string().trim().min(3).max(160),
      departure_time: z.string().trim().min(3).max(20),
      arrival_time: z.string().trim().min(3).max(20),
      frequency: z.string().trim().max(60),
      driver_name: z.string().trim().max(100),
      driver_phone: z.string().trim().max(20),
      conductor_name: z.string().trim().max(100),
      depot_name: z.string().trim().max(80),
      active: z.boolean()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid bus update fields' });
    const d = parsed.data;
    const q = await pool.query(
      `UPDATE buses SET bus_code=$1,registration_number=$2,service_type=$3,route_name=$4,
        departure_time=$5,arrival_time=$6,frequency=$7,driver_name=$8,driver_phone=$9,
        conductor_name=$10,depot_name=$11,active=$12
       WHERE id=$13 RETURNING *`,
      [d.bus_code.toUpperCase(), d.registration_number, d.service_type, d.route_name, d.departure_time, d.arrival_time, d.frequency, d.driver_name, d.driver_phone, d.conductor_name, d.depot_name, d.active, id]);
    if (!q.rowCount) return res.status(404).json({ error: 'Bus not found' });
    res.json(q.rows[0]);
  });

  app.delete('/api/admin/buses/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid bus ID' });
    const tRef = await pool.query('SELECT COUNT(*)::int AS cnt FROM tickets WHERE bus_id=$1', [id]);
    if (tRef.rows[0].cnt > 0) {
      await pool.query('UPDATE buses SET active=false WHERE id=$1', [id]);
      return res.json({ deleted: false, deactivated: true, message: 'Bus has ticket history, so it was archived (set inactive).' });
    }
    const q = await pool.query('DELETE FROM buses WHERE id=$1 RETURNING id', [id]);
    if (!q.rowCount) return res.status(404).json({ error: 'Bus not found' });
    res.json({ deleted: true, id });
  });

  // 3. Manage Bus Routes & Stops
  app.get('/api/admin/stops', requireAdmin, async (_req, res) => {
    const q = await pool.query('SELECT * FROM stops ORDER BY stop_order, id');
    res.json(q.rows);
  });

  app.post('/api/admin/stops', requireAdmin, async (req, res) => {
    const schema = z.object({
      stop_code: z.string().trim().min(2).max(60),
      name_en: z.string().trim().min(2).max(160),
      name_te: z.string().trim().min(1).max(160),
      stop_order: z.coerce.number().int().min(1).default(50),
      lat: z.coerce.number().optional().nullable(),
      lng: z.coerce.number().optional().nullable()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter stop code, English name, and Telugu name' });
    const d = parsed.data;
    try {
      const q = await pool.query(
        'INSERT INTO stops(stop_code,name_en,name_te,stop_order,lat,lng) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',
        [d.stop_code.toUpperCase(), d.name_en, d.name_te, d.stop_order, d.lat ?? 18.0815, d.lng ?? 82.6606]);
      res.status(201).json(q.rows[0]);
    } catch (e) {
      if (String(e.message).includes('duplicate') || String(e.message).includes('unique')) {
        return res.status(409).json({ error: 'Stop code already exists' });
      }
      throw e;
    }
  });

  app.delete('/api/admin/stops/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid stop ID' });
    const used = await pool.query('SELECT COUNT(*)::int AS cnt FROM tickets WHERE from_stop_id=$1 OR to_stop_id=$1', [id]);
    if (used.rows[0].cnt > 0) return res.status(409).json({ error: 'Cannot delete stop because existing tickets reference it' });
    await pool.query('DELETE FROM fares WHERE from_stop_id=$1 OR to_stop_id=$1', [id]);
    await pool.query('DELETE FROM bus_stops WHERE stop_id=$1', [id]);
    const q = await pool.query('DELETE FROM stops WHERE id=$1 RETURNING id', [id]);
    if (!q.rowCount) return res.status(404).json({ error: 'Stop not found' });
    res.json({ deleted: true, id });
  });

  app.put('/api/admin/buses/:id/stops', requireAdmin, async (req, res) => {
    const busId = Number(req.params.id);
    const schema = z.object({ stopIds: z.array(z.coerce.number().int()).min(2) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Select at least 2 stops for a route' });
    const busQ = await pool.query('SELECT id,service_type FROM buses WHERE id=$1', [busId]);
    if (!busQ.rowCount) return res.status(404).json({ error: 'Bus not found' });
    const uniqueStopIds = [...new Set(parsed.data.stopIds)];
    const stopsQ = await pool.query('SELECT id,lat,lng FROM stops WHERE id = ANY($1::bigint[])', [uniqueStopIds]);
    const stopMap = new Map(stopsQ.rows.map(s => [Number(s.id), s]));

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM bus_stops WHERE bus_id=$1', [busId]);
      for (const sid of uniqueStopIds) {
        await client.query('INSERT INTO bus_stops(bus_id,stop_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [busId, sid]);
      }
      // Auto-populate fares for any newly linked stop pairs
      for (const s1Id of uniqueStopIds) {
        for (const s2Id of uniqueStopIds) {
          if (s1Id === s2Id) continue;
          const dist = roadDistanceKm(stopMap.get(s1Id), stopMap.get(s2Id));
          const amt = calcFare(dist, busQ.rows[0].service_type);
          await client.query(
            `INSERT INTO fares(bus_id,from_stop_id,to_stop_id,distance_km,amount)
             VALUES($1,$2,$3,$4,$5) ON CONFLICT (bus_id,from_stop_id,to_stop_id) DO NOTHING`,
            [busId, s1Id, s2Id, dist, amt]);
        }
      }
      await client.query('COMMIT');
      res.json({ updated: true, busId, stopCount: uniqueStopIds.length });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  });

  // 4. Set Ticket Prices (Fares)
  app.get('/api/admin/fares', requireAdmin, async (req, res) => {
    const busCode = String(req.query.busCode || '');
    const q = busCode
      ? await pool.query(
          `SELECT f.id,f.bus_id,b.bus_code,b.service_type,f.from_stop_id,f.to_stop_id,
            sf.name_en AS from_stop,st.name_en AS to_stop,f.distance_km,f.amount,f.currency
           FROM fares f JOIN buses b ON b.id=f.bus_id
           JOIN stops sf ON sf.id=f.from_stop_id JOIN stops st ON st.id=f.to_stop_id
           WHERE b.bus_code=$1 ORDER BY sf.stop_order,st.stop_order LIMIT 200`, [busCode])
      : await pool.query(
          `SELECT f.id,f.bus_id,b.bus_code,b.service_type,f.from_stop_id,f.to_stop_id,
            sf.name_en AS from_stop,st.name_en AS to_stop,f.distance_km,f.amount,f.currency
           FROM fares f JOIN buses b ON b.id=f.bus_id
           JOIN stops sf ON sf.id=f.from_stop_id JOIN stops st ON st.id=f.to_stop_id
           ORDER BY f.id DESC LIMIT 120`);
    res.json(q.rows);
  });

  app.put('/api/admin/fares/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const schema = z.object({
      amount: z.coerce.number().min(0).max(5000),
      distance_km: z.coerce.number().min(0.5).max(2000).optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter a valid ticket price' });
    const q = parsed.data.distance_km != null
      ? await pool.query('UPDATE fares SET amount=$1,distance_km=$2 WHERE id=$3 RETURNING *', [parsed.data.amount, parsed.data.distance_km, id])
      : await pool.query('UPDATE fares SET amount=$1 WHERE id=$2 RETURNING *', [parsed.data.amount, id]);
    if (!q.rowCount) return res.status(404).json({ error: 'Fare record not found' });
    res.json(q.rows[0]);
  });

  app.post('/api/admin/fares', requireAdmin, async (req, res) => {
    const schema = z.object({
      bus_id: z.coerce.number().int(),
      from_stop_id: z.coerce.number().int(),
      to_stop_id: z.coerce.number().int(),
      amount: z.coerce.number().min(0).max(5000),
      distance_km: z.coerce.number().min(0.5).max(2000).default(10)
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || parsed.data.from_stop_id === parsed.data.to_stop_id) {
      return res.status(400).json({ error: 'Choose bus, two different stops, and a valid price' });
    }
    const d = parsed.data;
    const q = await pool.query(
      `INSERT INTO fares(bus_id,from_stop_id,to_stop_id,distance_km,amount)
       VALUES($1,$2,$3,$4,$5)
       ON CONFLICT (bus_id,from_stop_id,to_stop_id) DO UPDATE SET amount=EXCLUDED.amount,distance_km=EXCLUDED.distance_km
       RETURNING *`,
      [d.bus_id, d.from_stop_id, d.to_stop_id, d.distance_km, d.amount]);
    res.status(201).json(q.rows[0]);
  });

  // 5. QR Ticket Transactions & Bookings Feed
  app.get('/api/admin/transactions', requireAdmin, async (_req, res) => {
    const q = await pool.query(
      `SELECT t.ticket_ref,t.status,t.fare_amount,t.distance_km,t.payment_ref,t.created_at,t.issued_at,
        TO_CHAR(t.travel_date,'YYYY-MM-DD') AS travel_date,t.travel_time,
        COALESCE(t.passenger_name, u.name, 'Guest Passenger') AS passenger_name,
        t.is_guest,
        b.bus_code,b.service_type,b.registration_number,
        sf.name_en AS from_stop,st.name_en AS to_stop,
        COALESCE(p.mode, 'SANDBOX') AS payment_mode,
        (SELECT COUNT(*)::int FROM inspections i WHERE i.ticket_id=t.id) AS scan_count
       FROM tickets t
       JOIN buses b ON b.id=t.bus_id
       JOIN stops sf ON sf.id=t.from_stop_id
       JOIN stops st ON st.id=t.to_stop_id
       LEFT JOIN users u ON u.id=t.user_id
       LEFT JOIN payments p ON p.ticket_id=t.id AND p.status='SUCCESS'
       ORDER BY t.created_at DESC LIMIT 150`);
    res.json(q.rows);
  });

  // 6. Passenger Complaints
  app.get('/api/admin/complaints', requireAdmin, async (_req, res) => {
    const q = await pool.query('SELECT * FROM complaints ORDER BY created_at DESC LIMIT 100');
    res.json(q.rows);
  });

  app.patch('/api/admin/complaints/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']),
      admin_reply: z.string().trim().max(1000).optional().default('')
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid complaint update' });
    const q = await pool.query(
      'UPDATE complaints SET status=$1,admin_reply=$2 WHERE id=$3 RETURNING *',
      [parsed.data.status, parsed.data.admin_reply, id]);
    if (!q.rowCount) return res.status(404).json({ error: 'Complaint not found' });
    res.json(q.rows[0]);
  });

  app.delete('/api/admin/complaints/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const q = await pool.query('DELETE FROM complaints WHERE id=$1 RETURNING id', [id]);
    if (!q.rowCount) return res.status(404).json({ error: 'Complaint not found' });
    res.json({ deleted: true, id });
  });

  // 7. Live Fleet Tracking (all active buses)
  app.get('/api/admin/fleet-live', requireAdmin, async (_req, res) => {
    const [busesQ, stopsQ] = await Promise.all([
      pool.query('SELECT id,bus_code,registration_number,service_type,route_name,departure_time,arrival_time,driver_name,driver_phone,conductor_name,depot_name FROM buses WHERE active=true ORDER BY id'),
      pool.query(
        `SELECT bs.bus_id,s.id,s.name_en,s.stop_order,s.lat,s.lng
         FROM bus_stops bs JOIN stops s ON s.id=bs.stop_id ORDER BY bs.bus_id,s.stop_order`)
    ]);
    const byBus = new Map();
    for (const row of stopsQ.rows) {
      if (!byBus.has(row.bus_id)) byBus.set(row.bus_id, []);
      byBus.get(row.bus_id).push(row);
    }
    const nowSec = Math.floor(Date.now() / 1000);
    const fleet = busesQ.rows.map(b => {
      const stops = byBus.get(b.id) || [];
      if (!stops.length) return null;
      const segSec = 45;
      const totalSeg = Math.max(1, stops.length - 1);
      const pos = (nowSec + Number(b.id) * 47) % (totalSeg * segSec);
      const idx = Math.min(stops.length - 1, Math.floor(pos / segSec));
      const nextIdx = Math.min(stops.length - 1, idx + 1);
      const frac = (pos % segSec) / segSec;
      const cur = stops[idx], nxt = stops[nextIdx];
      const lat = Number(((cur.lat ?? 18.0815) + ((nxt.lat ?? cur.lat ?? 18.0815) - (cur.lat ?? 18.0815)) * frac).toFixed(5));
      const lng = Number(((cur.lng ?? 82.6606) + ((nxt.lng ?? cur.lng ?? 82.6606) - (cur.lng ?? 82.6606)) * frac).toFixed(5));
      const delayMins = (Number(b.id) % 3 === 0) ? 8 : (Number(b.id) % 4 === 0 ? 5 : 0);
      const speedBase = b.service_type === 'PALLE_VELUGU' ? 32 : b.service_type === 'EXPRESS' ? 40 : 46;
      return {
        ...b,
        lat,
        lng,
        speedKmh: speedBase + ((nowSec + Number(b.id)) % 9),
        status: delayMins > 0 ? 'DELAYED' : 'ON_GOING',
        delayMins,
        currentStop: cur.name_en,
        nextStop: nxt.name_en,
        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      };
    }).filter(Boolean);
    res.json(fleet);
  });

  // 8. Daily & Monthly Reports
  app.get('/api/admin/reports', requireAdmin, async (req, res) => {
    const period = req.query.period === 'monthly' ? 'monthly' : 'daily';
    if (period === 'monthly') {
      const q = await pool.query(
        `SELECT TO_CHAR(m,'YYYY-MM') AS period_key, TO_CHAR(m,'Month YYYY') AS label,
          COALESCE((SELECT COUNT(*)::int FROM tickets t WHERE DATE_TRUNC('month',t.created_at)=DATE_TRUNC('month',m)),0) AS total_bookings,
          COALESCE((SELECT COUNT(*)::int FROM tickets t WHERE t.status='VALID' AND DATE_TRUNC('month',t.created_at)=DATE_TRUNC('month',m)),0) AS valid_tickets,
          COALESCE((SELECT SUM(p.amount)::numeric FROM payments p WHERE p.status='SUCCESS' AND DATE_TRUNC('month',p.created_at)=DATE_TRUNC('month',m)),0) AS total_revenue,
          COALESCE((SELECT COUNT(*)::int FROM inspections i WHERE DATE_TRUNC('month',i.inspected_at)=DATE_TRUNC('month',m)),0) AS qr_scans
         FROM generate_series(DATE_TRUNC('month',CURRENT_DATE) - INTERVAL '5 months', DATE_TRUNC('month',CURRENT_DATE), INTERVAL '1 month') AS m
         ORDER BY m DESC`);
      return res.json({ period, rows: q.rows.map(r => ({ ...r, total_revenue: Number(r.total_revenue) })) });
    }
    const q = await pool.query(
      `SELECT TO_CHAR(d::date,'YYYY-MM-DD') AS period_key, TO_CHAR(d::date,'DD Mon YYYY') AS label,
        COALESCE((SELECT COUNT(*)::int FROM tickets t WHERE t.created_at::date=d::date),0) AS total_bookings,
        COALESCE((SELECT COUNT(*)::int FROM tickets t WHERE t.status='VALID' AND t.created_at::date=d::date),0) AS valid_tickets,
        COALESCE((SELECT SUM(p.amount)::numeric FROM payments p WHERE p.status='SUCCESS' AND p.created_at::date=d::date),0) AS total_revenue,
        COALESCE((SELECT COUNT(*)::int FROM inspections i WHERE i.inspected_at::date=d::date),0) AS qr_scans
       FROM generate_series(CURRENT_DATE - INTERVAL '13 days', CURRENT_DATE, INTERVAL '1 day') AS d
       ORDER BY d DESC`);
    res.json({ period, rows: q.rows.map(r => ({ ...r, total_revenue: Number(r.total_revenue) })) });
  });

  // 9. Manage Users & Staff
  app.get('/api/admin/users', requireAdmin, async (_req, res) => {
    const q = await pool.query(
      `SELECT u.id,u.name,u.phone,u.email,u.created_at,
        (SELECT COUNT(*)::int FROM tickets t WHERE t.user_id=u.id) AS ticket_count
       FROM users u ORDER BY u.created_at DESC LIMIT 200`);
    res.json(q.rows);
  });

  app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid user ID' });
    await pool.query('UPDATE tickets SET user_id=NULL WHERE user_id=$1', [id]);
    const q = await pool.query('DELETE FROM users WHERE id=$1 RETURNING id', [id]);
    if (!q.rowCount) return res.status(404).json({ error: 'User not found' });
    res.json({ deleted: true, id });
  });

  app.get('/api/admin/staff', requireAdmin, async (_req, res) => {
    const q = await pool.query('SELECT * FROM staff ORDER BY id DESC');
    res.json(q.rows);
  });

  app.post('/api/admin/staff', requireAdmin, async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      role: z.enum(['DRIVER', 'CONDUCTOR', 'INSPECTOR', 'DEPOT_MANAGER']),
      phone: z.string().trim().max(20).default(''),
      depot_name: z.string().trim().max(80).default('Paderu Depot'),
      assigned_bus_code: z.string().trim().max(60).default(''),
      status: z.enum(['ACTIVE', 'ON_LEAVE']).default('ACTIVE')
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter valid staff details' });
    const d = parsed.data;
    const q = await pool.query(
      'INSERT INTO staff(name,role,phone,depot_name,assigned_bus_code,status) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',
      [d.name, d.role, d.phone, d.depot_name, d.assigned_bus_code, d.status]);
    res.status(201).json(q.rows[0]);
  });

  app.put('/api/admin/staff/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      role: z.enum(['DRIVER', 'CONDUCTOR', 'INSPECTOR', 'DEPOT_MANAGER']),
      phone: z.string().trim().max(20).default(''),
      depot_name: z.string().trim().max(80).default('Paderu Depot'),
      assigned_bus_code: z.string().trim().max(60).default(''),
      status: z.enum(['ACTIVE', 'ON_LEAVE']).default('ACTIVE')
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid staff update' });
    const d = parsed.data;
    const q = await pool.query(
      'UPDATE staff SET name=$1,role=$2,phone=$3,depot_name=$4,assigned_bus_code=$5,status=$6 WHERE id=$7 RETURNING *',
      [d.name, d.role, d.phone, d.depot_name, d.assigned_bus_code, d.status, id]);
    if (!q.rowCount) return res.status(404).json({ error: 'Staff member not found' });
    res.json(q.rows[0]);
  });

  app.delete('/api/admin/staff/:id', requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const q = await pool.query('DELETE FROM staff WHERE id=$1 RETURNING id', [id]);
    if (!q.rowCount) return res.status(404).json({ error: 'Staff member not found' });
    res.json({ deleted: true, id });
  });
}
