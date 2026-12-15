-- Alluri Sitharama Raju (ASR) District sample buses, stops, and fares (educational prototype)

-- Remove legacy placeholder bus_stops/fares/stops if unused by existing tickets
DELETE FROM bus_stops
WHERE stop_id IN (SELECT id FROM stops WHERE stop_code IN ('STOP-001','STOP-002','STOP-003','STOP-004'));

DELETE FROM fares
WHERE from_stop_id IN (SELECT id FROM stops WHERE stop_code IN ('STOP-001','STOP-002','STOP-003','STOP-004'))
   OR to_stop_id IN (SELECT id FROM stops WHERE stop_code IN ('STOP-001','STOP-002','STOP-003','STOP-004'));

DELETE FROM stops
WHERE stop_code IN ('STOP-001','STOP-002','STOP-003','STOP-004')
  AND id NOT IN (SELECT from_stop_id FROM tickets UNION SELECT to_stop_id FROM tickets);

-- Buses across Alluri Sitharama Raju (ASR) District with scheduled departure/arrival times
INSERT INTO buses (bus_code, registration_number, service_type, route_name, departure_time, arrival_time, frequency) VALUES
('BUS-ARAKU-001',       'AP 39 ASR 0001', 'EXPRESS',      'Alluri Sitharama Raju District – All Bus Stops (Paderu · Araku · Chintapalle · Rampachodavaram · Chinturu)', '06:00 AM', '02:30 PM', 'Daily · Every 2 hrs'),
('BUS-PADERU-002',      'AP 39 ASR 0002', 'PALLE_VELUGU', 'Borra Caves – Ananthagiri – Araku Valley – Dumbriguda – Hukumpeta – Paderu',                                 '06:30 AM', '09:30 AM', 'Daily · Every 1 hr'),
('BUS-PADERU-003',      'AP 39 ASR 0003', 'PALLE_VELUGU', 'Paderu – Minumuluru – Pedabayalu – Munchingiputtu – Sujanakota – G. Madugula',                               '07:00 AM', '10:15 AM', 'Daily · Every 2 hrs'),
('BUS-CHINTAPALLE-004', 'AP 39 ASR 0004', 'PALLE_VELUGU', 'Paderu – Lothugedda – Lambasingi – Tajangi – Chintapalle – G.K. Veedhi – Darakonda – Sileru',                '07:30 AM', '11:30 AM', 'Daily · Every 1.5 hrs'),
('BUS-KOYYURU-005',     'AP 39 ASR 0005', 'PALLE_VELUGU', 'Chintapalle – Downuru – Koyyuru – Rajavommangi – Addateegala – Gangavaram',                                  '08:00 AM', '11:45 AM', 'Daily · Every 2 hrs'),
('BUS-RAMPA-006',       'AP 39 ASR 0006', 'EXPRESS',      'Rampachodavaram – Devipatnam – Gangavaram – Addateegala – Y. Ramavaram – Rajavommangi – Maredumilli',        '08:30 AM', '12:30 PM', 'Daily · Every 1.5 hrs'),
('BUS-CHINTURU-007',       'AP 39 ASR 0007', 'EXPRESS',      'Rampachodavaram – Maredumilli – Valamuru – Donkarayi – Mothugudem – Chinturu – Kunavaram – V.R. Puram – Yetapaka', '09:00 AM', '01:30 PM', 'Daily · Every 2 hrs'),
('BUS-ASR-HQ-008',         'AP 39 ASR 0008', 'EXPRESS',      'Paderu – Chintapalle – Sileru – Donkarayi – Mothugudem – Maredumilli – Rampachodavaram',                     '05:30 AM', '12:00 PM', 'Daily · Morning & Afternoon'),
('BUS-ARAKU-009',          'AP 39 ASR 0009', 'EXPRESS',      'Ananthagiri – Borra Caves – Sunkarametta – Araku Valley – Padmapuram – Dumbriguda',                          '07:15 AM', '10:00 AM', 'Daily · Tourist Express'),
('BUS-LAMBASINGI-010',     'AP 39 ASR 0010', 'PALLE_VELUGU', 'Paderu – Lothugedda – Lambasingi – Tajangi – Chintapalle',                                                   '06:15 AM', '09:00 AM', 'Daily · Early Morning'),
('BUS-SILERU-011',         'AP 39 ASR 0011', 'EXPRESS',      'Chintapalle – G.K. Veedhi – Darakonda – Sileru – Donkarayi – Mothugudem',                                    '06:45 AM', '11:15 AM', 'Daily · Morning & Evening'),
('BUS-MUNCHINGIPUTTU-012', 'AP 39 ASR 0012', 'PALLE_VELUGU', 'Araku Valley – Dumbriguda – Hukumpeta – Paderu – Pedabayalu – Munchingiputtu – Sujanakota',                  '07:45 AM', '11:00 AM', 'Daily · Every 2 hrs'),
('BUS-GMADUGULA-013',      'AP 39 ASR 0013', 'PALLE_VELUGU', 'Paderu – Minumuluru – G. Madugula – Lothugedda – Chintapalle',                                               '08:15 AM', '11:30 AM', 'Daily · Every 2 hrs'),
('BUS-MAREDUMILLI-014',    'AP 39 ASR 0014', 'EXPRESS',      'Rampachodavaram – Maredumilli – Valamuru – Donkarayi – Sileru',                                              '09:30 AM', '12:15 PM', 'Daily · Eco-Tourism Shuttle'),
('BUS-ADDATEEGALA-015',    'AP 39 ASR 0015', 'PALLE_VELUGU', 'Rampachodavaram – Gangavaram – Addateegala – Y. Ramavaram – Rajavommangi – Koyyuru',                         '10:00 AM', '01:15 PM', 'Daily · Every 1.5 hrs'),
('BUS-DEVIPATNAM-016',     'AP 39 ASR 0016', 'PALLE_VELUGU', 'Devipatnam – Rampachodavaram – Gangavaram – Addateegala',                                                    '10:30 AM', '01:00 PM', 'Daily · Every 2 hrs'),
('BUS-YETAPAKA-017',       'AP 39 ASR 0017', 'PALLE_VELUGU', 'Chinturu – Kunavaram – V.R. Puram – Yetapaka',                                                               '11:00 AM', '02:30 PM', 'Daily · Every 1 hr'),
('BUS-PADERU-EVE-018',     'AP 39 ASR 0018', 'EXPRESS',      'Paderu – Hukumpeta – Dumbriguda – Araku Valley – Sunkarametta – Borra Caves – Ananthagiri',                  '02:00 PM', '05:15 PM', 'Daily · Afternoon Express'),
('BUS-CHINTAPALLE-EVE-019','AP 39 ASR 0019', 'PALLE_VELUGU', 'Chintapalle – Tajangi – Lambasingi – Lothugedda – Paderu – Minumuluru',                                      '03:30 PM', '07:00 PM', 'Daily · Evening Service'),
('BUS-ASR-EVE-020',        'AP 39 ASR 0020', 'EXPRESS',      'Rampachodavaram – Maredumilli – Mothugudem – Donkarayi – Sileru – Chintapalle – Paderu',                     '05:00 PM', '10:30 PM', 'Daily · Evening Inter-Division'),
('BUS-UD-ARAKU-021',       'AP 39 ASR 0021', 'ULTRA_DELUXE', 'Borra Caves – Ananthagiri – Sunkarametta – Araku Valley – Padmapuram – Paderu',                              '06:00 AM', '09:00 AM', 'Daily · Luxury Tourist'),
('BUS-UD-LAMBASINGI-022',  'AP 39 ASR 0022', 'ULTRA_DELUXE', 'Araku Valley – Paderu – Lothugedda – Lambasingi – Chintapalle',                                              '07:00 AM', '10:30 AM', 'Daily · Hill Comfort'),
('BUS-UD-CORRIDOR-023',    'AP 39 ASR 0023', 'ULTRA_DELUXE', 'Paderu – Chintapalle – Sileru – Donkarayi – Mothugudem – Maredumilli – Rampachodavaram',                     '08:00 AM', '02:00 PM', 'Daily · District Deluxe'),
('BUS-UD-MAREDUMILLI-024', 'AP 39 ASR 0024', 'ULTRA_DELUXE', 'Devipatnam – Rampachodavaram – Maredumilli – Donkarayi – Chinturu',                                          '09:00 AM', '12:30 PM', 'Daily · Eco Deluxe'),
('BUS-UD-CHINTURU-025',    'AP 39 ASR 0025', 'ULTRA_DELUXE', 'Rampachodavaram – Maredumilli – Mothugudem – Chinturu – Kunavaram – V.R. Puram – Yetapaka',                  '11:30 AM', '04:00 PM', 'Daily · Godavari Deluxe'),
('BUS-UD-ALL-026',          'AP 39 ASR 0026', 'ULTRA_DELUXE', 'Alluri Sitharama Raju District – Ultra Deluxe All Bus Stops (Paderu · Araku · Chintapalle · Visakhapatnam)', '04:30 PM', '10:00 PM', 'Daily · Evening Ultra Deluxe'),
('BUS-PDR-VSP-027',        'AP 39 ASR 0027', 'PALLE_VELUGU', 'Paderu – Vaddadi – Chodavaram – Anakapalle – Gajuwaka – Gopalapatnam – NAD – Visakhapatnam',                 '05:45 AM', '09:30 AM', 'Daily · Every 1 hr'),
('BUS-PDR-VSP-028',        'AP 39 ASR 0028', 'EXPRESS',      'Paderu – Vaddadi – Chodavaram – Anakapalle – Gajuwaka – NAD – Visakhapatnam (RTC Complex)',                  '06:30 AM', '09:45 AM', 'Daily · Every 45 mins'),
('BUS-UD-PDR-VSP-029',     'AP 39 ASR 0029', 'ULTRA_DELUXE', 'Paderu – Chodavaram – Anakapalle – Sabbavaram – Gopalapatnam – NAD – Visakhapatnam (RTC Complex)',           '07:30 AM', '10:30 AM', 'Daily · Morning & Evening Deluxe'),
('BUS-VSP-PDR-030',        'AP 39 ASR 0030', 'EXPRESS',      'Visakhapatnam (RTC Complex) – NAD – Gajuwaka – Anakapalle – Chodavaram – Vaddadi – Paderu',                  '04:30 PM', '07:45 PM', 'Daily · Evening Return')
ON CONFLICT (bus_code) DO UPDATE SET
  registration_number = EXCLUDED.registration_number,
  service_type = EXCLUDED.service_type,
  route_name = EXCLUDED.route_name,
  departure_time = EXCLUDED.departure_time,
  arrival_time = EXCLUDED.arrival_time,
  frequency = EXCLUDED.frequency,
  active = TRUE;

