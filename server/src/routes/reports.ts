import { Router, Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { getDb, writeAudit } from '../db';
import { requireAuth } from '../middleware/auth';
import '../types';

const router = Router();

router.use(requireAuth);

// List reports with optional filtering
router.get('/', [
  query('status').optional().isIn(['Draft', 'Submitted', 'Under Review', 'Closed']),
  query('classification').optional().isIn(['Unclassified', 'CUI', 'Secret', 'Top Secret']),
  query('dateFrom').optional().isISO8601(),
  query('dateTo').optional().isISO8601(),
  query('agency').optional().isString().trim(),
  query('lat').optional().isFloat({ min: -90, max: 90 }),
  query('lng').optional().isFloat({ min: -180, max: 180 }),
  query('radiusKm').optional().isFloat({ min: 0 }),
  query('page').optional().isInt({ min: 1 }),
  query('pageSize').optional().isInt({ min: 1, max: 100 }),
], (req: Request, res: Response): void => {
  const t0 = Date.now();
  const db = getDb();
  const {
    status, classification, q, agency,
    dateFrom, dateTo, lat, lng, radiusKm,
    page = '1', pageSize = '25',
  } = req.query as Record<string, string>;

  let sql = `
    SELECT r.*,
           sub.username AS submitter_username,
           rev.username AS assignee_username
    FROM reports r
    LEFT JOIN users sub ON r.submitted_by = sub.id
    LEFT JOIN users rev ON r.assigned_to = rev.id
    WHERE 1=1
  `;
  const params: (string | number)[] = [];

  if (status) {
    sql += ' AND r.status = ?';
    params.push(status);
  }
  if (classification) {
    sql += ' AND r.classification = ?';
    params.push(classification);
  }
  if (agency) {
    sql += ' AND r.agency LIKE ?';
    params.push(`%${agency}%`);
  }
  if (dateFrom) {
    sql += ' AND DATE(r.incident_date) >= DATE(?)';
    params.push(dateFrom);
  }
  if (dateTo) {
    sql += ' AND DATE(r.incident_date) <= DATE(?)';
    params.push(dateTo);
  }
  if (q) {
    sql += ' AND (r.title LIKE ? OR r.report_number LIKE ? OR r.description LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (lat && lng && radiusKm) {
    const latF = parseFloat(lat);
    const lngF = parseFloat(lng);
    const radF = parseFloat(radiusKm);
    const radiusDeg = radF / 111;
    const cosLat = Math.cos((latF * Math.PI) / 180) || 1;
    sql += ' AND r.lat_dd BETWEEN ? AND ? AND r.lng_dd BETWEEN ? AND ?';
    params.push(
      latF - radiusDeg, latF + radiusDeg,
      lngF - radiusDeg / cosLat, lngF + radiusDeg / cosLat,
    );
  }

  const countSql = `SELECT COUNT(*) as total FROM (${sql}) counted`;
  const { total } = db.prepare(countSql).get(...params) as { total: number };

  const pageNum = parseInt(page, 10);
  const pageSizeNum = parseInt(pageSize, 10);
  const offset = (pageNum - 1) * pageSizeNum;

  sql += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
  params.push(pageSizeNum, offset);

  const data = db.prepare(sql).all(...params);

  console.log(`[reports] query: ${Date.now() - t0}ms, total=${total}, page=${pageNum}/${Math.ceil(total / pageSizeNum)}`);

  res.json({ data, total, page: pageNum, pageSize: pageSizeNum });
});

// Get report detail
router.get('/:id', (req: Request, res: Response): void => {
  const db = getDb();
  const report = db.prepare(`
    SELECT r.*,
           sub.username AS submitter_username,
           rev.username AS assignee_username
    FROM reports r
    LEFT JOIN users sub ON r.submitted_by = sub.id
    LEFT JOIN users rev ON r.assigned_to = rev.id
    WHERE r.id = ?
  `).get(req.params.id);

  if (!report) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }

  const annotations = db.prepare(`
    SELECT a.*, u.username FROM report_annotations a
    JOIN users u ON a.user_id = u.id
    WHERE a.report_id = ?
    ORDER BY a.created_at ASC
  `).all(req.params.id);

  const links = db.prepare(`
    SELECT rl.*, r.report_number, r.title, r.status
    FROM report_links rl
    JOIN reports r ON rl.linked_report_id = r.id
    WHERE rl.report_id = ?
  `).all(req.params.id);

  const attachments = db.prepare(`
    SELECT id, original_name, mime_type, size_bytes, uploaded_at
    FROM report_attachments
    WHERE report_id = ?
    ORDER BY uploaded_at ASC
  `).all(req.params.id);

  res.json({ report, annotations, links, attachments });
});

