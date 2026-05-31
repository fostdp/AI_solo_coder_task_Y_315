const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const config = require('../../../config');

class Database {
  constructor() {
    this.db = null;
    this.dbPath = path.resolve(config.database.path);
  }

  async init() {
    const SQL = await initSqlJs();

    if (fs.existsSync(this.dbPath)) {
      const buf = fs.readFileSync(this.dbPath);
      this.db = new SQL.Database(buf);
      this.migrate();
    } else {
      this.db = new SQL.Database();
      this.createTables();
    }

    this.seedInitialData();
    this.save();
  }

  createTables() {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS ancient_tofu_knowledge (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        dynasty TEXT NOT NULL,
        region TEXT NOT NULL,
        method_name TEXT NOT NULL,
        gypsum_range TEXT,
        temperature_range TEXT,
        pressing_time TEXT,
        yield_range TEXT,
        quality_characteristics TEXT,
        historical_reference TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT (datetime('now','localtime'))
      )
    `);

    this.db.run(`
      CREATE TABLE IF NOT EXISTS gypsum_yield_moisture (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        gypsum_amount REAL NOT NULL,
        temperature REAL NOT NULL,
        pressure INTEGER NOT NULL,
        yield_percent REAL NOT NULL,
        moisture_g REAL NOT NULL,
        coagulation_efficiency REAL NOT NULL,
        tenderness REAL NOT NULL,
        quality TEXT NOT NULL,
        sample_count INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT (datetime('now','localtime')),
        UNIQUE(gypsum_amount, temperature, pressure)
      )
    `);

    this.db.run(`
      CREATE TABLE IF NOT EXISTS snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        gypsum_amount REAL NOT NULL,
        temperature REAL NOT NULL,
        pressure INTEGER NOT NULL,
        coagulation_efficiency REAL NOT NULL,
        water_retention REAL NOT NULL,
        yield_percent REAL NOT NULL,
        tenderness REAL NOT NULL,
        hardness REAL NOT NULL,
        quality TEXT NOT NULL,
        protein_g REAL NOT NULL,
        fat_g REAL NOT NULL,
        moisture_g REAL NOT NULL,
        calcium_mg REAL NOT NULL,
        dry_matter_g REAL NOT NULL,
        coagulated_protein REAL NOT NULL,
        trapped_fat REAL NOT NULL,
        water_retained REAL NOT NULL,
        water_released REAL NOT NULL,
        created_at DATETIME DEFAULT (datetime('now','localtime'))
      )
    `);

    this.db.run(`
      CREATE TABLE IF NOT EXISTS yield_analysis (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        analysis_type TEXT NOT NULL,
        parameter_name TEXT NOT NULL,
        parameter_value REAL,
        avg_yield REAL,
        max_yield REAL,
        min_yield REAL,
        sample_count INTEGER,
        trend TEXT,
        optimal_value REAL,
        created_at DATETIME DEFAULT (datetime('now','localtime'))
      )
    `);
  }

  migrate() {
    try {
      const tables = this.db.exec(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='ancient_tofu_knowledge'"
      );
      if (tables.length === 0 || tables[0].values.length === 0) {
        this.createTables();
      }

      const analysisTable = this.db.exec(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='yield_analysis'"
      );
      if (analysisTable.length === 0 || analysisTable[0].values.length === 0) {
        this.db.run(`
          CREATE TABLE IF NOT EXISTS yield_analysis (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            analysis_type TEXT NOT NULL,
            parameter_name TEXT NOT NULL,
            parameter_value REAL,
            avg_yield REAL,
            max_yield REAL,
            min_yield REAL,
            sample_count INTEGER,
            trend TEXT,
            optimal_value REAL,
            created_at DATETIME DEFAULT (datetime('now','localtime'))
          )
        `);
      }
    } catch (err) {
      console.warn('数据库迁移警告:', err.message);
    }
  }

  seedInitialData() {
    const count = this.db.exec(
      'SELECT COUNT(*) as count FROM ancient_tofu_knowledge'
    );
    if (count.length > 0 && count[0].values[0][0] > 0) return;

    const knowledgeData = [
      {
        dynasty: '汉代',
        region: '淮南',
        method_name: '淮南古法豆腐',
        gypsum_range: '2.0-3.0%',
        temperature_range: '75-85°C',
        pressing_time: '4-6小时',
        yield_range: '50-65%',
        quality_characteristics: '质地细腻，口感嫩滑，豆香浓郁',
        historical_reference: '《淮南子》记载，淮南王刘安发明豆腐',
        notes: '最早的豆腐制作工艺，使用天然石膏'
      },
      {
        dynasty: '唐代',
        region: '长安',
        method_name: '宫廷豆腐',
        gypsum_range: '2.5-3.5%',
        temperature_range: '80-90°C',
        pressing_time: '3-5小时',
        yield_range: '55-70%',
        quality_characteristics: '洁白如玉，富有弹性，入口即化',
        historical_reference: '《清异录》记载宫廷豆腐制作',
        notes: '专供皇室，工艺精湛'
      },
      {
        dynasty: '宋代',
        region: '临安',
        method_name: '江南水豆腐',
        gypsum_range: '1.5-2.5%',
        temperature_range: '70-80°C',
        pressing_time: '2-3小时',
        yield_range: '60-75%',
        quality_characteristics: '水分充足，软嫩可口，清淡鲜美',
        historical_reference: '《梦粱录》记载临安豆腐坊',
        notes: '江南水乡特色，清淡为主'
      },
      {
        dynasty: '明代',
        region: '徽州',
        method_name: '徽州毛豆腐',
        gypsum_range: '3.0-4.0%',
        temperature_range: '85-95°C',
        pressing_time: '6-8小时',
        yield_range: '40-55%',
        quality_characteristics: '外皮金黄，内部软糯，风味独特',
        historical_reference: '《本草纲目》记载豆腐发酵工艺',
        notes: '发酵工艺，需特殊霉菌'
      },
      {
        dynasty: '清代',
        region: '扬州',
        method_name: '扬州干丝豆腐',
        gypsum_range: '2.5-3.0%',
        temperature_range: '75-85°C',
        pressing_time: '8-12小时',
        yield_range: '35-50%',
        quality_characteristics: '质地紧实，可切细如发丝',
        historical_reference: '《随园食单》记载扬州豆腐名菜',
        notes: '适合切丝炒菜，吸水性强'
      }
    ];

    const stmt = this.db.prepare(`
      INSERT INTO ancient_tofu_knowledge (
        dynasty, region, method_name, gypsum_range, temperature_range,
        pressing_time, yield_range, quality_characteristics, historical_reference, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    knowledgeData.forEach(data => {
      stmt.run([
        data.dynasty, data.region, data.method_name,
        data.gypsum_range, data.temperature_range,
        data.pressing_time, data.yield_range,
        data.quality_characteristics, data.historical_reference, data.notes
      ]);
    });

    console.log('古代豆腐知识库初始化完成，载入', knowledgeData.length, '条记录');
  }

  save() {
    const data = this.db.export();
    const buf = Buffer.from(data);
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.dbPath, buf);
  }

  run(sql, params = []) {
    this.db.run(sql, params);
  }

  exec(sql, params = []) {
    return this.db.exec(sql, params);
  }

  prepare(sql) {
    return this.db.prepare(sql);
  }

  queryToObjects(sql, params = []) {
    const rows = this.db.exec(sql, params);
    if (rows.length === 0) return [];
    const cols = rows[0].columns;
    return rows[0].values.map(row => {
      const obj = {};
      cols.forEach((c, i) => obj[c] = row[i]);
      return obj;
    });
  }

  getLastInsertId() {
    const result = this.db.exec('SELECT last_insert_rowid()');
    return result[0].values[0][0];
  }
}

module.exports = new Database();