-- All 22 Mandals, Major ASR District Stops & Paderu–Visakhapatnam Stops (with GPS coordinates for km calculation)
INSERT INTO stops (stop_code, name_en, name_te, stop_order, lat, lng) VALUES
('ASR-STOP-01', 'Ananthagiri',                                        'అనంతగిరి',                                            1,  18.2342, 83.0124),
('ASR-STOP-02', 'Borra Caves',                                        'బొర్రా గుహలు',                                        2,  18.2804, 83.0385),
('ASR-STOP-03', 'Sunkarametta',                                       'సుంకరమెట్ట',                                          3,  18.2736, 82.9684),
('ASR-STOP-04', 'Araku Valley',                                       'అరకులోయ',                                             4,  18.3273, 82.8775),
('ASR-STOP-05', 'Padmapuram',                                         'పద్మాపురం',                                           5,  18.3346, 82.8614),
('ASR-STOP-06', 'Dumbriguda',                                         'డుంబ్రిగుడ',                                          6,  18.2712, 82.7852),
('ASR-STOP-07', 'Hukumpeta',                                          'హుకుంపేట',                                            7,  18.1496, 82.7289),
('ASR-STOP-08', 'Paderu Bus Station',                                 'పాడేరు బస్ స్టేషన్',                                  8,  18.0815, 82.6606),
('ASR-STOP-09', 'Minumuluru',                                         'మినుములూరు',                                          9,  18.0412, 82.6331),
('ASR-STOP-10', 'Pedabayalu',                                         'పెదబయలు',                                             10, 18.2102, 82.5594),
('ASR-STOP-11', 'Munchingiputtu',                                     'ముంచంగిపుట్టు',                                       11, 18.3662, 82.5150),
('ASR-STOP-12', 'Sujanakota',                                         'సుజనకోట',                                             12, 18.3082, 82.5396),
('ASR-STOP-13', 'G. Madugula (Gangaraju Madugula)',                   'జి. మాడుగుల (గంగరాజు మాడుగుల)',                      13, 18.0156, 82.5210),
('ASR-STOP-14', 'Lothugedda',                                         'లోతుగెడ్డ',                                           14, 17.9022, 82.5278),
('ASR-STOP-15', 'Lambasingi',                                         'లంబసింగి',                                            15, 17.8195, 82.4936),
('ASR-STOP-16', 'Tajangi',                                            'తాజంగి',                                              16, 17.8482, 82.4310),
('ASR-STOP-17', 'Chintapalle Bus Station',                            'చింతపల్లి బస్ స్టేషన్',                               17, 17.8712, 82.3563),
('ASR-STOP-18', 'G.K. Veedhi (Gudem Kotha Veedhi)',                   'జి.కె. వీధి (గూడెం కొత్తవీధి)',                       18, 17.8618, 82.2266),
('ASR-STOP-19', 'Darakonda',                                          'దారకొండ',                                             19, 17.8669, 82.1328),
('ASR-STOP-20', 'Sileru',                                             'సీలేరు',                                              20, 18.0456, 82.0355),
('ASR-STOP-21', 'Downuru',                                            'డౌనూరు',                                              21, 17.7524, 82.3210),
('ASR-STOP-22', 'Koyyuru',                                            'కొయ్యూరు',                                            22, 17.6695, 82.2124),
('ASR-STOP-23', 'Rajavommangi',                                       'రాజవొమ్మంగి',                                         23, 17.5608, 82.1558),
('ASR-STOP-24', 'Addateegala',                                        'అడ్డతీగల',                                            24, 17.4795, 82.0229),
('ASR-STOP-25', 'Y. Ramavaram',                                       'వై. రామవరం',                                          25, 17.6486, 81.9447),
('ASR-STOP-26', 'Gangavaram',                                         'గంగవరం',                                              26, 17.3924, 81.9195),
('ASR-STOP-27', 'Rampachodavaram Bus Station',                        'రంపచోడవరం బస్ స్టేషన్',                              27, 17.4414, 81.7764),
('ASR-STOP-28', 'Devipatnam',                                         'దేవీపట్నం',                                           28, 17.3198, 81.6690),
('ASR-STOP-29', 'Maredumilli',                                        'మారేడుమిల్లి',                                         29, 17.5966, 81.7145),
('ASR-STOP-30', 'Valamuru',                                           'వాలమూరు',                                             30, 17.6740, 81.6512),
('ASR-STOP-31', 'Donkarayi',                                          'డొంకరాయి',                                            31, 17.9345, 81.7945),
('ASR-STOP-32', 'Mothugudem',                                         'మోతుగూడెం',                                           32, 17.8350, 81.6228),
('ASR-STOP-33', 'Chinturu',                                           'చింతూరు',                                             33, 17.7429, 81.3910),
('ASR-STOP-34', 'Kunavaram',                                          'కూనవరం',                                              34, 17.5752, 81.2582),
('ASR-STOP-35', 'V.R. Puram (Vara Ramachandrapuram)',                 'వి.ఆర్. పురం (వరరామచంద్రపురం)',                       35, 17.5610, 81.3620),
('ASR-STOP-36', 'Yetapaka',                                           'ఎటపాక',                                               36, 17.6685, 80.9355),
('ASR-STOP-37', 'Paderu Ghat (Modamamba Temple)',                     'పాడేరు ఘాట్ (మోదమాంబ ఆలయం)',                          37, 18.0062, 82.7392),
('ASR-STOP-38', 'Vaddadi',                                            'వడ్డాది',                                             38, 17.8935, 82.8938),
('ASR-STOP-39', 'Chodavaram',                                         'చోడవరం',                                              39, 17.8295, 82.9369),
('ASR-STOP-40', 'Anakapalle',                                         'అనకాపల్లి',                                           40, 17.6896, 83.0024),
('ASR-STOP-41', 'Sabbavaram',                                         'సబ్బవరం',                                             41, 17.7905, 83.1282),
('ASR-STOP-42', 'Gajuwaka',                                           'గాజువాక',                                             42, 17.6905, 83.2096),
('ASR-STOP-43', 'Gopalapatnam',                                       'గోపాలపట్నం',                                          43, 17.7512, 83.2186),
('ASR-STOP-44', 'NAD Kotha Road',                                     'ఎన్‌ఏడీ కొత్త రోడ్డు',                                44, 17.7448, 83.2314),
('ASR-STOP-45', 'Visakhapatnam (Dwaraka Bus Station / RTC Complex)',  'విశాఖపట్నం (ద్వారకా బస్ స్టేషన్ / ఆర్టీసీ కాంప్లెక్స్)', 45, 17.7231, 83.3012)
ON CONFLICT (stop_code) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_te = EXCLUDED.name_te,
  stop_order = EXCLUDED.stop_order,
  lat = EXCLUDED.lat,
  lng = EXCLUDED.lng;

