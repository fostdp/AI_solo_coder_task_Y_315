class ChartRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.options = {
      padding: { top: 30, right: 30, bottom: 40, left: 50 },
      gridColor: 'rgba(150, 120, 80, 0.3)',
      axisColor: '#c9a540',
      backgroundColor: '#2d1810',
      ...options
    };

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    if (!rect) return;

    const dpr = window.devicePixelRatio || 1;
    const w = rect.width;
    const h = rect.height || 220;

    this.width = w * dpr;
    this.height = h * dpr;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.cssWidth = w;
    this.cssHeight = h;
  }

  clear() {
    const { ctx, cssWidth, cssHeight } = this;
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    ctx.fillStyle = this.options.backgroundColor;
    ctx.fillRect(0, 0, cssWidth, cssHeight);
  }

  getPlotArea() {
    const { padding } = this.options;
    return {
      left: padding.left,
      right: this.cssWidth - padding.right,
      top: padding.top,
      bottom: this.cssHeight - padding.bottom,
      width: this.cssWidth - padding.left - padding.right,
      height: this.cssHeight - padding.top - padding.bottom
    };
  }

  drawGrid(xMin, xMax, yMin, yMax, yTicks = 5) {
    const { ctx } = this;
    const plot = this.getPlotArea();

    ctx.strokeStyle = this.options.gridColor;
    ctx.lineWidth = 0.5;

    for (let i = 0; i <= yTicks; i++) {
      const y = plot.top + (plot.height / yTicks) * i;
      ctx.beginPath();
      ctx.moveTo(plot.left, y);
      ctx.lineTo(plot.right, y);
      ctx.stroke();

      const value = yMax - (yMax - yMin) * (i / yTicks);
      ctx.fillStyle = '#c9a540';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(value.toFixed(0), plot.left - 5, y);
    }

    const xTicks = 5;
    for (let i = 0; i <= xTicks; i++) {
      const x = plot.left + (plot.width / xTicks) * i;
      const value = xMin + (xMax - xMin) * (i / xTicks);
      ctx.fillStyle = '#c9a540';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(value.toFixed(1), x, plot.bottom + 5);
    }

    ctx.strokeStyle = this.options.axisColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
  }

  drawYAxisRight(yMin, yMax, color = '#5bb85b', label = '') {
    const { ctx } = this;
    const plot = this.getPlotArea();
    const yTicks = 5;

    ctx.strokeStyle = color;
    ctx.lineWidth = 0.5;

    for (let i = 0; i <= yTicks; i++) {
      const y = plot.top + (plot.height / yTicks) * i;
      const value = yMax - (yMax - yMin) * (i / yTicks);

      ctx.fillStyle = color;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(value.toFixed(0), plot.right + 5, y);
    }

    if (label) {
      ctx.save();
      ctx.translate(plot.right + 20, plot.top + plot.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = color;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
  }

  drawLine(data, xField, yField, color = '#4a90d9', lineWidth = 2) {
    const { ctx } = this;
    const plot = this.getPlotArea();

    const xValues = data.map(d => d[xField]);
    const yValues = data.map(d => d[yField]);
    const xMin = Math.min(...xValues);
    const xMax = Math.max(...xValues);
    const yMin = Math.min(...yValues) * 0.9;
    const yMax = Math.max(...yValues) * 1.1;

    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();

    data.forEach((d, i) => {
      const x = plot.left + ((d[xField] - xMin) / (xMax - xMin)) * plot.width;
      const y = plot.top + (1 - (d[yField] - yMin) / (yMax - yMin)) * plot.height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.stroke();

    return { xMin, xMax, yMin, yMax };
  }

  drawSmoothLine(data, xField, yField, color = '#4a90d9', lineWidth = 2) {
    const { ctx } = this;
    const plot = this.getPlotArea();

    const xValues = data.map(d => d[xField]);
    const yValues = data.map(d => d[yField]);
    const xMin = Math.min(...xValues);
    const xMax = Math.max(...xValues);
    const yMin = Math.min(...yValues) * 0.9;
    const yMax = Math.max(...yValues) * 1.1;

    const points = data.map(d => ({
      x: plot.left + ((d[xField] - xMin) / (xMax - xMin)) * plot.width,
      y: plot.top + (1 - (d[yField] - yMin) / (yMax - yMin)) * plot.height
    }));

    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();

    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const xc = (points[i].x + points[i + 1].x) / 2;
      const yc = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);

    ctx.stroke();

    return { xMin, xMax, yMin, yMax };
  }

  drawPoints(data, xField, yField, xMin, xMax, yMin, yMax, color = '#e74c3c', size = 4) {
    const { ctx } = this;
    const plot = this.getPlotArea();

    data.forEach(d => {
      const x = plot.left + ((d[xField] - xMin) / (xMax - xMin)) * plot.width;
      const y = plot.top + (1 - (d[yField] - yMin) / (yMax - yMin)) * plot.height;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }

  drawPoint(xValue, yValue, xMin, xMax, yMin, yMax, color = '#e74c3c', size = 5) {
    const { ctx } = this;
    const plot = this.getPlotArea();

    const x = plot.left + ((xValue - xMin) / (xMax - xMin)) * plot.width;
    const y = plot.top + (1 - (yValue - yMin) / (yMax - yMin)) * plot.height;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  drawLegend(legends) {
    const { ctx } = this;
    const plot = this.getPlotArea();

    let x = plot.left;
    const y = 8;

    legends.forEach((legend, i) => {
      ctx.fillStyle = legend.color;
      ctx.fillRect(x, y, 12, 12);
      ctx.strokeStyle = '#3a2515';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x, y, 12, 12);

      ctx.fillStyle = '#c9a540';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(legend.label, x + 18, y + 6);

      x += ctx.measureText(legend.label).width + 40;
    });
  }

  drawTitle(title) {
    const { ctx } = this;
    ctx.fillStyle = '#f0c75e';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(title, this.cssWidth / 2, 5);
  }

  drawBars(data, xField, yField, color = '#4a90d9') {
    const { ctx } = this;
    const plot = this.getPlotArea();

    const xValues = data.map(d => d[xField]);
    const yValues = data.map(d => d[yField]);
    const xMin = Math.min(...xValues);
    const xMax = Math.max(...xValues);
    const yMin = 0;
    const yMax = Math.max(...yValues) * 1.1;

    const barWidth = Math.max(4, plot.width / data.length * 0.6);

    data.forEach((d, i) => {
      const x = plot.left + ((d[xField] - xMin) / (xMax - xMin)) * plot.width - barWidth / 2;
      const barHeight = ((d[yField] - yMin) / (yMax - yMin)) * plot.height;
      const y = plot.top + plot.height - barHeight;

      const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, this.darkenColor(color, 30));

      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, barWidth, barHeight);

      ctx.strokeStyle = this.darkenColor(color, 50);
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x, y, barWidth, barHeight);
    });

    return { xMin, xMax, yMin, yMax };
  }

  darkenColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max(0, (num >> 16) - amt);
    const G = Math.max(0, ((num >> 8) & 0x00FF) - amt);
    const B = Math.max(0, (num & 0x0000FF) - amt);
    return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
  }
}

if (typeof window !== 'undefined') {
  window.ChartRenderer = ChartRenderer;
}
