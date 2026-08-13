import { Router, Request, Response, NextFunction } from 'express';
import { body, query, validationResult } from 'express-validator';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { getDb, writeAudit } from '../db';
import { requireAuth } from '../middleware/auth';
import '../types';

const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg', 'image/png', 'video/mp4', 'application/pdf',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type not allowed: ${file.originalname}`));
    }
  },
});

function cleanupFiles(files: Express.Multer.File[]): void {
  for (const f of files) {
    try { fs.unlinkSync(f.path); } catch { /* ignore */ }
  }
}

const router = Router();

router.use(requireAuth);

// List reports with optional filtering
router.get('/', [
  query('status').optional().isIn(['Draft', 'Submitted', 'Under Review', 'Closed']),
  query('classification').optional().isIn(['Unclassified', 'CUI', 'Secret', 'Top Secret']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
], (req: Request, res: Response): void => {
  const db = getDb();
  const { status, classification, q, page = '1', limit = '25' } = req.query as Record<string, string>;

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
  if (q) {
    sql += ' AND (r.title LIKE ? OR r.report_number LIKE ? OR r.location LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like, like);
  }

  const countSql = `SELECT COUNT(*) as total FROM (${sql}) sub`;
  const { total } = db.prepare(countSql).get(...params) as { total: number };

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  sql += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
  params.push(limitNum, offset);

  const reports = db.prepare(sql).all(...params);

  res.json({ reports, total, page: pageNum, limit: limitNum });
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

// Create report (multipart/form-data to support file attachments)
router.post('/',
  (req: Request, res: Response, next: NextFunction) => {
    upload.array('attachments', 20)(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        res.status(400).json({ error: `Upload error: ${err.message}` });
        return;
      }
      if (err) {
        res.status(400).json({ error: err.message });
        return;
      }
      next();
    });
  },
  [
    body('reporting_officer_id').trim().notEmpty().withMessage('Reporting officer/agent ID is required'),
    body('reporting_agency').trim().notEmpty().withMessage('Reporting agency is required'),
    body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 500 }),
    body('description').trim().isLength({ min: 20 }).withMessage('Description must be at least 20 characters'),
    body('classification').isIn(['Unclassified', 'CUI', 'Secret', 'Top Secret']),
    body('incident_date').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Invalid date/time'),
    body('location').optional({ nullable: true }).trim(),
    body('latitude').optional({ nullable: true, checkFalsy: true })
      .isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90'),
    body('longitude').optional({ nullable: true, checkFalsy: true })
      .isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180'),
  ],
  (req: Request, res: Response): void => {
    const files = (req.files as Express.Multer.File[]) ?? [];

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      cleanupFiles(files);
      res.status(400).json({ errors: errors.array() });
      return;
    }

    // Check total attachment size
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    if (totalSize > 50 * 1024 * 1024) {
      cleanupFiles(files);
      res.status(400).json({ error: 'Total attachment size exceeds 50 MB' });
      return;
    }

    const db = getDb();
    const userId = req.session!.userId!;

    // Generate sequential report number
    const last = db.prepare('SELECT report_number FROM reports ORDER BY id DESC LIMIT 1').get() as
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
      reporting_officer_id, reporting_agency, latitude, longitude,
    } = req.body as Record<string, string | null>;

    const result = db.prepare(`
      INSERT INTO reports (
        report_number, title, description, classification,
        incident_date, location, observed_shape, observed_color, observed_behavior,
        altitude_ft, speed_kts, duration_seconds,
        reporting_officer_id, reporting_agency, latitude, longitude,
        status, submitted_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?)
    `).run(
      reportNumber, title, description, classification,
      incident_date || null, location || null,
      observed_shape || null, observed_color || null, observed_behavior || null,
      altitude_ft ? parseInt(String(altitude_ft), 10) : null,
      speed_kts ? parseInt(String(speed_kts), 10) : null,
      duration_seconds ? parseInt(String(duration_seconds), 10) : null,
      reporting_officer_id || null, reporting_agency || null,
      latitude ? parseFloat(String(latitude)) : null,
      longitude ? parseFloat(String(longitude)) : null,
      userId,
    );

    const reportId = result.lastInsertRowid as number;

    // Store attachment records
    const insertAttachment = db.prepare(`
      INSERT INTO report_attachments (report_id, filename, original_name, mime_type, size_bytes, uploaded_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const f of files) {
      insertAttachment.run(reportId, f.filename, f.originalname, f.mimetype, f.size, userId);
    }

    writeAudit(db, {
      userId, username: req.session!.username ?? null,
      action: 'REPORT_CREATE', resourceType: 'report',
      resourceId: reportNumber, ipAddress: req.ip,
    });

    res.status(201).json({ id: reportId, report_number: reportNumber });
  }
);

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