-- BUS-ARAKU-001: All 36 ASR District Bus Stops
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id
FROM buses b
CROSS JOIN stops s
WHERE b.bus_code = 'BUS-ARAKU-001'
  AND s.stop_code LIKE 'ASR-STOP-%'
ON CONFLICT DO NOTHING;

-- BUS-PADERU-002: Borra Caves - Ananthagiri - Sunkarametta - Araku Valley - Padmapuram - Dumbriguda - Hukumpeta - Paderu
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-01','ASR-STOP-02','ASR-STOP-03','ASR-STOP-04','ASR-STOP-05','ASR-STOP-06','ASR-STOP-07','ASR-STOP-08'
) WHERE b.bus_code = 'BUS-PADERU-002'
ON CONFLICT DO NOTHING;

-- BUS-PADERU-003: Paderu - Minumuluru - Pedabayalu - Munchingiputtu - Sujanakota - G. Madugula
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-09','ASR-STOP-10','ASR-STOP-11','ASR-STOP-12','ASR-STOP-13'
) WHERE b.bus_code = 'BUS-PADERU-003'
ON CONFLICT DO NOTHING;

-- BUS-CHINTAPALLE-004: Paderu - Lothugedda - Lambasingi - Tajangi - Chintapalle - G.K. Veedhi - Darakonda - Sileru
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-14','ASR-STOP-15','ASR-STOP-16','ASR-STOP-17','ASR-STOP-18','ASR-STOP-19','ASR-STOP-20'
) WHERE b.bus_code = 'BUS-CHINTAPALLE-004'
ON CONFLICT DO NOTHING;