// Create report
router.post('/', [
  body('title').trim().notEmpty().isLength({ max: 500 }),
  body('description').trim().notEmpty(),
  body('classification').isIn(['Unclassified', 'CUI', 'Secret', 'Top Secret']),
  body('incident_date').optional({ nullable: true }).isISO8601(),
  body('location').optional({ nullable: true }).trim(),
], (req: Request, res: Response): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return;
  }

  const db = getDb();
  const userId = req.session!.userId!;

  // Generate sequential report number
  const last = db.prepare("SELECT report_number FROM reports ORDER BY id DESC LIMIT 1").get() as
    { report_number: string } | undefined;
  let seq = 1;
  if (last) {
    const parts = last.report_number.split('-');
    seq = parseInt(parts[parts.length - 1], 10) + 1;
  }
  const year = new Date().getFullYear();
  const reportNumber = `UAP-${year}-${String(seq).padStart(3, '0')}`;

  const {
    title, description, classification, incident_date,
    location, observed_shape, observed_color, observed_behavior,
    altitude_ft, speed_kts, duration_seconds,
  } = req.body as Record<string, string | number | null>;

  const result = db.prepare(`
    INSERT INTO reports (
      report_number, title, description, classification,
      incident_date, location, observed_shape, observed_color, observed_behavior,
      altitude_ft, speed_kts, duration_seconds,
      status, submitted_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?)
  `).run(
    reportNumber, title, description, classification,
    incident_date ?? null, location ?? null,
    observed_shape ?? null, observed_color ?? null, observed_behavior ?? null,
    altitude_ft ?? null, speed_kts ?? null, duration_seconds ?? null,
    userId,
  );

  writeAudit(db, {
    userId, username: req.session!.username ?? null,
    action: 'REPORT_CREATE', resourceType: 'report',
    resourceId: reportNumber, ipAddress: req.ip,
  });

  res.status(201).json({ id: result.lastInsertRowid, report_number: reportNumber });
});

// Update report (status, assignment, fields)
router.patch('/:id', [
  body('status').optional().isIn(['Draft', 'Submitted', 'Under Review', 'Closed']),
  body('assigned_to').optional({ nullable: true }).isInt(),
  body('title').optional().trim().notEmpty(),
  body('description').optional().trim().notEmpty(),
  body('annotation').optional().trim(),
], (req: Request, res: Response): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return;
  }

  const db = getDb();
  const userId = req.session!.userId!;
  const current = db.prepare('SELECT * FROM reports WHERE id = ?').get(req.params.id) as {
    id: number; status: string; report_number: string;
  } | undefined;

  if (!current) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }

  const { status, assigned_to, title, description, annotation, classification } =
    req.body as Record<string, string | number | null>;

  const fields: string[] = ['updated_at = CURRENT_TIMESTAMP'];
  const values: (string | number | null)[] = [];

  if (status !== undefined) { fields.push('status = ?'); values.push(status); }
  if (assigned_to !== undefined) { fields.push('assigned_to = ?'); values.push(assigned_to); }
  if (title !== undefined) { fields.push('title = ?'); values.push(title); }
  if (description !== undefined) { fields.push('description = ?'); values.push(description); }
  if (classification !== undefined) { fields.push('classification = ?'); values.push(classification); }

  if (fields.length > 1) {
    db.prepare(`UPDATE reports SET ${fields.join(', ')} WHERE id = ?`).run(...values, req.params.id);
  }

  if (annotation) {
    db.prepare(`
      INSERT INTO report_annotations (report_id, user_id, content, status_change_from, status_change_to)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      req.params.id, userId, annotation,
      status ? current.status : null,
      status ?? null,
    );
  }

  const detail = status ? `${current.status} → ${status}` : 'Fields updated';
  writeAudit(db, {
    userId, username: req.session!.username ?? null,
    action: status ? 'REPORT_STATUS_CHANGE' : 'REPORT_UPDATE',
    resourceType: 'report', resourceId: current.report_number,
    details: detail, ipAddress: req.ip,
  });

  res.json({ status: 'updated' });
});

export default router;
