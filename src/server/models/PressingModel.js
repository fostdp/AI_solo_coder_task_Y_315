const config = require('../../../config');

class PressingModel {
  constructor(config = {}) {
    this.config = {
      baseHardness: 1.2,
      hardnessPressureCoeff: 0.08,
      tendernessPressureFactor: 0.8,
      maxTenderness: 1.0,
      minTenderness: 0.0,
      proteinRatio: 0.036,
      fatRatio: 0.029,
      waterRatio: 0.935,
      solidsRatio: 0.0,
      calciumContent: 0.29,
      ...config
    };
    this.config.solidsRatio = 1 - this.config.waterRatio - this.config.proteinRatio - this.config.fatRatio;
  }

  getDefaultConfig() {
    return {};
  }

  computeHardness(pressure, coagulationEfficiency) {
    const { baseHardness, hardnessPressureCoeff } = this.config;
    return baseHardness + pressure * hardnessPressureCoeff + (1 - coagulationEfficiency) * 0.3;
  }

  computeTenderness(pressure, waterRetained, coagulatedProtein) {
    const { tendernessPressureFactor, hardnessPressureCoeff, maxTenderness, minTenderness } = this.config;
    const waterPerProtein = (waterRetained / Math.max(0.001, coagulatedProtein)) / 10;
    const pressureTenderness = Math.max(
      minTenderness,
      Math.min(maxTenderness, tendernessPressureFactor - pressure * hardnessPressureCoeff)
    );
    return pressureTenderness * Math.min(1, waterPerProtein);
  }

  computeYield(coagulatedProtein, trappedFat, waterRetained, networkStrength) {
    const { proteinRatio, fatRatio, solidsRatio } = this.config;

    const proteinLoss = (1 - networkStrength) * proteinRatio * 0.9;
    const fatLoss = (1 - networkStrength) * fatRatio * 0.5;
    const netProtein = Math.max(0, coagulatedProtein - proteinLoss * 0.3);
    const netFat = Math.max(0, trappedFat - fatLoss * 0.3);

    const totalOutput = netProtein + netFat + waterRetained + solidsRatio * 0.8 * networkStrength;
    return Math.max(5, totalOutput * 100);
  }

  computeComposition(netProtein, netFat, waterRetained, coagulantAmount, totalOutput) {
    const { calciumContent } = this.config;
    const total = Math.max(0.001, totalOutput);

    return {
      protein: (netProtein / total) * 100,
      fat: (netFat / total) * 100,
      moisture: (waterRetained / total) * 100,
      calcium: (coagulantAmount * calciumContent / total) * 1000,
      dryMatter: ((total - waterRetained) / total) * 100
    };
  }

  static determineQuality(coagulationEfficiency, tenderness, pressure) {
    const { excellent, good, fair } = config.quality;

    if (
      coagulationEfficiency > excellent.minCoagEff &&
      tenderness > excellent.minTenderness &&
      tenderness < excellent.maxTenderness &&
      pressure >= excellent.minPressure &&
      pressure <= excellent.maxPressure
    ) {
      return '极品豆腐';
    } else if (
      coagulationEfficiency > good.minCoagEff &&
      tenderness > good.minTenderness &&
      pressure >= good.minPressure &&
      pressure <= good.maxPressure
    ) {
      return '上品豆腐';
    } else if (coagulationEfficiency > fair.minCoagEff) {
      return '中品豆腐';
    } else {
      return '下品豆腐';
    }
  }

  compute(dt, progress, params, mixture) {
    const { pressure, coagulantAmount, temperature } = params;
    const { proteinRatio, fatRatio, waterRatio, solidsRatio } = this.config;

    const coagEff = mixture?.state?.coagulationEfficiency || 0.5;
    const networkStrength = mixture?.state?.networkStrength || 0.3;
    const waterRetained = mixture?.state?.composition?.waterRetained || waterRatio * 0.5;
    const coagulatedProtein = mixture?.state?.composition?.coagulatedProtein || proteinRatio * 0.5;
    const trappedFat = mixture?.state?.composition?.trappedFat || fatRatio * 0.5;

    const hardness = this.computeHardness(pressure, coagEff);
    const tenderness = this.computeTenderness(pressure, waterRetained, coagulatedProtein);

    const proteinLoss = (1 - networkStrength) * proteinRatio * 0.9;
    const fatLoss = (1 - networkStrength) * fatRatio * 0.5;
    const netProtein = Math.max(0, coagulatedProtein - proteinLoss * 0.3);
    const netFat = Math.max(0, trappedFat - fatLoss * 0.3);

    const yieldPercent = this.computeYield(coagulatedProtein, trappedFat, waterRetained, networkStrength);
    const totalOutput = yieldPercent / 100;
    const composition = this.computeComposition(netProtein, netFat, waterRetained, coagulantAmount, totalOutput);

    const quality = PressingModel.determineQuality(coagEff, tenderness, pressure);

    if (mixture && mixture.state) {
      mixture.state.hardness = hardness;
      mixture.state.tenderness = tenderness;
      mixture.state.yieldPercent = yieldPercent;
      mixture.state.quality = quality;
      if (!mixture.state.composition) mixture.state.composition = {};
      Object.assign(mixture.state.composition, composition);
    }

    return {
      hardness,
      tenderness,
      yieldPercent,
      quality,
      composition: {
        protein: composition.protein,
        fat: composition.fat,
        moisture: composition.moisture,
        calcium: composition.calcium,
        dryMatter: composition.dryMatter,
        coagulatedProtein,
        trappedFat,
        waterRetained,
        waterReleased: mixture?.state?.composition?.waterReleased || 0
      },
      progress
    };
  }

  getQualityDistribution(gypsumRange = [1, 4], temperature = 80, pressure = 5) {
    const coagulationModel = require('./ProteinCoagulationModel');
    const coag = new coagulationModel();
    const result = [];

    for (let g = gypsumRange[0]; g <= gypsumRange[1]; g += 0.2) {
      const coagEff = coag.computeEfficiency(g, temperature);
      const networkStrength = coag.computeNetworkStrength(coagEff);
      const { proteinRatio, fatRatio, waterRatio } = this.config;
      const coagulatedProtein = proteinRatio * coagEff;
      const trappedFat = fatRatio * (0.8 + 0.2 * coagEff);

      const waterDrainage = require('./WaterDrainageModel');
      const drain = new waterDrainage();
      const waterHolding = drain.computeWaterHoldingCapacity(networkStrength);
      const waterRetained = waterRatio * waterHolding;

      const tenderness = this.computeTenderness(pressure, waterRetained, coagulatedProtein);
      const quality = PressingModel.determineQuality(coagEff, tenderness, pressure);
      const yieldPercent = this.computeYield(coagulatedProtein, trappedFat, waterRetained, networkStrength);

      result.push({
        gypsum: Math.round(g * 10) / 10,
        coagulationEfficiency: coagEff,
        tenderness,
        yieldPercent,
        quality
      });
    }
    return result;
  }
}

module.exports = PressingModel;