-- BUS-KOYYURU-005: Chintapalle - Downuru - Koyyuru - Rajavommangi - Addateegala - Gangavaram
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-17','ASR-STOP-21','ASR-STOP-22','ASR-STOP-23','ASR-STOP-24','ASR-STOP-26'
) WHERE b.bus_code = 'BUS-KOYYURU-005'
ON CONFLICT DO NOTHING;

-- BUS-RAMPA-006: Rajavommangi - Addateegala - Y. Ramavaram - Gangavaram - Rampachodavaram - Devipatnam - Maredumilli
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-23','ASR-STOP-24','ASR-STOP-25','ASR-STOP-26','ASR-STOP-27','ASR-STOP-28','ASR-STOP-29'
) WHERE b.bus_code = 'BUS-RAMPA-006'
ON CONFLICT DO NOTHING;

-- BUS-CHINTURU-007: Rampachodavaram - Maredumilli - Valamuru - Donkarayi - Mothugudem - Chinturu - Kunavaram - V.R. Puram - Yetapaka
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-27','ASR-STOP-29','ASR-STOP-30','ASR-STOP-31','ASR-STOP-32','ASR-STOP-33','ASR-STOP-34','ASR-STOP-35','ASR-STOP-36'
) WHERE b.bus_code = 'BUS-CHINTURU-007'
ON CONFLICT DO NOTHING;

