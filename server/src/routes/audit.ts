import { Router, Request, Response } from 'express';
import { query } from 'express-validator';
import { getDb } from '../db';
import { requireAuth, requireRole } from '../middleware/auth';
import '../types';

const router = Router();

router.use(requireAuth);
router.use(requireRole('Administrator'));

// Audit log is read-only; no create/update/delete routes are exposed.
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 200 }),
  query('action').optional().trim(),
  query('resource_type').optional().trim(),
], (req: Request, res: Response): void => {
  const db = getDb();
  const { page = '1', limit = '50', action, resource_type } = req.query as Record<string, string>;

  let sql = 'SELECT * FROM audit_log WHERE 1=1';
  const params: (string | number)[] = [];

  if (action) {
    sql += ' AND action = ?';
    params.push(action);
  }
  if (resource_type) {
    sql += ' AND resource_type = ?';
    params.push(resource_type);
  }

  const countSql = `SELECT COUNT(*) as total FROM (${sql}) sub`;
  const { total } = db.prepare(countSql).get(...params) as { total: number };

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const offset = (pageNum - 1) * limitNum;

  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(limitNum, offset);

  const entries = db.prepare(sql).all(...params);
  res.json({ entries, total, page: pageNum, limit: limitNum });
});

export default router;
