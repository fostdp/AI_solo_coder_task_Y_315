const config = require('../../../config');

class ProteinCoagulationModel {
  constructor(config = {}) {
    this.config = {
      optimalCoagulant: 2.8,
      thresholdCoagulant: 1.0,
      sigmoidSlope: 2.5,
      optimalTemp: 80,
      tempStdDev: 10,
      proteinRatio: 0.036,
      fatRatio: 0.029,
      waterRatio: 0.935,
      overCoagulantPenalty: 0.15,
      ...config
    };
  }

  getDefaultConfig() {
    return {};
  }

  computeCalciumEffect(coagulantAmount) {
    const { thresholdCoagulant, sigmoidSlope } = this.config;
    const sigmoidMidpoint = thresholdCoagulant + 0.3;
    return 1 / (1 + Math.exp(-sigmoidSlope * (coagulantAmount - sigmoidMidpoint)));
  }

  computeTemperatureFactor(temperature) {
    const { optimalTemp, tempStdDev } = this.config;
    return Math.exp(-0.5 * Math.pow((temperature - optimalTemp) / tempStdDev, 2));
  }

  computeOverCoagulantFactor(coagulantAmount) {
    const { optimalCoagulant, overCoagulantPenalty } = this.config;
    return coagulantAmount > optimalCoagulant
      ? Math.max(0.6, 1 - overCoagulantPenalty * (coagulantAmount - optimalCoagulant))
      : 1.0;
  }

  computeEfficiency(coagulantAmount, temperature) {
    const { optimalCoagulant } = this.config;
    const calciumEffect = this.computeCalciumEffect(coagulantAmount);
    const calciumConcentrationFactor = calciumEffect * Math.min(1, coagulantAmount / optimalCoagulant);
    const tempFactor = this.computeTemperatureFactor(temperature);
    const overFactor = this.computeOverCoagulantFactor(coagulantAmount);
    return Math.min(1, calciumConcentrationFactor * tempFactor * overFactor);
  }

  computeNetworkStrength(coagulationEfficiency) {
    return Math.max(0, (coagulationEfficiency - 0.2) / 0.8);
  }

  compute(dt, progress, params, mixture) {
    const { coagulantAmount, temperature } = params;
    const efficiency = this.computeEfficiency(coagulantAmount, temperature);
    const networkStrength = this.computeNetworkStrength(efficiency);

    const { proteinRatio, fatRatio } = this.config;
    const coagulatedProtein = proteinRatio * efficiency * progress;
    const trappedFat = fatRatio * (0.8 + 0.2 * efficiency) * progress;

    if (mixture && mixture.state) {
      mixture.state.coagulationEfficiency = efficiency;
      mixture.state.networkStrength = networkStrength;
      if (!mixture.state.composition) mixture.state.composition = {};
      mixture.state.composition.coagulatedProtein = coagulatedProtein;
      mixture.state.composition.trappedFat = trappedFat;
    }

    return {
      efficiency,
      networkStrength,
      coagulatedProtein,
      trappedFat,
      progress
    };
  }

  getEfficiencyCurve(temperature = 80) {
    const result = [];
    for (let g = 0.5; g <= 5.0; g += 0.1) {
      result.push({
        gypsum: Math.round(g * 10) / 10,
        efficiency: this.computeEfficiency(g, temperature)
      });
    }
    return result;
  }
}

module.exports = ProteinCoagulationModel;
