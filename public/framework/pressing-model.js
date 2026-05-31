var AF = AF || (typeof AncientFoodFramework !== 'undefined'
  ? AncientFoodFramework
  : require('./ancient-food-framework.js'));

var PressingModel = class extends AF.PhysicalModel {
  getDefaultConfig() {
    return {
      baseHardness: 1.2,
      hardnessPressureCoeff: 0.08,
      waterPerProteinScale: 10,
      solidsRatio: 0.015,
      proteinLossCoeff: 0.9,
      fatLossCoeff: 0.5
    };
  }

  compute(dt, progress, params, mixture) {
    const c = this.config;
    const pressure = params.pressure || 5;
    const coagEff = mixture.state.coagulationEfficiency || 0;
    const networkStrength = mixture.state.networkStrength || 0;
    const comp = mixture.state.composition || {};

    const waterRetained = comp.waterRetained || 0;
    const coagulatedProtein = comp.coagulatedProtein || 0;
    const trappedFat = comp.trappedFat || 0;

    const waterPerProtein = (waterRetained / Math.max(0.001, coagulatedProtein)) / c.waterPerProteinScale;
    const pressureTenderness = Math.max(0, Math.min(1, c.baseHardness - pressure * c.hardnessPressureCoeff));
    const tenderness = pressureTenderness * Math.min(1, waterPerProtein);
    const hardness = 1 - tenderness;

    const proteinLoss = (1 - coagEff) * 0.036 * c.proteinLossCoeff;
    const fatLoss = (1 - networkStrength) * 0.029 * c.fatLossCoeff;
    const netProtein = Math.max(0, coagulatedProtein - proteinLoss * 0.3);
    const netFat = Math.max(0, trappedFat - fatLoss * 0.3);

    const totalOutput = netProtein + netFat + waterRetained + c.solidsRatio * 0.8 * networkStrength;
    const yieldPercent = Math.max(5, totalOutput * 100);

    const total = Math.max(0.001, totalOutput);
    const proteinPer100g = (netProtein / total) * 100;
    const fatPer100g = (netFat / total) * 100;
    const waterPer100g = (waterRetained / total) * 100;
    const coagulant = params.coagulantAmount || 2.5;
    const calciumPer100g = (coagulant * 0.29 * 0.4 * coagEff / total) * 1000;
    const dryMatterPer100g = 100 - waterPer100g;

    if (!mixture.state.composition) mixture.state.composition = {};
    mixture.state.composition.protein = proteinPer100g;
    mixture.state.composition.fat = fatPer100g;
    mixture.state.composition.moisture = waterPer100g;
    mixture.state.composition.calcium = calciumPer100g;
    mixture.state.composition.dryMatter = dryMatterPer100g;
    mixture.state.composition.netProtein = netProtein;
    mixture.state.composition.netFat = netFat;

    mixture.state.tenderness = tenderness;
    mixture.state.hardness = hardness;
    mixture.state.yieldPercent = yieldPercent;
    mixture.state.totalOutput = totalOutput;

    return {
      tenderness: tenderness,
      hardness: hardness,
      yieldPercent: yieldPercent,
      proteinPer100g: proteinPer100g,
      fatPer100g: fatPer100g,
      moisturePer100g: waterPer100g,
      calciumPer100g: calciumPer100g,
      dryMatterPer100g: dryMatterPer100g,
      totalOutput: totalOutput
    };
  }

  static determineQuality(coagEff, tenderness, pressure) {
    if (coagEff > 0.85 && tenderness > 0.4 && tenderness < 0.75 && pressure >= 4 && pressure <= 7) {
      return '极品豆腐';
    } else if (coagEff > 0.7 && tenderness > 0.3 && pressure >= 3 && pressure <= 8) {
      return '上品豆腐';
    } else if (coagEff > 0.4) {
      return '中品豆腐';
    } else {
      return '下品豆腐';
    }
  }

  static getCalibrationData(pressureRange, coagEff = 0.9, networkStrength = 0.875) {
    const model = new PressingModel();
    return pressureRange.map(p => {
      const mixture = {
        state: {
          coagulationEfficiency: coagEff,
          networkStrength: networkStrength,
          composition: {
            waterRetained: 0.55,
            coagulatedProtein: 0.032,
            trappedFat: 0.026
          }
        }
      };
      const result = model.compute(1, 1.0, {pressure: p, coagulantAmount: 2.8}, mixture);
      return {
        pressure: p,
        tenderness: result.tenderness,
        hardness: result.hardness,
        yieldPercent: result.yieldPercent
      };
    });
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PressingModel;
}