-- BUS-ASR-HQ-008: Paderu - Lothugedda - Lambasingi - Chintapalle - G.K. Veedhi - Sileru - Donkarayi - Mothugudem - Maredumilli - Rampachodavaram
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-14','ASR-STOP-15','ASR-STOP-17','ASR-STOP-18','ASR-STOP-20','ASR-STOP-27','ASR-STOP-29','ASR-STOP-31','ASR-STOP-32'
) WHERE b.bus_code = 'BUS-ASR-HQ-008'
ON CONFLICT DO NOTHING;

-- BUS-ARAKU-009: Ananthagiri - Borra Caves - Sunkarametta - Araku Valley - Padmapuram - Dumbriguda
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-01','ASR-STOP-02','ASR-STOP-03','ASR-STOP-04','ASR-STOP-05','ASR-STOP-06'
) WHERE b.bus_code = 'BUS-ARAKU-009'
ON CONFLICT DO NOTHING;

-- BUS-LAMBASINGI-010: Paderu - Lothugedda - Lambasingi - Tajangi - Chintapalle
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-14','ASR-STOP-15','ASR-STOP-16','ASR-STOP-17'
) WHERE b.bus_code = 'BUS-LAMBASINGI-010'
ON CONFLICT DO NOTHING;

-- BUS-SILERU-011: Chintapalle - G.K. Veedhi - Darakonda - Sileru - Donkarayi - Mothugudem
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-17','ASR-STOP-18','ASR-STOP-19','ASR-STOP-20','ASR-STOP-31','ASR-STOP-32'
) WHERE b.bus_code = 'BUS-SILERU-011'
ON CONFLICT DO NOTHING;

-- BUS-MUNCHINGIPUTTU-012: Araku Valley - Dumbriguda - Hukumpeta - Paderu - Pedabayalu - Munchingiputtu - Sujanakota
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-04','ASR-STOP-06','ASR-STOP-07','ASR-STOP-08','ASR-STOP-10','ASR-STOP-11','ASR-STOP-12'
) WHERE b.bus_code = 'BUS-MUNCHINGIPUTTU-012'
ON CONFLICT DO NOTHING;

-- BUS-GMADUGULA-013: Paderu - Minumuluru - G. Madugula - Lothugedda - Chintapalle
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-09','ASR-STOP-13','ASR-STOP-14','ASR-STOP-17'
) WHERE b.bus_code = 'BUS-GMADUGULA-013'
ON CONFLICT DO NOTHING;

