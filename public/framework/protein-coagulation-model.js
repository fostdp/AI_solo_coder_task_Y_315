var AF = AF || (typeof AncientFoodFramework !== 'undefined'
  ? AncientFoodFramework
  : require('./ancient-food-framework.js'));

var ProteinCoagulationModel = class extends AF.PhysicalModel {
  getDefaultConfig() {
    return {
      optimalCoagulant: 2.8,
      thresholdCoagulant: 1.0,
      sigmoidSlope: 2.5,
      optimalTemp: 80,
      tempStdDev: 10,
      proteinRatio: 0.036,
      fatRatio: 0.029,
      overCoagulantPenalty: 0.15,
      maxOverCoagulantFactor: 0.6
    };
  }

  compute(dt, progress, params, mixture) {
    const c = this.config;
    const coagulant = params.coagulantAmount || 2.5;
    const temp = params.temperature || 80;

    const sigmoidMidpoint = c.thresholdCoagulant + 0.3;
    const calciumEffect = 1 / (1 + Math.exp(-c.sigmoidSlope * (coagulant - sigmoidMidpoint)));
    const calciumConcentrationFactor = calciumEffect * Math.min(1, coagulant / c.optimalCoagulant);

    const tempFactor = Math.exp(-0.5 * Math.pow((temp - c.optimalTemp) / c.tempStdDev, 2));
    const overCoagulantFactor = coagulant > c.optimalCoagulant
      ? Math.max(c.maxOverCoagulantFactor, 1 - c.overCoagulantPenalty * (coagulant - c.optimalCoagulant))
      : 1.0;

    const efficiency = Math.min(1, calciumConcentrationFactor * tempFactor * overCoagulantFactor) * progress;

    const coagulatedProtein = c.proteinRatio * efficiency;
    const trappedFat = c.fatRatio * (0.8 + 0.2 * efficiency);
    const networkStrength = Math.max(0, (efficiency - 0.2) / 0.8);

    if (!mixture.state.composition) {
      mixture.state.composition = {
        protein: 0,
        fat: 0,
        moisture: 0,
        calcium: 0,
        coagulatedProtein: 0,
        trappedFat: 0
      };
    }

    mixture.state.composition.protein = coagulatedProtein;
    mixture.state.composition.fat = trappedFat;
    mixture.state.composition.calcium = coagulant * 0.29 * 0.4 * efficiency;
    mixture.state.composition.coagulatedProtein = coagulatedProtein;
    mixture.state.composition.trappedFat = trappedFat;
    mixture.state.coagulationEfficiency = efficiency;
    mixture.state.networkStrength = networkStrength;

    return {
      efficiency: efficiency,
      coagulatedProtein: coagulatedProtein,
      networkStrength: networkStrength,
      calciumEffect: calciumEffect,
      tempFactor: tempFactor
    };
  }

  static getCalibrationData(coagulantRange, temp = 80) {
    const model = new ProteinCoagulationModel();
    return coagulantRange.map(g => {
      const result = model.compute(1, 1.0, {coagulantAmount: g, temperature: temp}, {state: {composition: {}}});
      return {
        gypsum: g,
        efficiency: result.efficiency,
        networkStrength: result.networkStrength
      };
    });
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ProteinCoagulationModel;
}
