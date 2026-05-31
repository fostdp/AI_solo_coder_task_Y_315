const path = require('path');
const fs = require('fs');
const db = require('../src/server/database');

async function initDatabase() {
  console.log('正在初始化数据库...');

  try {
    await db.init();

    const tables = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );

    console.log('\n数据库表结构:');
    if (tables.length > 0) {
      tables[0].values.forEach(table => {
        console.log(`  ✓ ${table[0]}`);
        const columns = db.exec(`PRAGMA table_info(${table[0]})`);
        if (columns.length > 0) {
          columns[0].values.forEach(col => {
            console.log(`    - ${col[1]} (${col[2]})`);
          });
        }
      });
    }

    const counts = db.exec(`
      SELECT 'ancient_tofu_knowledge' as table_name, COUNT(*) as count FROM ancient_tofu_knowledge
      UNION ALL
      SELECT 'snapshots', COUNT(*) FROM snapshots
      UNION ALL
      SELECT 'gypsum_yield_moisture', COUNT(*) FROM gypsum_yield_moisture
    `);

    console.log('\n数据统计:');
    if (counts.length > 0) {
      counts[0].values.forEach(row => {
        console.log(`  ${row[0]}: ${row[1]} 条记录`);
      });
    }

    console.log('\n✅ 数据库初始化完成!');
  } catch (err) {
    console.error('❌ 数据库初始化失败:', err);
    process.exit(1);
  }
}

initDatabase();
