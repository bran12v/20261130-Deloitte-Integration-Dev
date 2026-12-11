import pg from 'pg';

pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value); // calendar day not convered timezone.

// connection pool - manage how many open connections to the DB are allowed
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10, // at most 10 open connections
  idleTimeoutMillis: 10_000, // close connections when idling for more than 10s
  connectionTimeoutMillis: 0, // wait until a connection opens
});

export async function checkConnection() {
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    const reason = err.message || err.code;
    throw new Error(`Connot connect to Postgres (check DATABASE_URL in .env): ${reason}`, { cause: err });
  }
}