-- BUS-MAREDUMILLI-014: Rampachodavaram - Maredumilli - Valamuru - Donkarayi - Sileru
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-20','ASR-STOP-27','ASR-STOP-29','ASR-STOP-30','ASR-STOP-31'
) WHERE b.bus_code = 'BUS-MAREDUMILLI-014'
ON CONFLICT DO NOTHING;

-- BUS-ADDATEEGALA-015: Rampachodavaram - Gangavaram - Addateegala - Y. Ramavaram - Rajavommangi - Koyyuru
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-22','ASR-STOP-23','ASR-STOP-24','ASR-STOP-25','ASR-STOP-26','ASR-STOP-27'
) WHERE b.bus_code = 'BUS-ADDATEEGALA-015'
ON CONFLICT DO NOTHING;

-- BUS-DEVIPATNAM-016: Devipatnam - Rampachodavaram - Gangavaram - Addateegala
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-24','ASR-STOP-26','ASR-STOP-27','ASR-STOP-28'
) WHERE b.bus_code = 'BUS-DEVIPATNAM-016'
ON CONFLICT DO NOTHING;

-- BUS-YETAPAKA-017: Chinturu - Kunavaram - V.R. Puram - Yetapaka
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-33','ASR-STOP-34','ASR-STOP-35','ASR-STOP-36'
) WHERE b.bus_code = 'BUS-YETAPAKA-017'
ON CONFLICT DO NOTHING;

-- BUS-PADERU-EVE-018: Paderu - Hukumpeta - Dumbriguda - Araku Valley - Sunkarametta - Borra Caves - Ananthagiri
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-01','ASR-STOP-02','ASR-STOP-03','ASR-STOP-04','ASR-STOP-06','ASR-STOP-07','ASR-STOP-08'
) WHERE b.bus_code = 'BUS-PADERU-EVE-018'
ON CONFLICT DO NOTHING;

-- BUS-CHINTAPALLE-EVE-019: Chintapalle - Tajangi - Lambasingi - Lothugedda - Paderu - Minumuluru
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-09','ASR-STOP-14','ASR-STOP-15','ASR-STOP-16','ASR-STOP-17'
) WHERE b.bus_code = 'BUS-CHINTAPALLE-EVE-019'
ON CONFLICT DO NOTHING;

-- BUS-ASR-EVE-020: Rampachodavaram - Maredumilli - Mothugudem - Donkarayi - Sileru - Chintapalle - Paderu
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-17','ASR-STOP-20','ASR-STOP-27','ASR-STOP-29','ASR-STOP-31','ASR-STOP-32'
) WHERE b.bus_code = 'BUS-ASR-EVE-020'
ON CONFLICT DO NOTHING;

-- BUS-UD-ARAKU-021: Borra Caves - Ananthagiri - Sunkarametta - Araku Valley - Padmapuram - Paderu
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-01','ASR-STOP-02','ASR-STOP-03','ASR-STOP-04','ASR-STOP-05','ASR-STOP-08'
) WHERE b.bus_code = 'BUS-UD-ARAKU-021'
ON CONFLICT DO NOTHING;

-- BUS-UD-LAMBASINGI-022: Araku Valley - Paderu - Lothugedda - Lambasingi - Chintapalle
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-04','ASR-STOP-08','ASR-STOP-14','ASR-STOP-15','ASR-STOP-17'
) WHERE b.bus_code = 'BUS-UD-LAMBASINGI-022'
ON CONFLICT DO NOTHING;

-- BUS-UD-CORRIDOR-023: Paderu - Chintapalle - Sileru - Donkarayi - Mothugudem - Maredumilli - Rampachodavaram
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-17','ASR-STOP-20','ASR-STOP-27','ASR-STOP-29','ASR-STOP-31','ASR-STOP-32'
) WHERE b.bus_code = 'BUS-UD-CORRIDOR-023'
ON CONFLICT DO NOTHING;

-- BUS-UD-MAREDUMILLI-024: Devipatnam - Rampachodavaram - Maredumilli - Donkarayi - Chinturu
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-27','ASR-STOP-28','ASR-STOP-29','ASR-STOP-31','ASR-STOP-33'
) WHERE b.bus_code = 'BUS-UD-MAREDUMILLI-024'
ON CONFLICT DO NOTHING;

-- BUS-UD-CHINTURU-025: Rampachodavaram - Maredumilli - Mothugudem - Chinturu - Kunavaram - V.R. Puram - Yetapaka
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-27','ASR-STOP-29','ASR-STOP-32','ASR-STOP-33','ASR-STOP-34','ASR-STOP-35','ASR-STOP-36'
) WHERE b.bus_code = 'BUS-UD-CHINTURU-025'
ON CONFLICT DO NOTHING;

