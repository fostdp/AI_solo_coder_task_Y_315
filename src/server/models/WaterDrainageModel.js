class WaterDrainageModel {
  constructor(config = {}) {
    this.config = {
      waterRatio: 0.935,
      baseReleaseRate: 0.45,
      minPressureFactor: 0.3,
      maxPressureFactor: 1.0,
      minCoagFactor: 0.6,
      maxCoagFactor: 1.0,
      maxWaterRelease: 0.95,
      minWaterHolding: 0.1,
      maxWaterHolding: 0.85,
      ...config
    };
  }

  getDefaultConfig() {
    return {};
  }

  computePressureFactor(pressure) {
    const { minPressureFactor, maxPressureFactor } = this.config;
    return minPressureFactor + (pressure / 10) * (maxPressureFactor - minPressureFactor);
  }

  computeCoagulationFactor(coagulationEfficiency) {
    const { minCoagFactor, maxCoagFactor } = this.config;
    return minCoagFactor + coagulationEfficiency * (maxCoagFactor - minCoagFactor);
  }

  computeWaterHoldingCapacity(networkStrength) {
    const { minWaterHolding, maxWaterHolding } = this.config;
    return networkStrength * maxWaterHolding + (1 - networkStrength) * minWaterHolding;
  }

  computeWaterReleaseRate(pressure, coagulationEfficiency) {
    const { baseReleaseRate } = this.config;
    const pressureFactor = this.computePressureFactor(pressure);
    const coagFactor = this.computeCoagulationFactor(coagulationEfficiency);
    return baseReleaseRate * pressureFactor * coagFactor;
  }

  compute(dt, progress, params, mixture) {
    const { pressure, coagulantAmount, temperature } = params;
    const { waterRatio, maxWaterRelease } = this.config;

    const coagEff = mixture?.state?.coagulationEfficiency || 0.5;
    const networkStrength = mixture?.state?.networkStrength || 0.3;

    const waterReleaseRate = this.computeWaterReleaseRate(pressure, coagEff);
    const waterHoldingCapacity = this.computeWaterHoldingCapacity(networkStrength);

    const potentialWaterReleased = waterRatio * waterReleaseRate * progress;
    const unboundWater = waterRatio * (1 - waterHoldingCapacity);
    const actualWaterReleased = Math.min(
      potentialWaterReleased + unboundWater * 0.7 * progress,
      waterRatio * maxWaterRelease
    );
    const waterRetained = Math.max(0, waterRatio - actualWaterReleased);
    const retentionRate = waterRatio > 0 ? waterRetained / waterRatio : 0;

    if (mixture && mixture.state) {
      mixture.state.waterRetention = retentionRate;
      if (!mixture.state.composition) mixture.state.composition = {};
      mixture.state.composition.waterRetained = waterRetained;
      mixture.state.composition.waterReleased = actualWaterReleased;
      mixture.state.composition.moisture = (waterRetained / Math.max(0.001, 1 - waterRatio + waterRetained)) * 100;
    }

    return {
      waterReleaseRate,
      waterHoldingCapacity,
      waterRetained,
      waterReleased: actualWaterReleased,
      retentionRate,
      progress
    };
  }

  getWaterReleaseCurve(pressureRange = [1, 10], coagulationEfficiency = 0.7) {
    const result = [];
    for (let p = pressureRange[0]; p <= pressureRange[1]; p++) {
      result.push({
        pressure: p,
        releaseRate: this.computeWaterReleaseRate(p, coagulationEfficiency)
      });
    }
    return result;
  }
}

module.exports = WaterDrainageModel;
