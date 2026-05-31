const express = require('express');
const router = express.Router();
const db = require('../database');
const tofuController = require('../controllers/tofuController');

router.get('/snapshots', (req, res) => {
  try {
    const { limit = 50, offset = 0, quality } = req.query;
    let sql = 'SELECT * FROM snapshots';
    const params = [];

    if (quality) {
      sql += ' WHERE quality = ?';
      params.push(quality);
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const result = db.queryToObjects(sql, params);
    res.json(result);
  } catch (err) {
    console.error('获取快照失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/snapshots', (req, res) => {
  try {
    const {
      gypsum_amount, temperature, pressure, coagulation_efficiency,
      water_retention, yield_percent, tenderness, hardness, quality,
      protein_g, fat_g, moisture_g, calcium_mg, dry_matter_g,
      coagulated_protein, trapped_fat, water_retained, water_released
    } = req.body;

    const stmt = db.prepare(`
      INSERT INTO snapshots (
        gypsum_amount, temperature, pressure, coagulation_efficiency,
        water_retention, yield_percent, tenderness, hardness, quality,
        protein_g, fat_g, moisture_g, calcium_mg, dry_matter_g,
        coagulated_protein, trapped_fat, water_retained, water_released
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run([
      gypsum_amount, temperature, pressure || 5, coagulation_efficiency,
      water_retention, yield_percent, tenderness, hardness || 0, quality,
      protein_g || 0, fat_g || 0, moisture_g || 0, calcium_mg || 0, dry_matter_g || 0,
      coagulated_protein || 0, trapped_fat || 0, water_retained || 0, water_released || 0
    ]);

    const snapshotId = db.getLastInsertId();

    db.run(`
      INSERT OR REPLACE INTO gypsum_yield_moisture (
        gypsum_amount, temperature, pressure, yield_percent, moisture_g,
        coagulation_efficiency, tenderness, quality, sample_count, id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(
        (SELECT sample_count + 1 FROM gypsum_yield_moisture
         WHERE gypsum_amount = ? AND temperature = ? AND pressure = ?),
        1
      ), COALESCE(
        (SELECT id FROM gypsum_yield_moisture
         WHERE gypsum_amount = ? AND temperature = ? AND pressure = ?),
        NULL
      ), datetime('now','localtime'))`,
      [
        gypsum_amount, temperature, pressure || 5, yield_percent, moisture_g || 0,
        coagulation_efficiency, tenderness, quality,
        gypsum_amount, temperature, pressure || 5,
        gypsum_amount, temperature, pressure || 5
      ]
    );

    db.save();

    const snapshots = db.queryToObjects('SELECT * FROM snapshots WHERE id = ?', [snapshotId]);
    if (snapshots.length === 0) {
      return res.status(404).json({ error: '快照未找到' });
    }

    res.json(snapshots[0]);
  } catch (err) {
    console.error('保存快照失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.delete('/snapshots/:id', (req, res) => {
  try {
    db.run('DELETE FROM snapshots WHERE id = ?', [parseInt(req.params.id)]);
    db.save();
    res.json({ success: true });
  } catch (err) {
    console.error('删除快照失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/snapshots/statistics', (req, res) => {
  try {
    const total = db.queryToObjects('SELECT COUNT(*) as count FROM snapshots')[0]?.count || 0;
    const avgYield = db.queryToObjects('SELECT AVG(yield_percent) as avg FROM snapshots')[0]?.avg || 0;
    const qualities = db.queryToObjects(`
      SELECT quality, COUNT(*) as count, AVG(yield_percent) as avg_yield
      FROM snapshots GROUP BY quality ORDER BY count DESC
    `);

    res.json({
      total_snapshots: total,
      average_yield: avgYield,
      quality_distribution: qualities
    });
  } catch (err) {
    console.error('获取统计数据失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/gypsum-yield-moisture', (req, res) => {
  try {
    const { temperature, pressure } = req.query;
    let sql = 'SELECT * FROM gypsum_yield_moisture WHERE 1=1';
    const params = [];

    if (temperature) {
      sql += ' AND temperature = ?';
      params.push(parseFloat(temperature));
    }
    if (pressure) {
      sql += ' AND pressure = ?';
      params.push(parseInt(pressure));
    }
    sql += ' ORDER BY gypsum_amount ASC';

    const result = db.queryToObjects(sql, params);
    res.json(result);
  } catch (err) {
    console.error('获取石膏-得率数据失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/gypsum-yield-moisture/curve', (req, res) => {
  try {
    const temperature = parseFloat(req.query.temperature) || 80;
    const pressure = parseInt(req.query.pressure) || 5;
    const curve = tofuController.getYieldCurve(temperature, pressure);
    res.json(curve);
  } catch (err) {
    console.error('获取曲线数据失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/ancient-knowledge', (req, res) => {
  try {
    const { dynasty, region, method_name } = req.query;
    let sql = 'SELECT * FROM ancient_tofu_knowledge WHERE 1=1';
    const params = [];

    if (dynasty) {
      sql += ' AND dynasty LIKE ?';
      params.push(`%${dynasty}%`);
    }
    if (region) {
      sql += ' AND region LIKE ?';
      params.push(`%${region}%`);
    }
    if (method_name) {
      sql += ' AND method_name LIKE ?';
      params.push(`%${method_name}%`);
    }
    sql += ' ORDER BY id';

    const result = db.queryToObjects(sql, params);
    res.json(result);
  } catch (err) {
    console.error('获取古代工艺知识失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/ancient-knowledge/:id', (req, res) => {
  try {
    const result = db.queryToObjects('SELECT * FROM ancient_tofu_knowledge WHERE id = ?', [parseInt(req.params.id)]);
    if (result.length === 0) {
      return res.status(404).json({ error: '未找到该工艺记录' });
    }
    res.json(result[0]);
  } catch (err) {
    console.error('获取古代工艺详情失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/optimal-parameters', (req, res) => {
  try {
    const optimal = tofuController.getOptimalParameters();
    res.json(optimal);
  } catch (err) {
    console.error('获取最优参数失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/yield-analysis/trend', (req, res) => {
  try {
    const data = db.queryToObjects('SELECT * FROM gypsum_yield_moisture ORDER BY gypsum_amount');
    const analysis = tofuController.analyzeYieldTrend(data);

    const optimal = db.queryToObjects(`
      SELECT * FROM gypsum_yield_moisture
      ORDER BY yield_percent DESC LIMIT 1
    `)[0] || null;

    res.json({
      ...analysis,
      optimal_record: optimal
    });
  } catch (err) {
    console.error('得率趋势分析失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/yield-analysis/by-parameter', (req, res) => {
  try {
    const { parameter } = req.query;
    let sql;

    switch (parameter) {
      case 'gypsum':
        sql = `
          SELECT gypsum_amount as parameter_value,
                 AVG(yield_percent) as avg_yield,
                 MAX(yield_percent) as max_yield,
                 MIN(yield_percent) as min_yield,
                 COUNT(*) as sample_count
          FROM gypsum_yield_moisture
          GROUP BY gypsum_amount
          ORDER BY gypsum_amount
        `;
        break;
      case 'temperature':
        sql = `
          SELECT temperature as parameter_value,
                 AVG(yield_percent) as avg_yield,
                 MAX(yield_percent) as max_yield,
                 MIN(yield_percent) as min_yield,
                 COUNT(*) as sample_count
          FROM gypsum_yield_moisture
          GROUP BY temperature
          ORDER BY temperature
        `;
        break;
      case 'pressure':
        sql = `
          SELECT pressure as parameter_value,
                 AVG(yield_percent) as avg_yield,
                 MAX(yield_percent) as max_yield,
                 MIN(yield_percent) as min_yield,
                 COUNT(*) as sample_count
          FROM gypsum_yield_moisture
          GROUP BY pressure
          ORDER BY pressure
        `;
        break;
      default:
        return res.status(400).json({ error: '无效的参数类型，可选: gypsum, temperature, pressure' });
    }

    const result = db.queryToObjects(sql);
    const trendAnalysis = tofuController.analyzeYieldTrend(result);

    let optimalValue = null;
    let maxAvgYield = 0;
    result.forEach(r => {
      if (r.avg_yield > maxAvgYield) {
        maxAvgYield = r.avg_yield;
        optimalValue = r.parameter_value;
      }
    });

    res.json({
      parameter,
      data: result,
      trend: trendAnalysis.trend,
      average_yield: trendAnalysis.avg_yield,
      optimal_value: optimalValue,
      max_avg_yield: maxAvgYield
    });
  } catch (err) {
    console.error('参数得率分析失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/quality-distribution', (req, res) => {
  try {
    const temperature = parseFloat(req.query.temperature) || 80;
    const pressure = parseInt(req.query.pressure) || 5;
    const distribution = tofuController.getQualityDistribution(temperature, pressure);
    res.json({
      temperature,
      pressure,
      distribution
    });
  } catch (err) {
    console.error('品质分布分析失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/compare-historical', (req, res) => {
  try {
    const { gypsum_amount, temperature, pressure } = req.body;
    const tofuResult = tofuController.computeTofu(gypsum_amount, temperature, pressure);
    const methods = db.queryToObjects('SELECT * FROM ancient_tofu_knowledge');

    const comparisons = methods.map(method =>
      tofuController.compareWithHistoricalMethod(tofuResult, method)
    );

    comparisons.sort((a, b) => b.similarity_score - a.similarity_score);

    res.json({
      current_result: tofuResult,
      comparisons: comparisons.slice(0, 3)
    });
  } catch (err) {
    console.error('历史工艺对比失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/curves/pressure', (req, res) => {
  try {
    const gypsum = parseFloat(req.query.gypsum) || 2.8;
    const temperature = parseFloat(req.query.temperature) || 80;
    const curve = tofuController.getPressureCurve(gypsum, temperature);
    res.json(curve);
  } catch (err) {
    console.error('获取压力曲线失败:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/curves/temperature', (req, res) => {
  try {
    const gypsum = parseFloat(req.query.gypsum) || 2.8;
    const pressure = parseInt(req.query.pressure) || 5;
    const curve = tofuController.getTemperatureCurve(gypsum, pressure);
    res.json(curve);
  } catch (err) {
    console.error('获取温度曲线失败:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