-- BUS-UD-ALL-026: All ASR District & Paderu–Visakhapatnam Bus Stops (Ultra Deluxe)
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id
FROM buses b
CROSS JOIN stops s
WHERE b.bus_code = 'BUS-UD-ALL-026'
  AND s.stop_code LIKE 'ASR-STOP-%'
ON CONFLICT DO NOTHING;

-- BUS-PDR-VSP-027 (Palle Velugu): Paderu - Paderu Ghat - Vaddadi - Chodavaram - Anakapalle - Gajuwaka - Gopalapatnam - NAD - Visakhapatnam
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-37','ASR-STOP-38','ASR-STOP-39','ASR-STOP-40','ASR-STOP-42','ASR-STOP-43','ASR-STOP-44','ASR-STOP-45'
) WHERE b.bus_code = 'BUS-PDR-VSP-027'
ON CONFLICT DO NOTHING;

-- BUS-PDR-VSP-028 (Express): Paderu - Paderu Ghat - Vaddadi - Chodavaram - Anakapalle - Gajuwaka - NAD - Visakhapatnam
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-37','ASR-STOP-38','ASR-STOP-39','ASR-STOP-40','ASR-STOP-42','ASR-STOP-44','ASR-STOP-45'
) WHERE b.bus_code = 'BUS-PDR-VSP-028'
ON CONFLICT DO NOTHING;

-- BUS-UD-PDR-VSP-029 (Ultra Deluxe): Paderu - Vaddadi - Chodavaram - Anakapalle - Sabbavaram - Gopalapatnam - NAD - Visakhapatnam
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-38','ASR-STOP-39','ASR-STOP-40','ASR-STOP-41','ASR-STOP-43','ASR-STOP-44','ASR-STOP-45'
) WHERE b.bus_code = 'BUS-UD-PDR-VSP-029'
ON CONFLICT DO NOTHING;

-- BUS-VSP-PDR-030 (Express Evening Return): Visakhapatnam - NAD - Gajuwaka - Anakapalle - Chodavaram - Vaddadi - Paderu Ghat - Paderu
INSERT INTO bus_stops (bus_id, stop_id)
SELECT b.id, s.id FROM buses b JOIN stops s ON s.stop_code IN (
  'ASR-STOP-08','ASR-STOP-37','ASR-STOP-38','ASR-STOP-39','ASR-STOP-40','ASR-STOP-42','ASR-STOP-44','ASR-STOP-45'
) WHERE b.bus_code = 'BUS-VSP-PDR-030'
ON CONFLICT DO NOTHING;

-- Bidirectional sample road distances (km) and distance-based fares for all stop pairs on each bus
WITH pair_distances AS (
  SELECT
    b.id AS bus_id,
    b.service_type,
    s1.id AS from_stop_id,
    s2.id AS to_stop_id,
    ROUND(
      GREATEST(
        4.0,
        (6371.0 * ACOS(
          LEAST(1.0, GREATEST(-1.0,
            COS(RADIANS(s1.lat)) * COS(RADIANS(s2.lat)) * COS(RADIANS(s2.lng) - RADIANS(s1.lng))
            + SIN(RADIANS(s1.lat)) * SIN(RADIANS(s2.lat))
          ))
        )) * 1.35
      )::numeric,
      1
    ) AS dist_km
  FROM buses b
  JOIN bus_stops bs1 ON bs1.bus_id = b.id
  JOIN bus_stops bs2 ON bs2.bus_id = b.id
  JOIN stops s1 ON s1.id = bs1.stop_id
  JOIN stops s2 ON s2.id = bs2.stop_id
  WHERE s1.id <> s2.id
)
INSERT INTO fares (bus_id, from_stop_id, to_stop_id, distance_km, amount)
SELECT
  bus_id,
  from_stop_id,
  to_stop_id,
  dist_km,
  CASE
    WHEN service_type = 'ULTRA_DELUXE'
      THEN GREATEST(25, ROUND((dist_km * 2.25) / 5.0) * 5)
    WHEN service_type = 'EXPRESS'
      THEN GREATEST(15, ROUND((dist_km * 1.55) / 5.0) * 5)
    ELSE
      GREATEST(10, ROUND((dist_km * 1.15) / 5.0) * 5)
  END
FROM pair_distances
ON CONFLICT (bus_id, from_stop_id, to_stop_id) DO UPDATE SET
  distance_km = EXCLUDED.distance_km,
  amount = EXCLUDED.amount;

