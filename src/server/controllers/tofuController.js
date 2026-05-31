const ProteinCoagulationModel = require('../models/ProteinCoagulationModel');
const WaterDrainageModel = require('../models/WaterDrainageModel');
const PressingModel = require('../models/PressingModel');
const config = require('../../../config');

class TofuController {
  constructor() {
    this.coagulationModel = new ProteinCoagulationModel();
    this.drainageModel = new WaterDrainageModel();
    this.pressingModel = new PressingModel();
  }

  computeTofu(gypsum, temperature, pressure) {
    const { proteinRatio, fatRatio, waterRatio } = this.coagulationModel.config;

    const coagResult = this.coagulationModel.compute(1, 1, {
      coagulantAmount: gypsum,
      temperature
    }, { state: {} });

    const drainageResult = this.drainageModel.compute(1, 1, {
      pressure,
      coagulantAmount: gypsum,
      temperature
    }, { state: { coagulationEfficiency: coagResult.efficiency, networkStrength: coagResult.networkStrength } });

    const pressingResult = this.pressingModel.compute(1, 1, {
      pressure,
      coagulantAmount: gypsum,
      temperature
    }, {
      state: {
        coagulationEfficiency: coagResult.efficiency,
        networkStrength: coagResult.networkStrength,
        composition: {
          waterRetained: drainageResult.waterRetained,
          coagulatedProtein: coagResult.coagulatedProtein,
          trappedFat: coagResult.trappedFat,
          waterReleased: drainageResult.waterReleased
        }
      }
    });

    return {
      gypsum_amount: gypsum,
      temperature,
      pressure,
      coagulation_efficiency: coagResult.efficiency,
      water_retention: drainageResult.retentionRate,
      yield_percent: pressingResult.yieldPercent,
      tenderness: pressingResult.tenderness,
      hardness: pressingResult.hardness,
      quality: pressingResult.quality,
      protein_g: pressingResult.composition.protein,
      fat_g: pressingResult.composition.fat,
      moisture_g: pressingResult.composition.moisture,
      calcium_mg: pressingResult.composition.calcium,
      dry_matter_g: pressingResult.composition.dryMatter,
      coagulated_protein: pressingResult.composition.coagulatedProtein,
      trapped_fat: pressingResult.composition.trappedFat,
      water_retained: pressingResult.composition.waterRetained,
      water_released: pressingResult.composition.waterReleased,
      network_strength: coagResult.networkStrength
    };
  }

  quickCompute(gypsum, temperature, pressure) {
    return this.computeTofu(gypsum, temperature, pressure);
  }

  getYieldCurve(temperature = 80, pressure = 5) {
    const { gypsumRange } = config.tofu;
    const result = [];
    for (let g = gypsumRange.min; g <= gypsumRange.max; g += gypsumRange.step) {
      const tofu = this.computeTofu(g, temperature, pressure);
      result.push({
        gypsum_amount: Math.round(g * 10) / 10,
        temperature,
        pressure,
        yield_percent: tofu.yield_percent,
        moisture_g: tofu.moisture_g,
        coagulation_efficiency: tofu.coagulation_efficiency,
        tenderness: tofu.tenderness,
        quality: tofu.quality
      });
    }
    return result;
  }

  getPressureCurve(gypsum = 2.8, temperature = 80) {
    const { pressureRange } = config.tofu;
    const result = [];
    for (let p = pressureRange.min; p <= pressureRange.max; p += pressureRange.step) {
      const tofu = this.computeTofu(gypsum, temperature, p);
      result.push({
        pressure: p,
        yield_percent: tofu.yield_percent,
        moisture_g: tofu.moisture_g,
        tenderness: tofu.tenderness,
        hardness: tofu.hardness,
        quality: tofu.quality
      });
    }
    return result;
  }

  getTemperatureCurve(gypsum = 2.8, pressure = 5) {
    const { temperatureRange } = config.tofu;
    const result = [];
    for (let t = temperatureRange.min; t <= temperatureRange.max; t += temperatureRange.step) {
      const tofu = this.computeTofu(gypsum, t, pressure);
      result.push({
        temperature: t,
        yield_percent: tofu.yield_percent,
        moisture_g: tofu.moisture_g,
        coagulation_efficiency: tofu.coagulation_efficiency,
        tenderness: tofu.tenderness,
        quality: tofu.quality
      });
    }
    return result;
  }

