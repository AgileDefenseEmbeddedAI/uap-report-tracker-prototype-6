// Set in-memory DB before any module loads so getDb() uses ':memory:' on first call
process.env.DB_PATH = ':memory:';
