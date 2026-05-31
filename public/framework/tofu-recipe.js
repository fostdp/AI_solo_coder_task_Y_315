(function() {
  var AF;
  if (typeof AncientFoodFramework !== 'undefined') {
    AF = AncientFoodFramework;
  } else if (typeof require === 'function') {
    AF = require('./ancient-food-framework.js');
  }

  var ProteinCoagulationModel, WaterDrainageModel, PressingModel;
  if (typeof require === 'function' && typeof module !== 'undefined' && module.exports) {
    ProteinCoagulationModel = require('./protein-coagulation-model.js');
    WaterDrainageModel = require('./water-drainage-model.js');
    PressingModel = require('./pressing-model.js');
  } else {
    ProteinCoagulationModel = window.ProteinCoagulationModel;
    WaterDrainageModel = window.WaterDrainageModel;
    PressingModel = window.PressingModel;
  }

  const TofuRecipe = (() => {

  function createRecipe(params = {}) {
    const recipe = new AF.Recipe('豆腐制作', '中国传统卤水豆腐制作工艺');

    recipe.addIngredient('豆浆', 100, 'g', {
      proteinRatio: 0.036,
      fatRatio: 0.029,
      waterRatio: 0.935,
      temperature: params.temperature || 80
    });
    recipe.addIngredient('石膏', params.gypsum || 2.5, 'g', {
      type: 'coagulant',
      calciumContent: 0.29
    });

    recipe.addStage('加入石膏', 3, ProteinCoagulationModel, {
      coagulantAmount: params.gypsum || 2.5,
      temperature: params.temperature || 80
    });

    recipe.addStage('搅拌点浆', 3.5, ProteinCoagulationModel, {
      coagulantAmount: params.gypsum || 2.5,
      temperature: params.temperature || 80
    });

    recipe.addStage('蛋白质凝聚', 4, WaterDrainageModel, {
      pressure: params.pressure || 5,
      coagulantAmount: params.gypsum || 2.5,
      temperature: params.temperature || 80
    });

    recipe.addStage('压制成型', 4.5, PressingModel, {
      pressure: params.pressure || 5,
      coagulantAmount: params.gypsum || 2.5,
      temperature: params.temperature || 80
    });

    return recipe;
  }

  function process(gypsum = 2.5, temperature = 80, pressure = 5) {
    const recipe = createRecipe({ gypsum, temperature, pressure });
    const { pipeline, mixture } = recipe.createPipeline();

    pipeline.computeFinalResult = () => {
      const comp = mixture.state.composition || {};
      const coagEff = mixture.state.coagulationEfficiency || 0;
      const tenderness = mixture.state.tenderness || 0;

      const result = {
        coagulationEfficiency: coagEff,
        waterRetention: mixture.state.waterRetention || 0,
        yieldPercent: mixture.state.yieldPercent || 0,
        tenderness: tenderness,
        hardness: mixture.state.hardness || 0,
        quality: PressingModel.determineQuality(coagEff, tenderness, pressure),
        composition: {
          protein: comp.protein || 0,
          fat: comp.fat || 0,
          moisture: comp.moisture || 0,
          calcium: comp.calcium || 0,
          dryMatter: comp.dryMatter || 0,
          coagulatedProtein: comp.coagulatedProtein || 0,
          trappedFat: comp.trappedFat || 0,
          waterRetained: comp.waterRetained || 0,
          waterReleased: comp.waterReleased || 0
        }
      };
      mixture.state.quality = result.quality;
      return result;
    };

    return { pipeline, mixture, recipe };
  }

  function quickCompute(gypsum = 2.5, temperature = 80, pressure = 5) {
    const { pipeline, mixture } = process(gypsum, temperature, pressure);
    pipeline.start(mixture);

    const totalDuration = pipeline.stages.reduce((sum, s) => sum + s.duration, 0);
    pipeline.update(totalDuration);

    if (!pipeline.result) {
      pipeline.result = pipeline.computeFinalResult();
    }

    return pipeline.result;
  }

  function getYieldCurve(temperature = 80, pressure = 5) {
    const gypsumValues = [];
    for (let g = 0.5; g <= 5.0; g += 0.1) {
      const result = quickCompute(g, temperature, pressure);
      gypsumValues.push({
        gypsum: Math.round(g * 10) / 10,
        yieldPercent: result.yieldPercent,
        moisture: result.composition.moisture,
        coagEff: result.coagulationEfficiency,
        tenderness: result.tenderness,
        quality: result.quality
      });
    }
    return gypsumValues;
  }

  function getPressureCurve(gypsum = 2.8, temperature = 80) {
    const pressureValues = [];
    for (let p = 1; p <= 10; p += 1) {
      const result = quickCompute(gypsum, temperature, p);
      pressureValues.push({
        pressure: p,
        yieldPercent: result.yieldPercent,
        moisture: result.composition.moisture,
        tenderness: result.tenderness,
        hardness: result.hardness,
        quality: result.quality
      });
    }
    return pressureValues;
  }

  return {
    createRecipe,
    process,
    quickCompute,
    getYieldCurve,
    getPressureCurve
  };
})();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TofuRecipe;
  } else {
    window.TofuRecipe = TofuRecipe;
  }
})();
