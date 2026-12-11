/**
 * Araij Manager Pro — 1-Click Automated Free Cloudflare Deployment & D1 Provisioning
 * Run: node cloudflare/deploy-free.js
 * Automatically:
 *   1. Checks Cloudflare login (opens browser login if needed)
 *   2. Creates or locates D1 database "araij-db" and updates wrangler.toml database_id
 *   3. Builds golden student backup + D1 seed and seeds remote Cloudflare D1
 *   4. Prepares ./www static PWA assets and deploys Worker + Assets + Durable Object!
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const WRANGLER_TOML = path.join(ROOT, 'wrangler.toml');

function run(cmd, inherit = false) {
  return execSync(cmd, {
    cwd: ROOT,
    stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8'
  });
}

(async () => {
  console.log('🚀 بدء النشر التلقائي المجاني 100% لمنصة سنتر الأرائج على Cloudflare Edge + D1 SQLite...\n');

  // 1. Check Cloudflare Auth
  let loggedIn = false;
  try {
    const who = run('npx wrangler whoami');
    if (who && !who.includes('not authenticated') && !who.includes('You are not authenticated')) {
      loggedIn = true;
      console.log('✅ تم التحقق من حساب Cloudflare بنجاح.');
    }
  } catch (e) {}

  if (!loggedIn) {
    console.log('🌐 جاري فتح متصفحك لتسجيل الدخول المجاني إلى Cloudflare (اضغط Allow في المتصفح)...');
    run('npx wrangler login', true);
  }

  // 2. Ensure D1 Database "araij-db" exists & extract its UUID
  let toml = fs.readFileSync(WRANGLER_TOML, 'utf8');
  let dbId = '';
  const idMatch = toml.match(/database_id\s*=\s*"([^"]+)"/);
  if (idMatch && idMatch[1] && idMatch[1] !== '00000000-0000-0000-0000-000000000000') {
    dbId = idMatch[1];
  }

  if (!dbId) {
    console.log('🗄️ جاري فحص / إنشاء قاعدة بيانات السحابة المجانية (Cloudflare D1: araij-db)...');
    try {
      const listJson = JSON.parse(run('npx wrangler d1 list --json'));
      const existing = Array.isArray(listJson) && listJson.find(d => d.name === 'araij-db');
      if (existing && existing.uuid) {
        dbId = existing.uuid;
        console.log(`✅ تم العثور على قاعدة البيانات الموجودة: ${dbId}`);
      }
    } catch (e) {}

    if (!dbId) {
      const createdOut = run('npx wrangler d1 create araij-db');
      const uuidMatch = createdOut.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
      if (!uuidMatch) {
        throw new Error('تعذر استخراج database_id بعد إنشاء araij-db:\n' + createdOut);
      }
      dbId = uuidMatch[0];
      console.log(`✅ تم إنشاء قاعدة البيانات السحابية المجانية بنجاح: ${dbId}`);
    }

    toml = toml.replace(/database_id\s*=\s*"[^"]+"/, `database_id = "${dbId}"`);
    fs.writeFileSync(WRANGLER_TOML, toml, 'utf8');
  }

  // 3. Build golden seed & seed remote D1 only if remote students count is 0 (non-destructive!)
  console.log('📦 جاري تجهيز أحدث نسخة كاملة من بيانات الطلاب والحضور...');
  run('node cloudflare/build-d1-seed.js', true);

  let remoteCount = 0;
  try {
    const countJson = JSON.parse(run('npx wrangler d1 execute araij-db --remote --command "SELECT COUNT(*) as c FROM students;" --json'));
    remoteCount = Number(countJson?.[0]?.results?.[0]?.c || 0);
  } catch (e) {
    remoteCount = 0;
  }

  if (remoteCount === 0) {
    console.log('🌱 جاري رفع كافة بيانات الطلاب والمشرفين والإعدادات إلى قاعدة D1 السحابية...');
    run('npx wrangler d1 execute araij-db --remote --file=cloudflare/seed.sql --yes', true);
  } else {
    console.log(`🛡️ قاعدة السحابة تحتوي بالفعل على (${remoteCount}) طالب — سيتم النشر مع الحفاظ الكامل على البيانات!`);
  }

  // 4. Prepare ./www static assets and deploy Worker!
  console.log('⚡ جاري بناء الواجهة ورفع المنصة على شبكة Cloudflare العالمية...');
  run('node prepare-www.js', true);
  run('npx wrangler deploy', true);

  console.log('\n🎉 اكتمل النشر السحابي المجاني 100% بنجاح! افتح الرابط الظاهر أعلاه (*.workers.dev) للعمل فوراً.');
})().catch(err => {
  console.error('\n❌ حدث خطأ أثناء النشر:', err.message);
  process.exit(1);
});
