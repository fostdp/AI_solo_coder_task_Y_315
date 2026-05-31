class CanvasRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.dpr = options.dpr || window.devicePixelRatio || 1;
    this.backgroundColor = options.backgroundColor || '#2d1810';

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const w = rect.width;
    const h = w * 0.7;
    this.width = w * this.dpr;
    this.height = h * this.dpr;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  clear() {
    this.ctx.clearRect(0, 0, this.width / this.dpr, this.height / this.dpr);
    this.ctx.fillStyle = this.backgroundColor;
    this.ctx.fillRect(0, 0, this.width / this.dpr, this.height / this.dpr);
  }

  drawBucket(left, right, top, bottom, options = {}) {
    const { ctx } = this;
    const w = right - left;
    const h = bottom - top;

    ctx.save();

    const bucketGradient = ctx.createLinearGradient(left, 0, right, 0);
    bucketGradient.addColorStop(0, '#4a3525');
    bucketGradient.addColorStop(0.3, '#6b4a2a');
    bucketGradient.addColorStop(0.5, '#7a5530');
    bucketGradient.addColorStop(0.7, '#6b4a2a');
    bucketGradient.addColorStop(1, '#4a3525');

    ctx.fillStyle = bucketGradient;
    ctx.fillRect(left, top, w, h);

    ctx.strokeStyle = '#3a2515';
    ctx.lineWidth = 3;
    ctx.strokeRect(left, top, w, h);

    for (let i = 1; i < 5; i++) {
      const y = top + (h / 5) * i;
      ctx.beginPath();
      ctx.moveTo(left + 5, y);
      ctx.lineTo(right - 5, y);
      ctx.strokeStyle = 'rgba(90, 58, 26, 0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(left - 8, top - 12, w + 16, 12);
    ctx.strokeStyle = '#3a2515';
    ctx.lineWidth = 2;
    ctx.strokeRect(left - 8, top - 12, w + 16, 12);

    ctx.fillStyle = '#4a3018';
    ctx.fillRect(left - 5, top + 10, 8, 30);
    ctx.fillRect(right - 3, top + 10, 8, 30);

    ctx.restore();
  }

  drawSoymilk(left, right, top, bottom, fillLevel = 0.9, temperature = 80) {
    const { ctx } = this;
    const w = right - left;
    const h = bottom - top;
    const milkTop = bottom - h * fillLevel;

    ctx.save();

    ctx.beginPath();
    ctx.moveTo(left + 5, bottom);
    ctx.lineTo(left + 5, milkTop);
    ctx.quadraticCurveTo(left + w * 0.25, milkTop - 3, left + w * 0.5, milkTop);
    ctx.quadraticCurveTo(left + w * 0.75, milkTop + 3, right - 5, milkTop);
    ctx.lineTo(right - 5, bottom);
    ctx.closePath();

    const milkGradient = ctx.createLinearGradient(0, milkTop, 0, bottom);
    const hue = temperature > 90 ? 45 : temperature > 70 ? 50 : 55;
    milkGradient.addColorStop(0, `hsl(${hue}, 30%, 92%)`);
    milkGradient.addColorStop(0.5, `hsl(${hue}, 25%, 85%)`);
    milkGradient.addColorStop(1, `hsl(${hue}, 20%, 78%)`);

    ctx.fillStyle = milkGradient;
    ctx.fill();

    const highlightGradient = ctx.createLinearGradient(left, milkTop, right, milkTop);
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
    highlightGradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.4)');
    highlightGradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.3)');
    highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = highlightGradient;
    ctx.fillRect(left + 5, milkTop, w - 10, 8);

    if (temperature > 60) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const y = milkTop + 15 + i * 20;
        ctx.beginPath();
        ctx.moveTo(left + 10, y);
        ctx.bezierCurveTo(
          left + w * 0.33, y - 5,
          left + w * 0.66, y + 5,
          right - 10, y
        );
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawPress(left, right, top, bottom, pressProgress = 0, hardness = 0.5) {
    const { ctx } = this;
    const w = right - left;
    const pressY = top + (bottom - top) * pressProgress * 0.8;
    const pressHeight = 30;

    ctx.save();

    const blockWidth = w - 20;
    const blockLeft = left + 10;

    const blockGradient = ctx.createLinearGradient(blockLeft, pressY, blockLeft, pressY + pressHeight);
    blockGradient.addColorStop(0, '#5a4020');
    blockGradient.addColorStop(0.5, '#6b4a2a');
    blockGradient.addColorStop(1, '#4a3520');

    ctx.fillStyle = blockGradient;
    ctx.fillRect(blockLeft, pressY, blockWidth, pressHeight);

    ctx.strokeStyle = '#3a2515';
    ctx.lineWidth = 2;
    ctx.strokeRect(blockLeft, pressY, blockWidth, pressHeight);

    ctx.fillStyle = '#5a3a1a';
    for (let i = 0; i < 4; i++) {
      const x = blockLeft + 15 + i * (blockWidth / 4);
      ctx.fillRect(x, pressY + 3, 8, pressHeight - 6);
    }

    if (pressProgress > 0.1) {
      const dripGap = Math.max(5, 40 - hardness * 30);
      for (let x = blockLeft + 20; x < blockLeft + blockWidth - 20; x += dripGap) {
        const dripLength = 5 + hardness * 15;
        ctx.beginPath();
        ctx.moveTo(x, pressY + pressHeight);
        ctx.lineTo(x + 3, pressY + pressHeight + dripLength);
        ctx.lineTo(x + 6, pressY + pressHeight);
        ctx.fillStyle = 'rgba(176, 212, 232, 0.6)';
        ctx.fill();
      }
    }

    ctx.restore();
  }

  drawTofuBlock(left, right, top, bottom, fillPercent = 0.5, quality = '中品豆腐') {
    const { ctx } = this;
    const w = right - left;
    const h = bottom - top;
    const tofuHeight = h * fillPercent * 0.85;
    const tofuTop = bottom - tofuHeight;
    const tofuWidth = w - 30;
    const tofuLeft = left + 15;

    ctx.save();

    let tofuColor;
    switch (quality) {
      case '极品豆腐':
        tofuColor = { top: '#ffffff', mid: '#f8f8f0', bottom: '#e8e5d8' };
        break;
      case '上品豆腐':
        tofuColor = { top: '#f8f8f0', mid: '#f0ede0', bottom: '#e0ddd0' };
        break;
      case '中品豆腐':
        tofuColor = { top: '#f0ede0', mid: '#e8e5d8', bottom: '#d8d5c8' };
        break;
      default:
        tofuColor = { top: '#e8e5d8', mid: '#e0ddd0', bottom: '#d0cdc0' };
    }

    const tofuGradient = ctx.createLinearGradient(0, tofuTop, 0, bottom);
    tofuGradient.addColorStop(0, tofuColor.top);
    tofuGradient.addColorStop(0.5, tofuColor.mid);
    tofuGradient.addColorStop(1, tofuColor.bottom);

    ctx.fillStyle = tofuGradient;
    ctx.beginPath();
    ctx.roundRect(tofuLeft, tofuTop, tofuWidth, tofuHeight, 4);
    ctx.fill();

    ctx.strokeStyle = quality === '极品豆腐' ? '#c8c4b8' : '#b8b4a8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const highlightGradient = ctx.createLinearGradient(tofuLeft, tofuTop, tofuLeft + tofuWidth, tofuTop);
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
    highlightGradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.5)');
    highlightGradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.3)');
    highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = highlightGradient;
    ctx.fillRect(tofuLeft + 2, tofuTop + 2, tofuWidth - 4, 6);

    if (quality === '极品豆腐') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✨', tofuLeft + tofuWidth / 2, tofuTop + tofuHeight / 2);
    }

    ctx.restore();
  }

  drawFire(left, bottom, temperature = 80) {
    const { ctx } = this;
    const fireCount = Math.floor(temperature / 20);
    const intensity = Math.min(1, (temperature - 40) / 60);

    ctx.save();

    for (let i = 0; i < fireCount; i++) {
      const x = left + 30 + i * 40;
      const time = Date.now() / 1000;
      const flicker = Math.sin(time * 5 + i) * 2;

      const flameHeight = 15 + intensity * 15 + flicker;
      const flameWidth = 8 + intensity * 6;

      ctx.beginPath();
      ctx.moveTo(x - flameWidth / 2, bottom + 10);
      ctx.quadraticCurveTo(x - flameWidth / 2, bottom - flameHeight / 2, x, bottom - flameHeight);
      ctx.quadraticCurveTo(x + flameWidth / 2, bottom - flameHeight / 2, x + flameWidth / 2, bottom + 10);
      ctx.closePath();

      const fireGradient = ctx.createLinearGradient(0, bottom - flameHeight, 0, bottom + 10);
      fireGradient.addColorStop(0, '#fff5a0');
      fireGradient.addColorStop(0.3, '#ffcc00');
      fireGradient.addColorStop(0.6, '#ff6600');
      fireGradient.addColorStop(1, '#cc3300');

      ctx.fillStyle = fireGradient;
      ctx.globalAlpha = 0.7 + intensity * 0.3;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x - flameWidth / 4, bottom + 8);
      ctx.quadraticCurveTo(x - flameWidth / 4, bottom - flameHeight / 3, x, bottom - flameHeight * 0.7);
      ctx.quadraticCurveTo(x + flameWidth / 4, bottom - flameHeight / 3, x + flameWidth / 4, bottom + 8);
      ctx.closePath();

      ctx.fillStyle = '#fff5a0';
      ctx.globalAlpha = 0.9;
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#3a2010';
    ctx.fillRect(left + 20, bottom + 10, fireCount * 40, 8);

    ctx.restore();
  }

  drawStirrer(x, y, angle = 0) {
    const { ctx } = this;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-3, -50, 6, 60);

    ctx.beginPath();
    ctx.arc(0, 10, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3a2515';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 10, 15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(15, 10);
    ctx.moveTo(0, 10);
    ctx.lineTo(-15, 10);
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -5);
    ctx.strokeStyle = '#4a3018';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  drawText(text, x, y, options = {}) {
    const { ctx } = this;
    ctx.save();
    ctx.font = options.font || '14px sans-serif';
    ctx.fillStyle = options.color || '#f0c75e';
    ctx.textAlign = options.align || 'left';
    ctx.textBaseline = options.baseline || 'top';
    if (options.shadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = 3;
    }
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  drawProgressBar(x, y, width, height, progress, color = '#f0c75e') {
    const { ctx } = this;
    ctx.save();

    ctx.fillStyle = '#3a2515';
    ctx.fillRect(x, y, width, height);

    const gradient = ctx.createLinearGradient(x, y, x, y + height);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, '#c9a540');

    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, width * progress, height);

    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);

    ctx.restore();
  }
}

if (typeof window !== 'undefined') {
  window.CanvasRenderer = CanvasRenderer;
}
