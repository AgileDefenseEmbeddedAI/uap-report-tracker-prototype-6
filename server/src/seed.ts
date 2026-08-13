import bcrypt from 'bcrypt';
import { authenticator } from 'otplib';
import type Database from 'better-sqlite3';

// Shared demo TOTP secret for all seeded users.
// In production each user gets a unique secret generated at enrollment.
export const DEMO_TOTP_SECRET = 'JBSWY3DPEHPK3PXP';

const SEED_USERS = [
  { username: 'admin', email: 'admin@uap.gov', password: 'Admin123!', role: 'Administrator' },
  { username: 'reviewer', email: 'reviewer@uap.gov', password: 'Review123!', role: 'Reviewer' },
  { username: 'submitter', email: 'submitter@uap.gov', password: 'Submit123!', role: 'Submitter' },
];

const SEED_REPORTS = [
  {
    report_number: 'UAP-2025-001',
    title: 'Triangular Formation Over Naval Air Station',
    description: 'Three unidentified objects in tight triangular formation observed by tower personnel and two F/A-18 aircrews. Objects maintained formation at approximately 18,000 ft MSL for 14 minutes before accelerating vertically and disappearing from both visual and radar contact simultaneously.',
    incident_date: '2025-03-12T14:22:00',
    location: 'NAS Oceana, Virginia Beach, VA',
    observed_shape: 'Triangle',
    observed_color: 'Dark grey, no visible lighting',
    observed_behavior: 'Stationary hover followed by vertical acceleration',
    altitude_ft: 18000,
    speed_kts: 0,
    duration_seconds: 840,
    status: 'Under Review',
    classification: 'Secret',
    agency: 'US Navy',
    lat_dd: 36.82,
    lng_dd: -76.03,
  },
  {
    report_number: 'UAP-2025-002',
    title: 'Metallic Sphere Observed During Training Exercise',
    description: 'Single metallic sphere approximately 3 meters in diameter observed by ground training unit during morning exercise. Object reflected sunlight, exhibited no visible propulsion, and departed at high speed to the northwest. Corroborated by three independent witness statements.',
    incident_date: '2025-01-08T09:45:00',
    location: 'Fort Bragg, NC',
    observed_shape: 'Sphere',
    observed_color: 'Metallic silver',
    observed_behavior: 'Stationary then rapid horizontal departure',
    altitude_ft: 500,
    speed_kts: null,
    duration_seconds: 120,
    status: 'Closed',
    classification: 'CUI',
    agency: 'US Army',
    lat_dd: 35.14,
    lng_dd: -79.00,
  },
  {
    report_number: 'UAP-2025-003',
    title: 'Rapid Acceleration Event Captured on Radar',
    description: 'Ground-based radar at Eglin AFB tracked an unidentified return that accelerated from 0 to estimated 11,000 kts in under 2 seconds with no associated sonic boom. Track lasted 8 seconds total. No visual observation. Data reviewed by AFSEC and forwarded to AARO.',
    incident_date: '2025-04-03T22:17:00',
    location: 'Eglin AFB, FL',
    observed_shape: null,
    observed_color: null,
    observed_behavior: 'Instantaneous acceleration, no deceleration signature',
    altitude_ft: 40000,
    speed_kts: 11000,
    duration_seconds: 8,
    status: 'Submitted',
    classification: 'Secret',
    agency: 'US Air Force',
    lat_dd: 30.48,
    lng_dd: -86.53,
  },
  {
    report_number: 'UAP-2025-004',
    title: 'Luminescent Object Reported by Coast Guard Patrol',
    description: 'USCG patrol vessel observed a luminescent, elongated object with pulsating blue-green lights hovering approximately 30 ft above sea surface in the restricted maritime zone. Object emitted no heat signature detectable by FLIR. Departed below surface after 6 minutes. No aircraft, submersible, or surface vessel contact in area.',
    incident_date: '2025-02-19T02:33:00',
    location: 'Atlantic Coast, 34.2°N 75.8°W',
    observed_shape: 'Elongated ovoid',
    observed_color: 'Pale blue luminescence',
    observed_behavior: 'Low hover, submerged departure',
    altitude_ft: 30,
    speed_kts: null,
    duration_seconds: 360,
    status: 'Draft',
    classification: 'Unclassified',
    agency: 'US Coast Guard',
    lat_dd: 34.2,
    lng_dd: -75.8,
  },
  {
    report_number: 'UAP-2025-005',
    title: 'Five-Object Formation at Flight Level 300',
    description: 'Commercial airline crew reported five objects in loose chevron formation at FL300. Objects were described as bright white lights with no visible strobes, maintained formation speed of approximately 450 kts for 40 seconds then scattered and disappeared. FAA radar showed no transponder returns.',
    incident_date: '2025-05-14T18:02:00',
    location: 'Overland, 39.7°N 104.9°W (near Denver ARTCC)',
    observed_shape: 'Disc-like, bright',
    observed_color: 'Brilliant white',
    observed_behavior: 'Formation flight, simultaneous scatter',
    altitude_ft: 30000,
    speed_kts: 450,
    duration_seconds: 40,
    status: 'Under Review',
    classification: 'CUI',
    agency: 'FAA',
    lat_dd: 39.7,
    lng_dd: -104.9,
  },
  {
    report_number: 'UAP-2025-006',
    title: 'Tic-Tac Shaped Object, No Visible Propulsion',
    description: 'Two Navy F/A-18 crews encountered an oblong white object with no wings, rotors, or exhaust plume. Object mirrored aircraft maneuvers briefly before departing at high speed. ATFLIR footage captured. Incident formally submitted to AARO under congressional mandate.',
    incident_date: '2025-06-01T10:15:00',
    location: 'Pacific Ocean, 200 nm west of San Diego',
    observed_shape: 'Tic-Tac oblong',
    observed_color: 'Matte white',
    observed_behavior: 'Mirroring maneuver, departure at high speed',
    altitude_ft: 20000,
    speed_kts: null,
    duration_seconds: 300,
    status: 'Submitted',
    classification: 'Secret',
    agency: 'US Navy',
    lat_dd: 32.7,
    lng_dd: -120.5,
  },
  {
    report_number: 'UAP-2025-007',
    title: 'Simultaneous Multi-Sensor Detection — Atlantic Coast',
    description: 'Object simultaneously detected by ship-board radar, FLIR, and visual observers aboard USS destroyer. Target maintained position for 22 minutes at sea level despite 25-knot wind and 6-foot seas. No acoustic signature from onboard hydrophones. Departed vertically.',
    incident_date: '2025-03-29T04:55:00',
    location: 'Atlantic Ocean, 100 nm east of Norfolk, VA',
    observed_shape: 'Spherical',
    observed_color: 'Dark with periodic illumination',
    observed_behavior: 'Stationary, sea-skimming, vertical departure',
    altitude_ft: 0,
    speed_kts: 0,
    duration_seconds: 1320,
    status: 'Closed',
    classification: 'Top Secret',
    agency: 'US Navy',
    lat_dd: 36.9,
    lng_dd: -74.0,
  },
  {
    report_number: 'UAP-2025-008',
    title: 'Hypersonic Track Termination — Pacific AOR',
    description: 'SBIRS and DSP sensors tracked an unidentified object on a ballistic trajectory that abruptly changed course at 70 km altitude — outside the atmosphere/envelope of any known system. No reentry heating signature. Track terminated over Pacific. STRATCOM and NRO notified.',
    incident_date: '2025-04-22T03:08:00',
    location: 'Pacific Ocean, above 70 km altitude',
    observed_shape: null,
    observed_color: null,
    observed_behavior: 'Ballistic entry, course change, controlled descent',
    altitude_ft: 229659,
    speed_kts: 21000,
    duration_seconds: 180,
    status: 'Under Review',
    classification: 'Top Secret',
    agency: 'US Space Force',
    lat_dd: null,
    lng_dd: null,
  },
  {
    report_number: 'UAP-2025-009',
    title: 'Silent Hovering Object Over Restricted Airspace',
    description: 'Security patrol at classified installation observed a dark triangular object hovering silently at approximately 200 ft AGL directly over a secure hangar. Object was present for 18 minutes. No UAS operator identified within 10-mile radius. No radar return.',
    incident_date: '2025-05-30T23:45:00',
    location: 'Classified installation — withheld',
    observed_shape: 'Triangle',
    observed_color: 'Black, no lighting',
    observed_behavior: 'Stationary hover over restricted zone',
    altitude_ft: 200,
    speed_kts: 0,
    duration_seconds: 1080,
    status: 'Draft',
    classification: 'Secret',
    agency: 'US Air Force',
    lat_dd: null,
    lng_dd: null,
  },
  {
    report_number: 'UAP-2025-010',
    title: 'Unknown Object Transmitting Encoded RF Signals',
    description: 'SIGINT collection asset detected concentrated RF transmissions from an unidentified airborne object near a signals intelligence facility. Transmissions were in an unrecognized encoding format. Object was not on any flight plan and was not visible to ATC radar. Signal lasted 4 minutes.',
    incident_date: '2025-06-10T16:30:00',
    location: 'Fort Meade, MD vicinity',
    observed_shape: 'Unknown — visual not obtained',
    observed_color: null,
    observed_behavior: 'RF transmission, airborne, no visual contact',
    altitude_ft: null,
    speed_kts: null,
    duration_seconds: 240,
    status: 'Submitted',
    classification: 'Top Secret',
    agency: 'NSA',
    lat_dd: 39.11,
    lng_dd: -76.77,
  },
];

