import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'uap.db');
    db = new Database(dbPath);
    // Enable WAL mode for better concurrent read performance.
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    runMigrations(db);
  }
  return db;
}

function runMigrations(database: Database.Database): void {
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

  database.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  for (const file of files) {
    const already = database.prepare('SELECT 1 FROM _migrations WHERE name = ?').get(file);
    if (!already) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      database.exec(sql);
      database.prepare('INSERT INTO _migrations (name) VALUES (?)').run(file);
      console.log(`[db] applied migration: ${file}`);
    }
  }
}

export function writeAudit(
  database: Database.Database,
  opts: {
    userId: number | null;
    username: string | null;
    action: string;
    resourceType: string;
    resourceId?: string | null;
    details?: string | null;
    ipAddress?: string | null;
  }
): void {
  database.prepare(`
    INSERT INTO audit_log (user_id, username, action, resource_type, resource_id, details, ip_address)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    opts.userId,
    opts.username,
    opts.action,
    opts.resourceType,
    opts.resourceId ?? null,
    opts.details ?? null,
    opts.ipAddress ?? null,
  );
}
