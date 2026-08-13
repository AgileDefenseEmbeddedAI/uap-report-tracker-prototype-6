import type { Request, Response, NextFunction } from 'express';

// Production: replace in-memory session store with Redis or a FedRAMP-approved
// distributed store; add CAC/PIV authentication integration.
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.session?.authenticated && req.session?.userId) {
    next();
    return;
  }
  res.status(401).json({ error: 'Authentication required' });
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.session?.authenticated) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.session.userRole as string)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }
    next();
  };
}
