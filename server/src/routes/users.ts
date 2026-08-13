import { Router, Request, Response } from 'express';
import { getDb } from '../db';
import { requireAuth, requireRole } from '../middleware/auth';
import '../types';

const router = Router();

router.use(requireAuth);

router.get('/me', (req: Request, res: Response): void => {
  const db = getDb();
  const user = db.prepare('SELECT id, username, email, role, created_at FROM users WHERE id = ?')
    .get(req.session!.userId) as { id: number; username: string; email: string; role: string; created_at: string } | undefined;

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user });
});

// Admin only: list all users
router.get('/', requireRole('Administrator'), (req: Request, res: Response): void => {
  const db = getDb();
  const users = db.prepare(
    'SELECT id, username, email, role, created_at FROM users ORDER BY created_at ASC'
  ).all();
  res.json({ users });
});

export default router;
