class ControlPanel {
  constructor(container, store) {
    this.container = container;
    this.store = store;
    this.elements = {};

    this.init();
    this.bindEvents();
    this.bindStore();
  }

  init() {
    const controlsHtml = `
      <div class="control-section">
        <label class="control-label">
          <span>石膏用量</span>
          <span class="value" id="gypsumValue">2.5%</span>
        </label>
        <input type="range" id="gypsumSlider" min="0.5" max="5.0" step="0.1" value="2.5">
        <div class="range-labels">
          <span>0.5%</span>
          <span>2.8% (最优)</span>
          <span>5.0%</span>
        </div>
      </div>

      <div class="control-section">
        <label class="control-label">
          <span>点浆温度</span>
          <span class="value" id="temperatureValue">80°C</span>
        </label>
        <input type="range" id="temperatureSlider" min="50" max="100" step="1" value="80">
        <div class="range-labels">
          <span>50°C</span>
          <span>80°C (最优)</span>
          <span>100°C</span>
        </div>
      </div>

      <div class="control-section">
        <label class="control-label">
          <span>压榨压力</span>
          <span class="value" id="pressureValue">5</span>
        </label>
        <input type="range" id="pressureSlider" min="1" max="10" step="1" value="5">
        <div class="range-labels">
          <span>轻</span>
          <span>适中</span>
          <span>重</span>
        </div>
      </div>

      <div class="button-group">
        <button class="btn btn-primary" id="startBtn">开始制作</button>
        <button class="btn" id="resetBtn" disabled>重置</button>
      </div>

      <div class="button-group">
        <button class="btn" id="saveBtn" disabled>保存快照</button>
        <button class="btn" id="optimalBtn">最优参数</button>
      </div>
    `;

    this.container.innerHTML = controlsHtml;

    this.elements = {
      gypsumSlider: document.getElementById('gypsumSlider'),
      gypsumValue: document.getElementById('gypsumValue'),
      temperatureSlider: document.getElementById('temperatureSlider'),
      temperatureValue: document.getElementById('temperatureValue'),
      pressureSlider: document.getElementById('pressureSlider'),
      pressureValue: document.getElementById('pressureValue'),
      startBtn: document.getElementById('startBtn'),
      resetBtn: document.getElementById('resetBtn'),
      saveBtn: document.getElementById('saveBtn'),
      optimalBtn: document.getElementById('optimalBtn')
    };
  }

  bindEvents() {
    this.elements.gypsumSlider.addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      this.elements.gypsumValue.textContent = value.toFixed(1) + '%';
      this.store.setState({ gypsum: value });
    });

    this.elements.temperatureSlider.addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      this.elements.temperatureValue.textContent = value + '°C';
      this.store.setState({ temperature: value });
    });

    this.elements.pressureSlider.addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      this.elements.pressureValue.textContent = value;
      this.store.setState({ pressure: value });
    });

    this.elements.startBtn.addEventListener('click', () => {
      this.store.setState({ isRunning: true });
      this.elements.startBtn.disabled = true;
      this.elements.resetBtn.disabled = true;
    });

    this.elements.resetBtn.addEventListener('click', () => {
      this.store.setState({ isRunning: false, isComplete: false, result: null });
      this.elements.startBtn.disabled = false;
      this.elements.resetBtn.disabled = true;
      this.elements.saveBtn.disabled = true;
    });

    this.elements.saveBtn.addEventListener('click', () => {
      const state = this.store.getState();
      if (state.result) {
        this.store.setState({ shouldSave: true });
      }
    });

    this.elements.optimalBtn.addEventListener('click', async () => {
      try {
        const optimal = await api.getOptimalParameters();
        if (optimal) {
          this.elements.gypsumSlider.value = optimal.gypsum;
          this.elements.gypsumValue.textContent = optimal.gypsum.toFixed(1) + '%';
          this.elements.temperatureSlider.value = optimal.temperature;
          this.elements.temperatureValue.textContent = optimal.temperature + '°C';
          this.elements.pressureSlider.value = optimal.pressure;
          this.elements.pressureValue.textContent = optimal.pressure;
          this.store.setState({
            gypsum: optimal.gypsum,
            temperature: optimal.temperature,
            pressure: optimal.pressure
          });
        }
      } catch (err) {
        console.error('获取最优参数失败:', err);
      }
    });
  }

  bindStore() {
    this.store.subscribe('isRunning', (value) => {
      if (value) {
        this.disableSliders(true);
      }
    });

    this.store.subscribe('isComplete', (value) => {
      if (value) {
        this.elements.saveBtn.disabled = false;
        this.elements.resetBtn.disabled = false;
        this.elements.startBtn.disabled = false;
      }
    });

    this.store.subscribe('shouldSave', (value) => {
      if (value) {
        setTimeout(() => {
          this.store.setState({ shouldSave: false });
        }, 100);
      }
    });
  }

  disableSliders(disabled) {
    this.elements.gypsumSlider.disabled = disabled;
    this.elements.temperatureSlider.disabled = disabled;
    this.elements.pressureSlider.disabled = disabled;
  }

  setParameters(params) {
    if (params.gypsum !== undefined) {
      this.elements.gypsumSlider.value = params.gypsum;
      this.elements.gypsumValue.textContent = params.gypsum.toFixed(1) + '%';
    }
    if (params.temperature !== undefined) {
      this.elements.temperatureSlider.value = params.temperature;
      this.elements.temperatureValue.textContent = params.temperature + '°C';
    }
    if (params.pressure !== undefined) {
      this.elements.pressureSlider.value = params.pressure;
      this.elements.pressureValue.textContent = params.pressure;
    }
  }

  getParameters() {
    return {
      gypsum: parseFloat(this.elements.gypsumSlider.value),
      temperature: parseInt(this.elements.temperatureSlider.value),
      pressure: parseInt(this.elements.pressureSlider.value)
    };
  }
}

if (typeof window !== 'undefined') {
  window.ControlPanel = ControlPanel;
}
