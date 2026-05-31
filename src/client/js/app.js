class TofuApp {
  constructor() {
    this.initStore();
    this.initRenderer();
    this.initComponents();
    this.initAnimation();
    this.bindEvents();
    this.start();
  }

  initStore() {
    this.store = createStore({
      gypsum: 2.5,
      temperature: 80,
      pressure: 5,
      isRunning: false,
      isComplete: false,
      stage: 0,
      stageTime: 0,
      totalProgress: 0,
      result: null,
      shouldSave: false,
      curveData: [],
      snapshots: [],
      knowledge: [],
      chartVisible: false
    });

    this.store.use(loggerMiddleware);
  }

  initRenderer() {
    const canvas = document.getElementById('tofuCanvas');
    this.renderer = new CanvasRenderer(canvas);
    this.particleSystem = new SoymilkParticleSystem(canvas);

    const chartCanvas = document.getElementById('gypsumChartCanvas');
    this.chartRenderer = new ChartRenderer(chartCanvas);

    this.STAGES = {
      IDLE: -1,
      ADDING_GYPSUM: 0,
      STIRRING: 1,
      COAGULATING: 2,
      PRESSING: 3,
      COMPLETE: 4
    };

    this.STAGE_NAMES = [
      '加入石膏',
      '搅拌点浆',
      '蛋白质凝聚',
      '压制成型'
    ];

    this.STAGE_DURATIONS = [3, 3.5, 4, 4.5];
    this.TOTAL_DURATION = this.STAGE_DURATIONS.reduce((a, b) => a + b, 0);
  }

  initComponents() {
    const controlContainer = document.getElementById('controlContainer');
    this.controlPanel = new ControlPanel(controlContainer, this.store);

    this.stageText = document.getElementById('stageText');
    this.progressBar = document.getElementById('progressBar');
    this.resultPanel = document.getElementById('resultPanel');
    this.snapshotList = document.getElementById('snapshotList');
    this.knowledgeList = document.getElementById('knowledgeList');
    this.toggleChartBtn = document.getElementById('toggleChartBtn');
    this.chartArea = document.getElementById('chartArea');
  }

  initAnimation() {
    this.animationState = {
      particles: [],
      curds: [],
      drips: [],
      smokeParticles: [],
      stirAngle: 0,
      pressY: 0,
      tofuHeight: 0,
      lastTime: performance.now()
    };

    this.pipeline = null;
    this.mixture = null;
  }

  bindEvents() {
    this.toggleChartBtn.addEventListener('click', () => {
      const visible = !this.store.getState().chartVisible;
      this.store.setState({ chartVisible: visible });
      this.chartArea.style.display = visible ? 'block' : 'none';
      this.toggleChartBtn.textContent = visible ? '隐藏曲线' : '显示曲线';
      if (visible) {
        this.loadCurveData();
      }
    });

    this.store.subscribe('isRunning', (isRunning) => {
      if (isRunning) {
        this.startTofuProcess();
      }
    });

    this.store.subscribe('isComplete', (isComplete) => {
      if (isComplete) {
        this.displayResult();
      }
    });

    this.store.subscribe('shouldSave', (shouldSave) => {
      if (shouldSave) {
        this.saveSnapshot();
      }
    });

    this.store.subscribe('gypsum', () => {
      if (this.store.getState().chartVisible) {
        this.loadCurveData();
      }
    });

    this.store.subscribe('temperature', () => {
      if (this.store.getState().chartVisible) {
        this.loadCurveData();
      }
    });

    this.store.subscribe('pressure', () => {
      if (this.store.getState().chartVisible) {
        this.loadCurveData();
      }
    });
  }

  async start() {
    this.loadSnapshots();
    this.loadKnowledge();
    this.animate();
  }

  startTofuProcess() {
    const state = this.store.getState();

    this.animationState.particles = [];
    this.animationState.curds = [];
    this.animationState.drips = [];
    this.animationState.smokeParticles = [];
    this.animationState.stirAngle = 0;
    this.animationState.pressY = 0;
    this.animationState.tofuHeight = 0;
    this.animationState.lastTime = performance.now();

    const { process } = TofuRecipe;
    const result = process(state.gypsum, state.temperature, state.pressure);
    this.pipeline = result.pipeline;
    this.mixture = result.mixture;
    this.pipeline.start(this.mixture);

    const w = this.renderer.width / this.renderer.dpr;
    const h = this.renderer.height / this.renderer.dpr;
    const bucketL = w * 0.2;
    const bucketR = w * 0.8;
    const bucketT = h * 0.35;
    const bucketB = h * 0.82;

    this.particleSystem.setBucketBounds(bucketL, bucketR, bucketT, bucketB);

    for (let i = 0; i < 80; i++) {
      const x = bucketL + 15 + Math.random() * (bucketR - bucketL - 30);
      const y = bucketT + 20 + Math.random() * (bucketB - bucketT - 40);
      this.particleSystem.spawnSoymilkParticle(x, y);
    }

    this.store.setState({ stage: this.STAGES.ADDING_GYPSUM, stageTime: 0, totalProgress: 0, result: null });
  }

  animate() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.animationState.lastTime) / 1000);
    this.animationState.lastTime = now;

    const state = this.store.getState();

    this.render();

    if (state.isRunning && !state.isComplete) {
      this.updateAnimation(dt);
      this.updatePipeline(dt);
    }

    requestAnimationFrame(() => this.animate());
  }

  updateAnimation(dt) {
    const state = this.store.getState();
    const w = this.renderer.width / this.renderer.dpr;
    const h = this.renderer.height / this.renderer.dpr;
    const bucketL = w * 0.2;
    const bucketR = w * 0.8;
    const bucketT = h * 0.35;
    const bucketB = h * 0.82;

    if (state.stage === this.STAGES.ADDING_GYPSUM) {
      if (Math.random() < 0.3) {
        const x = w * 0.5 + (Math.random() - 0.5) * 40;
        const y = bucketT - 40;
        this.particleSystem.spawnGypsumParticle(x, y);
      }

      this.particleSystem.update(dt, (p) => {
        if (p.type === 'gypsum' && p.y > bucketT + 10) {
          p.life -= 0.05;
        }
      });
    }

    if (state.stage === this.STAGES.STIRRING) {
      this.animationState.stirAngle += dt * 3;

      this.particleSystem.update(dt, (p) => {
        const cx = w * 0.5;
        const cy = (bucketT + bucketB) / 2;
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx) + dt * 2;

        p.x = cx + dist * Math.cos(angle);
        p.y = cy + dist * Math.sin(angle);
        p.x += (Math.random() - 0.5) * 0.5;
        p.y += (Math.random() - 0.5) * 0.5;

        p.x = Math.max(bucketL + 15, Math.min(bucketR - 15, p.x));
        p.y = Math.max(bucketT + 15, Math.min(bucketB - 15, p.y));
      });
    }

    if (state.stage === this.STAGES.COAGULATING) {
      if (this.animationState.curds.length === 0) {
        for (let i = 0; i < 25; i++) {
          const x = bucketL + 30 + Math.random() * (bucketR - bucketL - 60);
          const y = bucketT + 30 + Math.random() * (bucketB - bucketT - 60);
          this.particleSystem.spawnCurdParticle(x, y, 3 + Math.random() * 5);
        }
      }

      this.particleSystem.update(dt, (p) => {
        if (p.type === 'curd') {
          p.r += (p.targetR - p.r) * dt * 0.8;
          p.opacity = Math.min(1, p.opacity + dt * 0.6);
          p.x += p.vx * dt * 10;
          p.y += p.vy * dt * 10;
          p.x += (w * 0.5 - p.x) * dt * 0.1;
          p.y += ((bucketT + bucketB) / 2 - p.y) * dt * 0.05;

          if (p.x < bucketL + 20) p.vx += 0.1;
          if (p.x > bucketR - 20) p.vx -= 0.1;
          if (p.y < bucketT + 20) p.vy += 0.1;
          if (p.y > bucketB - 20) p.vy -= 0.1;
        }
      });
    }

    if (state.stage === this.STAGES.PRESSING) {
      this.animationState.pressY = Math.min(1, state.stageTime / 4);
      const result = state.result || { coagulationEfficiency: 0.5 };
      this.animationState.tofuHeight = result.coagulationEfficiency * 0.6 + 0.1;

      const pressureDripRate = 0.08 + (state.pressure / 10) * 0.35;
      if (Math.random() < pressureDripRate * this.animationState.pressY) {
        const x = bucketL + 20 + Math.random() * (bucketR - bucketL - 40);
        const y = bucketB;
        const speed = 1 + state.pressure * 0.1;
        this.particleSystem.spawnWaterDrip(x, y, speed);
      }

      this.particleSystem.update(dt, (p) => {
        if (p.type === 'water') {
          p.life -= dt * 0.5;
        }
      });
    }

    if (state.temperature > 60 && state.stage <= this.STAGES.STIRRING && state.stage >= 0) {
      if (Math.random() < (state.temperature - 50) / 150) {
        const x = w * 0.35 + Math.random() * w * 0.3;
        const y = h * 0.32;
        this.particleSystem.spawnSmokeParticle(x, y);
      }
    }

    this.particleSystem.update(dt, (p) => {
      if (p.type === 'smoke') {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= dt * 0.3;
      }
    });
  }

  updatePipeline(dt) {
    if (!this.pipeline) return;

    const state = this.store.getState();
    let newStage = state.stage;
    let newStageTime = state.stageTime + dt;
    let newTotalProgress = state.totalProgress + dt / this.TOTAL_DURATION;

    const stageDuration = this.STAGE_DURATIONS[state.stage];
    if (newStageTime >= stageDuration && state.stage < this.STAGES.PRESSING) {
      newStageTime -= stageDuration;
      newStage = state.stage + 1;

      if (newStage === this.STAGES.PRESSING) {
        this.pipeline.update(this.STAGE_DURATIONS.slice(0, newStage).reduce((a, b) => a + b, 0));
      }
    }

    if (newStage === this.STAGES.PRESSING && newStageTime >= this.STAGE_DURATIONS[this.STAGES.PRESSING]) {
      const result = this.pipeline.update(this.TOTAL_DURATION);
      if (!this.pipeline.result) {
        this.pipeline.result = this.pipeline.computeFinalResult();
      }

      const finalResult = this.pipeline.result;
      const tofuResult = {
        gypsum_amount: state.gypsum,
        temperature: state.temperature,
        pressure: state.pressure,
        coagulation_efficiency: finalResult.coagulationEfficiency,
        water_retention: finalResult.waterRetention,
        yield_percent: finalResult.yieldPercent,
        tenderness: finalResult.tenderness,
        hardness: finalResult.hardness,
        quality: finalResult.quality,
        protein_g: finalResult.composition.protein,
        fat_g: finalResult.composition.fat,
        moisture_g: finalResult.composition.moisture,
        calcium_mg: finalResult.composition.calcium,
        dry_matter_g: finalResult.composition.dryMatter,
        coagulated_protein: finalResult.composition.coagulatedProtein,
        trapped_fat: finalResult.composition.trappedFat,
        water_retained: finalResult.composition.waterRetained,
        water_released: finalResult.composition.waterReleased
      };

      this.store.setState({
        isRunning: false,
        isComplete: true,
        stage: this.STAGES.COMPLETE,
        result: tofuResult
      });
      return;
    }

    this.store.setState({
      stage: newStage,
      stageTime: newStageTime,
      totalProgress: Math.min(1, newTotalProgress)
    });
  }

  render() {
    const state = this.store.getState();
    const w = this.renderer.width / this.renderer.dpr;
    const h = this.renderer.height / this.renderer.dpr;
    const bucketL = w * 0.2;
    const bucketR = w * 0.8;
    const bucketT = h * 0.35;
    const bucketB = h * 0.82;

    this.renderer.clear();

    this.renderer.drawFire(w * 0.15, h * 0.82, state.temperature);
    this.renderer.drawBucket(bucketL, bucketR, bucketT, bucketB);

    const fillLevel = state.isComplete ? 0.3 : 0.9;
    this.renderer.drawSoymilk(bucketL, bucketR, bucketT, bucketB, fillLevel, state.temperature);

    if (state.stage === this.STAGES.STIRRING) {
      this.renderer.drawStirrer(w * 0.5, bucketT + 50, this.animationState.stirAngle);
    }

    if (state.stage === this.STAGES.PRESSING || state.isComplete) {
      const pressProgress = state.isComplete ? 1 : this.animationState.pressY;
      const hardness = state.result?.hardness || 0.5;
      this.renderer.drawPress(bucketL, bucketR, bucketT, bucketB, pressProgress, hardness);
    }

    if (state.isComplete) {
      const quality = state.result?.quality || '中品豆腐';
      this.renderer.drawTofuBlock(bucketL, bucketR, bucketT, bucketB, this.animationState.tofuHeight, quality);
    }

    this.particleSystem.drawAll();

    this.renderer.drawProgressBar(w * 0.1, h * 0.08, w * 0.8, 8, state.totalProgress);

    const stageName = state.stage >= 0 && state.stage < 4
      ? this.STAGE_NAMES[state.stage]
      : (state.isComplete ? '制作完成' : '准备就绪');
    this.renderer.drawText(stageName, w / 2, h * 0.12, {
      align: 'center',
      font: 'bold 16px sans-serif',
      shadow: true
    });

    if (state.stage >= 0 && state.stage < 4) {
      const stageDuration = this.STAGE_DURATIONS[state.stage];
      const stageProgress = Math.min(1, state.stageTime / stageDuration);
      const stageProgressText = `${(stageProgress * 100).toFixed(0)}%`;
      this.renderer.drawText(stageProgressText, w / 2, h * 0.18, {
        align: 'center',
        font: '12px sans-serif',
        color: '#b8976a'
      });
    }

    if (state.isComplete && state.result) {
      this.renderer.drawText(`得率: ${state.result.yield_percent.toFixed(1)}%`, w * 0.1, h * 0.92, {
        font: 'bold 13px sans-serif',
        color: '#f0c75e'
      });
      this.renderer.drawText(`品质: ${state.result.quality}`, w * 0.5, h * 0.92, {
        align: 'center',
        font: 'bold 13px sans-serif',
        color: this.getQualityColor(state.result.quality)
      });
      this.renderer.drawText(`嫩度: ${(state.result.tenderness * 100).toFixed(0)}%`, w * 0.9, h * 0.92, {
        align: 'right',
        font: 'bold 13px sans-serif',
        color: '#f0c75e'
      });
    }
  }

  getQualityColor(quality) {
    switch (quality) {
      case '极品豆腐': return '#ffd700';
      case '上品豆腐': return '#4a90d9';
      case '中品豆腐': return '#5bb85b';
      default: return '#e74c3c';
    }
  }

  displayResult() {
    const state = this.store.getState();
    const result = state.result;
    if (!result) return;

    let qualityClass = 'quality-fair';
    if (result.quality === '极品豆腐') qualityClass = 'quality-excellent';
    else if (result.quality === '上品豆腐') qualityClass = 'quality-good';
    else if (result.quality === '下品豆腐') qualityClass = 'quality-poor';

    this.resultPanel.innerHTML = `
      <h3>豆腐成品</h3>
      <div style="text-align:center;margin-bottom:15px;">
        <span class="quality-badge ${qualityClass}">${result.quality}</span>
      </div>
      <div class="metrics-grid">
        <div class="metric-item">
          <div class="metric-label">得率</div>
          <div class="metric-value">${result.yield_percent.toFixed(1)}%</div>
          <div class="metric-sub">黄豆→豆腐转化率</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">嫩度</div>
          <div class="metric-value">${(result.tenderness * 100).toFixed(0)}%</div>
          <div class="metric-sub">${result.tenderness > 0.6 ? '软嫩' : result.tenderness > 0.4 ? '适中' : '紧实'}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">硬度</div>
          <div class="metric-value">${result.hardness.toFixed(1)}</div>
          <div class="metric-sub">kg/cm²</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">凝聚效率</div>
          <div class="metric-value">${(result.coagulation_efficiency * 100).toFixed(0)}%</div>
          <div class="metric-sub">蛋白质凝固</div>
        </div>
      </div>
      <h3 style="margin-top:15px;">成分分析</h3>
      <ul class="composition-list">
        <li><span class="comp-name">水分</span><span class="comp-value">${result.moisture_g.toFixed(1)}%</span></li>
        <li><span class="comp-name">蛋白质</span><span class="comp-value">${result.protein_g.toFixed(1)}%</span></li>
        <li><span class="comp-name">脂肪</span><span class="comp-value">${result.fat_g.toFixed(1)}%</span></li>
        <li><span class="comp-name">钙</span><span class="comp-value">${result.calcium_mg.toFixed(0)}mg/100g</span></li>
        <li><span class="comp-name">干物质</span><span class="comp-value">${result.dry_matter_g.toFixed(1)}%</span></li>
      </ul>
    `;

    this.stageText.textContent = '制作完成';
    this.progressBar.style.width = '100%';
  }

  async loadCurveData() {
    const state = this.store.getState();
    try {
      const data = await api.getGypsumYieldCurve(state.temperature, state.pressure);
      this.store.setState({ curveData: data });
      this.drawChart();
    } catch (err) {
      console.error('加载曲线数据失败:', err);
    }
  }

  drawChart() {
    const state = this.store.getState();
    const data = state.curveData;
    if (!data || data.length === 0) return;

    const gypsumMin = 0.5;
    const gypsumMax = 5.0;
    const yieldMax = Math.max(...data.map(d => d.yield_percent)) * 1.1;
    const moistureMax = Math.max(...data.map(d => d.moisture_g)) * 1.1;

    this.chartRenderer.clear();

    const yieldBounds = this.chartRenderer.drawSmoothLine(
      data, 'gypsum_amount', 'yield_percent', '#4a90d9', 2
    );

    this.chartRenderer.drawYAxisRight(70, 95, '#5bb85b', '含水率(%)');

    const moistureData = data.map(d => ({
      ...d,
      moisture_norm: ((d.moisture_g - 70) / 25) * (yieldMax * 0.9) + yieldMax * 0.05
    }));

    this.chartRenderer.drawSmoothLine(
      moistureData, 'gypsum_amount', 'moisture_norm', '#5bb85b', 2
    );

    this.chartRenderer.drawGrid(gypsumMin, gypsumMax, 0, yieldMax, 5);

    const quick = TofuRecipe.quickCompute(state.gypsum, state.temperature, state.pressure);
    if (quick && quick.yieldPercent) {
      this.chartRenderer.drawPoint(
        state.gypsum, quick.yieldPercent,
        gypsumMin, gypsumMax, 0, yieldMax,
        '#e74c3c', 5
      );
    }

    if (quick && quick.composition && quick.composition.moisture) {
      const moistureNorm = ((quick.composition.moisture - 70) / 25) * (yieldMax * 0.9) + yieldMax * 0.05;
      this.chartRenderer.drawPoint(
        state.gypsum, moistureNorm,
        gypsumMin, gypsumMax, 0, yieldMax,
        '#e74c3c', 5
      );
    }

    this.chartRenderer.drawLegend([
      { color: '#4a90d9', label: '得率(%)' },
      { color: '#5bb85b', label: '含水率(%)' },
      { color: '#e74c3c', label: '当前值' }
    ]);
  }

  async loadSnapshots() {
    try {
      const data = await api.getSnapshots({ limit: 10 });
      this.store.setState({ snapshots: data });
      this.renderSnapshots();
    } catch (err) {
      console.error('加载快照失败:', err);
    }
  }

  renderSnapshots() {
    const state = this.store.getState();
    const snapshots = state.snapshots;

    if (!snapshots || snapshots.length === 0) {
      this.snapshotList.innerHTML = '<div class="empty-state">暂无历史快照</div>';
      return;
    }

    this.snapshotList.innerHTML = snapshots.map(s => `
      <div class="snapshot-item" data-id="${s.id}">
        <div class="snapshot-header">
          <strong style="color:${this.getQualityColor(s.quality)}">${s.quality}</strong>
          <span style="font-size:11px;color:#7a6a5a;">${new Date(s.created_at).toLocaleDateString()}</span>
        </div>
        <div class="snapshot-params">
          石膏${s.gypsum_amount}% · ${s.temperature}°C · 压力${s.pressure}
        </div>
        <div class="snapshot-result">
          <span>得率 ${s.yield_percent.toFixed(1)}%</span>
          <span>嫩度 ${(s.tenderness * 100).toFixed(0)}%</span>
        </div>
      </div>
    `).join('');

    this.snapshotList.querySelectorAll('.snapshot-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = parseInt(item.dataset.id);
        const snapshot = snapshots.find(s => s.id === id);
        if (snapshot) {
          this.controlPanel.setParameters({
            gypsum: snapshot.gypsum_amount,
            temperature: snapshot.temperature,
            pressure: snapshot.pressure
          });
          this.store.setState({
            gypsum: snapshot.gypsum_amount,
            temperature: snapshot.temperature,
            pressure: snapshot.pressure
          });
        }
      });
    });
  }

  async saveSnapshot() {
    const state = this.store.getState();
    const result = state.result;
    if (!result) return;

    try {
      await api.saveSnapshot(result);
      this.showToast('快照保存成功', 'success');
      this.loadSnapshots();
    } catch (err) {
      console.error('保存快照失败:', err);
      this.showToast('保存失败: ' + err.message, 'error');
    }
  }

  async loadKnowledge() {
    try {
      const data = await api.getAncientKnowledge();
      this.store.setState({ knowledge: data });
      this.renderKnowledge();
    } catch (err) {
      console.error('加载古代工艺知识失败:', err);
    }
  }

  renderKnowledge() {
    const state = this.store.getState();
    const knowledge = state.knowledge;

    if (!knowledge || knowledge.length === 0) {
      this.knowledgeList.innerHTML = '<div class="empty-state">暂无工艺数据</div>';
      return;
    }

    this.knowledgeList.innerHTML = knowledge.slice(0, 3).map(k => `
      <div class="knowledge-card">
        <div class="knowledge-title">${k.dynasty} - ${k.method_name}</div>
        <div class="knowledge-meta">${k.region} · 石膏${k.gypsum_range} · ${k.temperature_range}</div>
        <div class="knowledge-content">${k.quality_characteristics}</div>
      </div>
    `).join('');
  }

  showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, 2000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.tofuApp = new TofuApp();
});