-- Assign sample driver, conductor, and depot details for all buses
UPDATE buses SET
  driver_name = CASE (id % 10)
    WHEN 0 THEN 'K. Appa Rao'
    WHEN 1 THEN 'P. Venkata Ramana'
    WHEN 2 THEN 'S. Nageswara Rao'
    WHEN 3 THEN 'B. Srinivasa Rao'
    WHEN 4 THEN 'G. Satyanarayana'
    WHEN 5 THEN 'M. Ramesh Babu'
    WHEN 6 THEN 'T. Suryanarayana'
    WHEN 7 THEN 'R. Krishna Murthy'
    WHEN 8 THEN 'V. Narasimha Rao'
    ELSE 'D. Prasad Rao'
  END,
  driver_phone = '98480-' || LPAD((10000 + (id * 137) % 89999)::text, 5, '0'),
  conductor_name = CASE (id % 8)
    WHEN 0 THEN 'M. Satyavathi'
    WHEN 1 THEN 'K. Lakshmi Devi'
    WHEN 2 THEN 'P. Ravi Kumar'
    WHEN 3 THEN 'S. Padma'
    WHEN 4 THEN 'B. Rajesh'
    WHEN 5 THEN 'G. Anitha'
    WHEN 6 THEN 'V. Kiran Kumar'
    ELSE 'N. Subba Rao'
  END,
  depot_name = CASE
    WHEN bus_code LIKE '%RAMPA%' OR bus_code LIKE '%MAREDUMILLI%' OR bus_code LIKE '%ADDATEEGALA%' OR bus_code LIKE '%DEVIPATNAM%' THEN 'Rampachodavaram Depot'
    WHEN bus_code LIKE '%CHINTURU%' OR bus_code LIKE '%YETAPAKA%' THEN 'Chinturu Sub-Depot'
    WHEN bus_code LIKE '%CHINTAPALLE%' OR bus_code LIKE '%SILERU%' OR bus_code LIKE '%LAMBASINGI%' OR bus_code LIKE '%KOYYURU%' THEN 'Chintapalle Sub-Depot'
    WHEN bus_code LIKE '%ARAKU%' THEN 'Araku Valley Sub-Depot'
    ELSE 'Paderu Depot'
  END;

-- Seed initial staff roster if empty
INSERT INTO staff (name, role, phone, depot_name, assigned_bus_code, status)
SELECT v.name, v.role, v.phone, v.depot_name, v.assigned_bus_code, v.status
FROM (VALUES
  ('P. Venkata Ramana', 'DRIVER',        '98480-10137', 'Paderu Depot',          'BUS-PADERU-002',      'ACTIVE'),
  ('K. Appa Rao',       'DRIVER',        '98480-10274', 'Paderu Depot',          'BUS-PDR-VSP-028',     'ACTIVE'),
  ('S. Nageswara Rao',  'DRIVER',        '98480-10411', 'Chintapalle Sub-Depot', 'BUS-CHINTAPALLE-004', 'ACTIVE'),
  ('M. Satyavathi',     'CONDUCTOR',     '98480-20110', 'Paderu Depot',          'BUS-ARAKU-001',       'ACTIVE'),
  ('K. Lakshmi Devi',   'CONDUCTOR',     '98480-20220', 'Rampachodavaram Depot', 'BUS-RAMPA-006',       'ACTIVE'),
  ('R. Srinivas',       'INSPECTOR',     '98480-30330', 'Araku Valley Sub-Depot','',                    'ACTIVE'),
  ('B. Narasimha',      'DEPOT_MANAGER', '98480-40440', 'Paderu Depot',          '',                    'ACTIVE')
) AS v(name, role, phone, depot_name, assigned_bus_code, status)
WHERE NOT EXISTS (SELECT 1 FROM staff);

-- Seed sample passenger complaints if empty
INSERT INTO complaints (passenger_name, passenger_phone, bus_code, category, message, status, admin_reply)
SELECT v.passenger_name, v.passenger_phone, v.bus_code, v.category, v.message, v.status, v.admin_reply
FROM (VALUES
  ('Ravi Kumar',   '98481-55210', 'BUS-PADERU-002',      'DELAY',    'Morning bus arrived 10 mins late at Hukumpeta stop due to fog.', 'OPEN',        ''),
  ('Lakshmi Bai',  '98482-66104', 'BUS-CHINTAPALLE-004', 'STOP',     'Requesting clearer board display at Lambasingi junction.',        'IN_PROGRESS', 'Forwarded to Chintapalle Sub-Depot team.'),
  ('Suresh Babu',  '98483-77412', 'BUS-PDR-VSP-028',     'QR_TICKET','Offline QR took 2 seconds to scan in low light; verified OK.',   'RESOLVED',    'Thank you for reporting; brightness guidance added.')
) AS v(passenger_name, passenger_phone, bus_code, category, message, status, admin_reply)
WHERE NOT EXISTS (SELECT 1 FROM complaints);
