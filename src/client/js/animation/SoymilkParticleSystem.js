class ParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
  }

  spawnParticle(config = {}) {
    const particle = {
      x: config.x || 0,
      y: config.y || 0,
      vx: config.vx || 0,
      vy: config.vy || 0,
      life: config.life || 1,
      maxLife: config.life || 1,
      size: config.size || 3,
      color: config.color || '#ffffff',
      opacity: config.opacity !== undefined ? config.opacity : 1,
      type: config.type || 'default',
      ...config
    };
    this.particles.push(particle);
    return particle;
  }

  update(dt, updateFn) {
    this.particles.forEach(p => {
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      if (updateFn) {
        updateFn(p, dt);
      }
    });
    this.particles = this.particles.filter(p => p.life > 0);
  }

  draw(drawFn) {
    this.particles.forEach(p => {
      if (drawFn) {
        drawFn(this.ctx, p);
      } else {
        this.ctx.globalAlpha = p.opacity * (p.life / p.maxLife);
        this.ctx.fillStyle = p.color;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }
    });
    this.ctx.globalAlpha = 1;
  }

  clear() {
    this.particles = [];
  }

  get count() {
    return this.particles.length;
  }
}

class SoymilkParticleSystem extends ParticleSystem {
  constructor(canvas) {
    super(canvas);
    this.bucketBounds = { left: 0, right: 0, top: 0, bottom: 0 };
  }

  setBucketBounds(left, right, top, bottom) {
    this.bucketBounds = { left, right, top, bottom };
  }

  spawnSoymilkParticle(x, y) {
    const cx = (this.bucketBounds.left + this.bucketBounds.right) / 2;
    const cy = (this.bucketBounds.top + this.bucketBounds.bottom) / 2;
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);

    return this.spawnParticle({
      x,
      y,
      vx: (Math.random() - 0.5) * 1,
      vy: (Math.random() - 0.5) * 0.5 + 0.2,
      life: 3 + Math.random() * 2,
      maxLife: 5,
      size: 2 + Math.random() * 2,
      color: '#f5f5dc',
      opacity: 0.7,
      type: 'soymilk',
      distFromCenter: dist,
      initialDist: dist
    });
  }

  spawnGypsumParticle(x, y) {
    return this.spawnParticle({
      x,
      y,
      vx: (Math.random() - 0.5) * 0.3,
      vy: 1 + Math.random() * 2,
      life: 1.5,
      maxLife: 1.5,
      size: 2 + Math.random() * 3,
      color: '#e8e4d4',
      opacity: 0.9,
      type: 'gypsum'
    });
  }

  spawnCurdParticle(x, y, targetR) {
    return this.spawnParticle({
      x,
      y,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      life: 10,
      maxLife: 10,
      r: 0,
      targetR: targetR || (3 + Math.random() * 5),
      opacity: 0,
      color: '#faf8f0',
      type: 'curd'
    });
  }

  spawnWaterDrip(x, y, speed = 1) {
    return this.spawnParticle({
      x,
      y,
      vx: 0,
      vy: speed + Math.random() * 2,
      life: 1.5,
      maxLife: 1.5,
      size: 2 + Math.random() * 2,
      color: '#b0d4e8',
      opacity: 0.8,
      type: 'water'
    });
  }

  spawnSmokeParticle(x, y) {
    return this.spawnParticle({
      x,
      y,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.3 - Math.random() * 0.3,
      life: 2 + Math.random() * 2,
      maxLife: 4,
      size: 4 + Math.random() * 8,
      color: '#e0e0e0',
      opacity: 0.3,
      type: 'smoke'
    });
  }

  drawSoymilk(ctx, p) {
    ctx.globalAlpha = p.opacity * (p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGypsum(ctx, p) {
    ctx.globalAlpha = p.opacity * (p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#c0b8a0';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  drawCurd(ctx, p) {
    ctx.globalAlpha = p.opacity;
    const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.7, p.color);
    gradient.addColorStop(1, 'rgba(250, 248, 240, 0.3)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawWaterDrip(ctx, p) {
    ctx.globalAlpha = p.opacity * (p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSmoke(ctx, p) {
    const lifeRatio = p.life / p.maxLife;
    ctx.globalAlpha = p.opacity * lifeRatio * 0.5;
    const size = p.size * (1 + (1 - lifeRatio) * 0.5);
    const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
    gradient.addColorStop(0, p.color);
    gradient.addColorStop(1, 'rgba(224, 224, 224, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
    ctx.fill();
  }

  drawAll() {
    const { ctx } = this;
    this.particles.forEach(p => {
      switch (p.type) {
        case 'soymilk':
          this.drawSoymilk(ctx, p);
          break;
        case 'gypsum':
          this.drawGypsum(ctx, p);
          break;
        case 'curd':
          this.drawCurd(ctx, p);
          break;
        case 'water':
          this.drawWaterDrip(ctx, p);
          break;
        case 'smoke':
          this.drawSmoke(ctx, p);
          break;
        default:
          this.drawSoymilk(ctx, p);
      }
    });
    ctx.globalAlpha = 1;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ParticleSystem, SoymilkParticleSystem };
} else if (typeof window !== 'undefined') {
  window.ParticleSystem = ParticleSystem;
  window.SoymilkParticleSystem = SoymilkParticleSystem;
}
