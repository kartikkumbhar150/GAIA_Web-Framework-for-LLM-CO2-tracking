const { Pool } = require('pg');
const fs = require('fs');

async function migrate() {
  const dbUrl = "postgresql://neondb_owner:npg_8lanb4MjeWYB@ep-falling-bush-a1byp3sh-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
  const pool = new Pool({ connectionString: dbUrl });
  const sql = fs.readFileSync('migrations/001_projects_and_features.sql', 'utf8');
  try {
    await pool.query(sql);
    console.log('Migration successful');
  } catch (e) {
    console.error('Migration failed:', e);
  } finally {
    pool.end();
  }
}
migrate();
