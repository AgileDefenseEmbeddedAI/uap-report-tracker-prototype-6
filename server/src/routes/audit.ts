import { Router, Request, Response } from 'express';
import { query } from 'express-validator';
import { getDb, writeAudit } from '../db';
import { requireAuth, requireRole } from '../middleware/auth';
import '../types';

const router = Router();

router.use(requireAuth);
router.use(requireRole('Administrator'));

// Audit log is append-only — reject any mutation attempts with 405.
for (const method of ['delete', 'put', 'patch'] as const) {
  router[method]('/', (_req: Request, res: Response) => {
    res.status(405).set('Allow', 'GET').json({ error: 'Method Not Allowed' });
  });
  router[method]('/:id', (_req: Request, res: Response) => {
    res.status(405).set('Allow', 'GET').json({ error: 'Method Not Allowed' });
  });
}

// GET /export — returns CSV of audit log entries matching current filters.
// This action itself is recorded in the audit log.
router.get('/export', (req: Request, res: Response): void => {
  const db = getDb();
  const { action, resourceType, userId, resourceId, dateFrom, dateTo } =
    req.query as Record<string, string>;

  let sql = 'SELECT * FROM audit_log WHERE 1=1';
  const params: (string | number)[] = [];

  if (action) { sql += ' AND action = ?'; params.push(action); }
  if (resourceType) { sql += ' AND resource_type = ?'; params.push(resourceType); }
  if (userId) { sql += ' AND user_id = ?'; params.push(parseInt(userId, 10)); }
  if (resourceId) { sql += ' AND resource_id = ?'; params.push(resourceId); }
  if (dateFrom) { sql += ' AND created_at >= ?'; params.push(dateFrom); }
  if (dateTo) { sql += ' AND created_at <= ?'; params.push(dateTo); }
  sql += ' ORDER BY created_at DESC';

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;

  // Record this export in the audit log.
  writeAudit(db, {
    userId: req.session.userId ?? null,
    username: req.session.username ?? null,
    action: 'EXPORT',
    resourceType: 'audit_log',
    details: `Exported ${rows.length} audit log entries`,
    ipAddress: req.ip ?? null,
  });

  const header = ['id', 'user_id', 'username', 'action', 'resource_type', 'resource_id', 'details', 'ip_address', 'created_at'];
  const escape = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [header.join(','), ...rows.map(r => header.map(h => escape(r[h])).join(','))].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="audit-log.csv"');
  res.send(csv);
});

// GET / — paginated, filterable list.
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('pageSize').optional().isInt({ min: 1, max: 200 }),
  query('action').optional().trim(),
  query('resourceType').optional().trim(),
  query('userId').optional().isInt(),
  query('resourceId').optional().trim(),
  query('dateFrom').optional(),
  query('dateTo').optional(),
], (req: Request, res: Response): void => {
  const db = getDb();
  const {
    page = '1', pageSize = '50', action, resourceType,
    userId, resourceId, dateFrom, dateTo,
  } = req.query as Record<string, string>;

  let sql = 'SELECT * FROM audit_log WHERE 1=1';
  const params: (string | number)[] = [];

  if (action) { sql += ' AND action = ?'; params.push(action); }
  if (resourceType) { sql += ' AND resource_type = ?'; params.push(resourceType); }
  if (userId) { sql += ' AND user_id = ?'; params.push(parseInt(userId, 10)); }
  if (resourceId) { sql += ' AND resource_id = ?'; params.push(resourceId); }
  if (dateFrom) { sql += ' AND created_at >= ?'; params.push(dateFrom); }
  if (dateTo) { sql += ' AND created_at <= ?'; params.push(dateTo); }

  const countSql = `SELECT COUNT(*) as total FROM (${sql}) sub`;
  const { total } = db.prepare(countSql).get(...params) as { total: number };

  const pageNum = parseInt(page, 10);
  const pageSizeNum = parseInt(pageSize, 10);
  const offset = (pageNum - 1) * pageSizeNum;

  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(pageSizeNum, offset);

  const data = db.prepare(sql).all(...params);
  res.json({ data, total, page: pageNum, pageSize: pageSizeNum });
});

export default router;
