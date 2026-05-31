const AncientFoodFramework = (() => {

  class Ingredient {
    constructor(name, amount, unit, properties = {}) {
      this.name = name;
      this.amount = amount;
      this.unit = unit;
      this.properties = properties;
      this.state = 'raw';
    }
    clone() {
      return new Ingredient(this.name, this.amount, this.unit, {...this.properties});
    }
  }

  class Mixture {
    constructor(ingredients = []) {
      this.ingredients = ingredients;
      this.state = {};
    }
    add(ingredient) {
      this.ingredients.push(ingredient);
    }
    getTotalMass() {
      return this.ingredients.reduce((sum, ing) => sum + ing.amount, 0);
    }
    getComponent(name) {
      return this.ingredients.find(i => i.name === name);
    }
  }

  class ProcessStage {
    constructor(name, duration, params = {}) {
      this.name = name;
      this.duration = duration;
      this.params = params;
      this.elapsed = 0;
      this.complete = false;
      this.onComplete = null;
    }
    update(dt, mixture) {
      if (this.complete) return;
      this.elapsed += dt;
      if (this.elapsed >= this.duration) {
        this.complete = true;
        if (this.onComplete) this.onComplete(mixture);
      }
      return this.apply(dt, mixture);
    }
    apply(dt, mixture) {
      return {};
    }
    reset() {
      this.elapsed = 0;
      this.complete = false;
    }
    getProgress() {
      return Math.min(1, this.elapsed / this.duration);
    }
  }

  class ReactionStage extends ProcessStage {
    constructor(name, duration, model, params = {}) {
      super(name, duration, params);
      this.model = model;
    }
    apply(dt, mixture) {
      return this.model.compute(dt, this.getProgress(), this.params, mixture);
    }
  }

  class PhysicalModel {
    constructor(config = {}) {
      this.config = {...this.getDefaultConfig(), ...config};
    }
    getDefaultConfig() {
      return {};
    }
    compute(dt, progress, params, mixture) {
      return {};
    }
  }

  class ProcessingPipeline {
    constructor(name, description = '') {
      this.name = name;
      this.description = description;
      this.stages = [];
      this.currentStageIndex = 0;
      this.mixture = null;
      this.result = null;
      this.state = 'idle';
      this.onStageChange = null;
      this.onComplete = null;
    }
    addStage(stage) {
      this.stages.push(stage);
      return this;
    }
    start(initialMixture) {
      this.mixture = initialMixture;
      this.currentStageIndex = 0;
      this.state = 'running';
      this.stages.forEach(s => s.reset());
      if (this.onStageChange) this.onStageChange(0, this.stages[0]);
    }
    update(dt) {
      if (this.state !== 'running') return {};
      let remainingDt = dt;
      while (this.currentStageIndex < this.stages.length && remainingDt > 0) {
        const stage = this.stages[this.currentStageIndex];
        const stageResult = stage.update(remainingDt, this.mixture);
        if (stage.complete) {
          remainingDt -= stage.duration;
          this.currentStageIndex++;
          if (this.currentStageIndex < this.stages.length && this.onStageChange) {
            this.onStageChange(this.currentStageIndex, this.stages[this.currentStageIndex]);
          }
        } else {
          break;
        }
      }
      if (this.currentStageIndex >= this.stages.length) {
        this.state = 'complete';
        this.result = this.computeFinalResult();
        if (this.onComplete) this.onComplete(this.result);
        return this.result;
      }
      return {};
    }
    computeFinalResult() {
      return null;
    }
    getCurrentStage() {
      return this.stages[this.currentStageIndex] || null;
    }
    getOverallProgress() {
      if (this.stages.length === 0) return 0;
      const total = this.stages.reduce((sum, s) => sum + s.duration, 0);
      const completed = this.stages.slice(0, this.currentStageIndex).reduce((sum, s) => sum + s.duration, 0);
      const current = this.getCurrentStage() ? this.getCurrentStage().getProgress() * this.getCurrentStage().duration : 0;
      return (completed + current) / total;
    }
  }

  class Recipe {
    constructor(name, description) {
      this.name = name;
      this.description = description;
      this.ingredients = [];
      this.stages = [];
    }
    addIngredient(name, amount, unit, properties = {}) {
      this.ingredients.push({name, amount, unit, properties});
      return this;
    }
    addStage(name, duration, model, params = {}) {
      this.stages.push({name, duration, model, params});
      return this;
    }
    createPipeline() {
      const pipeline = new ProcessingPipeline(this.name, this.description);
      const mixture = new Mixture(
        this.ingredients.map(i => new Ingredient(i.name, i.amount, i.unit, {...i.properties}))
      );
      this.stages.forEach(s => {
        pipeline.addStage(new ReactionStage(s.name, s.duration, new s.model(s.params), s.params));
      });
      return {pipeline, mixture};
    }
  }

  class ProductAnalyzer {
    static analyze(mixture, processParams) {
      const total = mixture.getTotalMass();
      const analysis = {};
      if (mixture.state.composition) {
        const comp = mixture.state.composition;
        Object.keys(comp).forEach(key => {
          analysis[key] = (comp[key] / total) * 100;
        });
      }
      return {
        totalMass: total,
        composition: analysis,
        processParams: processParams,
        quality: mixture.state.quality || 'unknown'
      };
    }
  }

  class CalibrationStore {
    constructor() {
      this.data = [];
    }
    addPoint(inputParams, outputMetrics) {
      this.data.push({input: {...inputParams}, output: {...outputMetrics}, timestamp: Date.now()});
    }
    query(inputParams, tolerance = {}) {
      return this.data.filter(point => {
        return Object.keys(inputParams).every(key => {
          const tol = tolerance[key] || 0.1;
          return Math.abs(point.input[key] - inputParams[key]) < tol;
        });
      });
    }
    getTrend(inputKey, outputKey) {
      return this.data
        .map(p => ({x: p.input[inputKey], y: p.output[outputKey]}))
        .sort((a, b) => a.x - b.x);
    }
  }

  return {
    Ingredient,
    Mixture,
    ProcessStage,
    ReactionStage,
    PhysicalModel,
    ProcessingPipeline,
    Recipe,
    ProductAnalyzer,
    CalibrationStore
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AncientFoodFramework;
}
