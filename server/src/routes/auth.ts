import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcrypt';
import { authenticator } from 'otplib';
import { getDb, writeAudit } from '../db';
import { DEMO_TOTP_SECRET } from '../seed';
import '../types';

const router = Router();

// Step 1: username + password
router.post('/login',
  body('username').trim().notEmpty(),
  body('password').notEmpty(),
  async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { username, password } = req.body as { username: string; password: string };
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as {
      id: number; username: string; email: string; password_hash: string;
      role: string; totp_secret: string;
    } | undefined;

    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      writeAudit(db, {
        userId: user.id, username: user.username,
        action: 'LOGIN_FAILED', resourceType: 'session',
        ipAddress: req.ip,
      });
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    // Set pending MFA in session
    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.userRole = user.role;
    req.session.pendingMfa = true;
    req.session.authenticated = false;

    res.json({ status: 'mfa_required', username: user.username });
  }
);

// Step 2: TOTP verification
router.post('/verify-mfa',
  body('token').trim().notEmpty(),
  (req: Request, res: Response): void => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.session?.pendingMfa || !req.session.userId) {
      res.status(400).json({ error: 'No pending MFA challenge' });
      return;
    }

    const { token } = req.body as { token: string };
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId) as {
      id: number; username: string; email: string; role: string; totp_secret: string;
    } | undefined;

    if (!user) {
      res.status(401).json({ error: 'Session invalid' });
      return;
    }

    const valid = authenticator.verify({ token, secret: user.totp_secret });
    if (!valid) {
      writeAudit(db, {
        userId: user.id, username: user.username,
        action: 'MFA_FAILED', resourceType: 'session',
        ipAddress: req.ip,
      });
      res.status(401).json({ error: 'Invalid MFA token' });
      return;
    }

    req.session.pendingMfa = false;
    req.session.authenticated = true;

    writeAudit(db, {
      userId: user.id, username: user.username,
      action: 'USER_LOGIN', resourceType: 'session',
      ipAddress: req.ip,
    });

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  }
);

// Get current session
router.get('/session', (req: Request, res: Response): void => {
  if (!req.session?.authenticated || !req.session.userId) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  const db = getDb();
  const user = db.prepare('SELECT id, username, email, role FROM users WHERE id = ?')
    .get(req.session.userId) as { id: number; username: string; email: string; role: string } | undefined;

  if (!user) {
    res.status(401).json({ error: 'Session invalid' });
    return;
  }
  res.json({ user });
});

// Logout
router.post('/logout', (req: Request, res: Response): void => {
  const userId = req.session?.userId;
  const username = req.session?.username;
  req.session.destroy(() => {
    if (userId) {
      const db = getDb();
      writeAudit(db, {
        userId, username: username ?? null,
        action: 'USER_LOGOUT', resourceType: 'session',
        ipAddress: req.ip,
      });
    }
    res.json({ status: 'logged_out' });
  });
});

// Demo-only endpoint: returns the current TOTP code for seeded users.
// Remove this route before any production deployment.
router.get('/totp-demo', (_req: Request, res: Response): void => {
  const token = authenticator.generate(DEMO_TOTP_SECRET);
  const remaining = authenticator.timeRemaining();
  res.json({ token, remaining, secret: DEMO_TOTP_SECRET });
});

export default router;