export async function seedIfEmpty(database: Database.Database): Promise<void> {
  const existing = database.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existing.count > 0) {
    return;
  }

  console.log('[seed] Seeding initial data...');

  const insertUser = database.prepare(`
    INSERT INTO users (username, email, password_hash, role, totp_secret)
    VALUES (?, ?, ?, ?, ?)
  `);

  const userIds: Record<string, number> = {};
  for (const u of SEED_USERS) {
    const hash = await bcrypt.hash(u.password, 10);
    const result = insertUser.run(u.username, u.email, hash, u.role, DEMO_TOTP_SECRET);
    userIds[u.username] = result.lastInsertRowid as number;
  }

  const insertReport = database.prepare(`
    INSERT INTO reports (
      report_number, title, description, incident_date, location,
      observed_shape, observed_color, observed_behavior,
      altitude_ft, speed_kts, duration_seconds,
      status, classification, submitted_by, assigned_to,
      agency, lat_dd, lng_dd
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const reportIds: number[] = [];
  for (const r of SEED_REPORTS) {
    const submitterId = userIds['submitter'];
    const reviewerId = userIds['reviewer'];
    const assignedTo = ['Under Review', 'Closed'].includes(r.status) ? reviewerId : null;

    const result = insertReport.run(
      r.report_number, r.title, r.description, r.incident_date ?? null,
      r.location ?? null, r.observed_shape ?? null, r.observed_color ?? null,
      r.observed_behavior ?? null, r.altitude_ft ?? null, r.speed_kts ?? null,
      r.duration_seconds ?? null, r.status, r.classification, submitterId, assignedTo,
      r.agency ?? null, r.lat_dd ?? null, r.lng_dd ?? null,
    );
    reportIds.push(result.lastInsertRowid as number);
  }

  // Pre-link first two reports as related
  database.prepare(`
    INSERT OR IGNORE INTO report_links (report_id, linked_report_id, link_type, created_by)
    VALUES (?, ?, 'related', ?)
  `).run(reportIds[0], reportIds[4], userIds['reviewer']);

  database.prepare(`
    INSERT OR IGNORE INTO report_links (report_id, linked_report_id, link_type, created_by)
    VALUES (?, ?, 'related', ?)
  `).run(reportIds[4], reportIds[0], userIds['reviewer']);

  // Seed some audit entries
  const insertAudit = database.prepare(`
    INSERT INTO audit_log (user_id, username, action, resource_type, resource_id, details, ip_address)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date().toISOString();
  insertAudit.run(userIds['admin'], 'admin', 'USER_LOGIN', 'session', null, 'Initial seed login', '127.0.0.1');
  insertAudit.run(userIds['submitter'], 'submitter', 'REPORT_CREATE', 'report', 'UAP-2025-001', 'Created initial report', '127.0.0.1');
  insertAudit.run(userIds['reviewer'], 'reviewer', 'REPORT_STATUS_CHANGE', 'report', 'UAP-2025-001', 'Submitted → Under Review', '127.0.0.1');
  insertAudit.run(userIds['reviewer'], 'reviewer', 'REPORT_STATUS_CHANGE', 'report', 'UAP-2025-002', 'Under Review → Closed', '127.0.0.1');

  console.log('[seed] Done. Seeded 3 users and 10 reports.');
}
