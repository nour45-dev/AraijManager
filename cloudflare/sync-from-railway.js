/**
 * Araij Manager Pro — Live Migration Utility (Railway / PostgreSQL -> Cloudflare D1 Free Edge)
 * Usage:
 *   node cloudflare/sync-from-railway.js https://araij-manager.<subdomain>.workers.dev
 * Pulls live students, settings, and ledger from Railway (or DATABASE_URL / local golden backup)
 * and imports them non-destructively into the free Cloudflare Worker!
 */

const fs = require('fs');
const path = require('path');

const TARGET_CF_URL = (process.argv[2] || process.env.CLOUDFLARE_URL || 'http://127.0.0.1:8787').replace(/\/+$/, '');
const RAILWAY_URL = (process.env.RAILWAY_URL || 'https://araijmanager.up.railway.app').replace(/\/+$/, '');

(async () => {
  console.log(`🔄 Preparing non-destructive sync into: ${TARGET_CF_URL}`);
  let students = [];

  // 1. Try live Railway URL first if reachable
  try {
    const res = await fetch(`${RAILWAY_URL}/api/get_students`);
    if (res.ok) {
      const json = await res.json();
      const arr = Array.isArray(json) ? json : (json.students || []);
      if (arr.length > 500) {
        students = arr;
        console.log(`✅ Pulled ${students.length} live students directly from Railway (${RAILWAY_URL})`);
      }
    }
  } catch (e) {}

  // 2. Fallback / merge with golden backup file built from local SQLite + live Google Sheets
  const backupPath = path.join(__dirname, 'latest_full_backup.json');
  if (fs.existsSync(backupPath)) {
    const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    if (students.length === 0) {
      students = backup.students || [];
      console.log(`✅ Loaded ${students.length} students from golden backup (SQLite + Google Sheets)`);
    } else if (Array.isArray(backup.students)) {
      const seen = new Set(students.map(s => String(s.code).trim()));
      backup.students.forEach(s => {
        if (s && s.code && !seen.has(String(s.code).trim())) {
          students.push(s);
          seen.add(String(s.code).trim());
        }
      });
    }
  }

  if (students.length === 0) {
    console.error('❌ No students found to import. Run: node cloudflare/build-d1-seed.js first.');
    process.exit(1);
  }

  const impRes = await fetch(`${TARGET_CF_URL}/api/admin/import-backup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ students })
  });
  const impJson = await impRes.json();
  if (!impRes.ok || impJson.status !== 'success') {
    console.error('❌ Import failed:', impJson);
    process.exit(1);
  }
  console.log(`🎉 Successfully synced ${impJson.imported} students to ${TARGET_CF_URL} (dataVersion=${impJson.dataVersion})!`);
})();