  getOptimalParameters() {
    let maxYield = 0;
    let optimal = null;

    const { gypsumRange, temperatureRange, pressureRange } = config.tofu;

    for (let g = gypsumRange.min; g <= gypsumRange.max; g += gypsumRange.step * 5) {
      for (let t = temperatureRange.min; t <= temperatureRange.max; t += 5) {
        for (let p = pressureRange.min; p <= pressureRange.max; p += 2) {
          const tofu = this.computeTofu(g, t, p);
          if (tofu.quality === '极品豆腐' && tofu.yield_percent > maxYield) {
            maxYield = tofu.yield_percent;
            optimal = {
              gypsum: Math.round(g * 10) / 10,
              temperature: t,
              pressure: p,
              yield_percent: tofu.yield_percent,
              tenderness: tofu.tenderness,
              moisture_g: tofu.moisture_g
            };
          }
        }
      }
    }

    return optimal || {
      gypsum: config.tofu.optimalGypsum,
      temperature: config.tofu.optimalTemperature,
      pressure: 5,
      yield_percent: 62.5,
      tenderness: 0.55,
      moisture_g: 86.2
    };
  }

  getQualityDistribution(temperature = 80, pressure = 5) {
    return this.pressingModel.getQualityDistribution(
      [config.tofu.gypsumRange.min, config.tofu.gypsumRange.max],
      temperature,
      pressure
    );
  }

  analyzeYieldTrend(data) {
    if (!data || data.length === 0) {
      return { trend: 'insufficient_data', avg_yield: 0, max_yield: 0, min_yield: 0 };
    }

    const yields = data.map(d => d.yield_percent);
    const avg_yield = yields.reduce((a, b) => a + b, 0) / yields.length;
    const max_yield = Math.max(...yields);
    const min_yield = Math.min(...yields);

    let trend = 'stable';
    if (data.length >= 3) {
      const firstThird = yields.slice(0, Math.floor(yields.length / 3));
      const lastThird = yields.slice(Math.floor(yields.length * 2 / 3));
      const firstAvg = firstThird.reduce((a, b) => a + b, 0) / firstThird.length;
      const lastAvg = lastThird.reduce((a, b) => a + b, 0) / lastThird.length;

      if (lastAvg > firstAvg * 1.05) trend = 'increasing';
      else if (lastAvg < firstAvg * 0.95) trend = 'decreasing';
    }

    return { trend, avg_yield, max_yield, min_yield, sample_count: data.length };
  }

  compareWithHistoricalMethod(tofuResult, method) {
    const parseRange = (range) => {
      const match = range.match(/([\d.]+)-([\d.]+)/);
      if (match) {
        return { min: parseFloat(match[1]), max: parseFloat(match[2]) };
      }
      const single = range.match(/[\d.]+/);
      if (single) {
        const val = parseFloat(single[0]);
        return { min: val * 0.9, max: val * 1.1 };
      }
      return null;
    };

    const gypsumRange = parseRange(method.gypsum_range);
    const yieldRange = parseRange(method.yield_range);

    const comparison = {
      method_name: method.method_name,
      dynasty: method.dynasty,
      region: method.region,
      gypsum_match: false,
      yield_match: false,
      gypsum_difference: null,
      yield_difference: null,
      similarity_score: 0
    };

    if (gypsumRange) {
      comparison.gypsum_match = tofuResult.gypsum_amount >= gypsumRange.min && tofuResult.gypsum_amount <= gypsumRange.max;
      comparison.gypsum_difference = tofuResult.gypsum_amount - (gypsumRange.min + gypsumRange.max) / 2;
      comparison.similarity_score += comparison.gypsum_match ? 40 : Math.max(0, 40 - Math.abs(comparison.gypsum_difference) * 20);
    }

    if (yieldRange) {
      comparison.yield_match = tofuResult.yield_percent >= yieldRange.min && tofuResult.yield_percent <= yieldRange.max;
      comparison.yield_difference = tofuResult.yield_percent - (yieldRange.min + yieldRange.max) / 2;
      comparison.similarity_score += comparison.yield_match ? 40 : Math.max(0, 40 - Math.abs(comparison.yield_difference));
    }

    if (tofuResult.quality.includes('品')) {
      const qualityMatch = method.quality_characteristics.includes('嫩') && tofuResult.tenderness > 0.4 ||
        method.quality_characteristics.includes('紧') && tofuResult.tenderness < 0.5;
      comparison.similarity_score += qualityMatch ? 20 : 10;
    }

    return comparison;
  }
}

module.exports = new TofuController();
