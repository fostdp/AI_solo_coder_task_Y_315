const path = require('path');
const fs = require('fs');
const config = require('../config');

function backupDatabase() {
  const dbPath = path.resolve(config.database.path);
  const backupDir = path.resolve(config.database.backupPath);

  if (!fs.existsSync(dbPath)) {
    console.error('❌ 数据库文件不存在:', dbPath);
    process.exit(1);
  }

  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `tofu-backup-${timestamp}.db`);

  try {
    fs.copyFileSync(dbPath, backupPath);
    const stats = fs.statSync(backupPath);
    console.log(`✅ 数据库备份成功!`);
    console.log(`   源文件: ${dbPath}`);
    console.log(`   备份文件: ${backupPath}`);
    console.log(`   文件大小: ${(stats.size / 1024).toFixed(2)} KB`);

    const backups = fs.readdirSync(backupDir)
      .filter(f => f.endsWith('.db'))
      .sort()
      .reverse();

    if (backups.length > 10) {
      const toDelete = backups.slice(10);
      toDelete.forEach(f => {
        fs.unlinkSync(path.join(backupDir, f));
        console.log(`   清理旧备份: ${f}`);
      });
    }
  } catch (err) {
    console.error('❌ 备份失败:', err);
    process.exit(1);
  }
}

backupDatabase();
