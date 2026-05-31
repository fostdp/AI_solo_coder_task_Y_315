var AF = AF || (typeof AncientFoodFramework !== 'undefined'
  ? AncientFoodFramework
  : require('./ancient-food-framework.js'));

var WaterDrainageModel = class extends AF.PhysicalModel {
  getDefaultConfig() {
    return {
      waterRatio: 0.935,
      baseReleaseRate: 0.45,
      minPressureFactor: 0.3,
      maxPressureFactor: 1.0,
      pressureScale: 10,
      minCoagFactor: 0.6,
      maxUnboundWater: 0.95,
      waterHoldingCapacityHigh: 0.85,
      waterHoldingCapacityLow: 0.1
    };
  }

  compute(dt, progress, params, mixture) {
    const c = this.config;
    const pressure = params.pressure || 5;
    const coagEff = mixture.state.coagulationEfficiency || 0;
    const networkStrength = mixture.state.networkStrength || 0;

    const pressureFactor = c.minPressureFactor + (pressure / c.pressureScale) * (c.maxPressureFactor - c.minPressureFactor);
    const coagFactor = c.minCoagFactor + (1 - c.minCoagFactor) * coagEff;
    const releaseRate = c.baseReleaseRate * pressureFactor * coagFactor;

    const waterHoldingCapacity = networkStrength * c.waterHoldingCapacityHigh +
      (1 - networkStrength) * c.waterHoldingCapacityLow;

    const totalWater = c.waterRatio;
    const potentialReleased = totalWater * releaseRate;
    const unboundWater = totalWater * (1 - waterHoldingCapacity);
    const actualReleased = Math.min(potentialReleased + unboundWater * 0.7, totalWater * c.maxUnboundWater) * progress;

    const retained = Math.max(0, totalWater - actualReleased);
    const retentionRate = totalWater > 0 ? retained / totalWater : 0;

    if (!mixture.state.composition) mixture.state.composition = {};
    mixture.state.composition.moisture = retained;
    mixture.state.composition.waterRetained = retained;
    mixture.state.composition.waterReleased = actualReleased;
    mixture.state.waterRetention = retentionRate;
    mixture.state.waterReleased = actualReleased;
    mixture.state.waterReleaseRate = releaseRate;

    return {
      waterReleased: actualReleased,
      waterRetained: retained,
      retentionRate: retentionRate,
      releaseRate: releaseRate,
      waterHoldingCapacity: waterHoldingCapacity,
      pressureFactor: pressureFactor
    };
  }

  static getCalibrationData(pressureRange, coagEff = 0.8, networkStrength = 0.75) {
    const model = new WaterDrainageModel();
    return pressureRange.map(p => {
      const mixture = {state: {coagulationEfficiency: coagEff, networkStrength: networkStrength}};
      const result = model.compute(1, 1.0, {pressure: p}, mixture);
      return {
        pressure: p,
        waterRetained: result.waterRetained,
        waterReleased: result.waterReleased,
        retentionRate: result.retentionRate
      };
    });
  }

  static getGypsumWaterRelation(gypsumRange, pressure = 5, temp = 80) {
    const coagModel = typeof ProteinCoagulationModel !== 'undefined'
      ? ProteinCoagulationModel
      : require('./protein-coagulation-model.js');

    const drainModel = new WaterDrainageModel();
    const coagModelInstance = new coagModel();

    return gypsumRange.map(g => {
      const mix1 = {state: {composition: {}}};
      const coagResult = coagModelInstance.compute(1, 1.0, {coagulantAmount: g, temperature: temp}, mix1);
      const mix2 = {
        state: {
          coagulationEfficiency: coagResult.efficiency,
          networkStrength: coagResult.networkStrength
        }
      };
      const drainResult = drainModel.compute(1, 1.0, {pressure: pressure}, mix2);
      return {
        gypsum: g,
        waterRetained: drainResult.waterRetained,
        waterReleased: drainResult.waterReleased,
        moistureContent: drainResult.retentionRate,
        coagEfficiency: coagResult.efficiency
      };
    });
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = WaterDrainageModel;
}
