/**
 * Renderer Canvas 2D.
 * Dibuja el mundo, los sprites pixel-art, los efectos, el joystick y el
 * fondo animado del menú. Toda la UI textual vive en el DOM.
 */
export class Renderer {
  constructor(canvas, assets, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.assets = assets;
    this.input = input;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const cores = navigator.hardwareConcurrency || 8;
    const memory = navigator.deviceMemory || 8;
    this.isMobile = coarsePointer;
    this.lowQuality = coarsePointer || cores <= 4 || memory <= 4;
    this.maxDpr = this.lowQuality ? 1.25 : (coarsePointer ? 1.5 : 2);
    this.maxPixels = this.lowQuality ? 900000 : 4200000;
    this.dpr = 1;
    this.vignette = null;
    this.menuFog = [];
    this.menuEmbers = [];
    this.menuBats = [];
    this.shadow = this.createShadow();
    this.resize();
    this.buildMenuParticles();
  }

  createShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 24;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(32, 12, 2, 32, 12, 31);
    gradient.addColorStop(0, 'rgba(0,0,0,0.55)');
    gradient.addColorStop(0.55, 'rgba(0,0,0,0.25)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 24);
    return canvas;
  }

  resize() {
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(240, window.innerHeight);
    const rawDpr = window.devicePixelRatio || 1;
    const areaDpr = Math.sqrt(this.maxPixels / Math.max(1, this.width * this.height));
    this.dpr = Math.max(1, Math.min(rawDpr, this.maxDpr, areaDpr));
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.buildVignette();
    this.buildMenuGradient();
    this.buildEndgameOverlay();
  }

  buildEndgameOverlay() {
    const { canvas, ctx } = this.createCanvas(this.width, this.height);
    const gradient = ctx.createRadialGradient(
      this.width * 0.5, this.height * 0.5, Math.min(this.width, this.height) * 0.24,
      this.width * 0.5, this.height * 0.5, Math.max(this.width, this.height) * 0.7,
    );
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(0.7, 'rgba(105,7,24,0)');
    gradient.addColorStop(1, 'rgba(115, 7, 26, 0.34)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
    this.endgameOverlay = canvas;
  }

  buildVignette() {
    const { canvas, ctx } = this.createCanvas(this.width, this.height);
    const gradient = ctx.createRadialGradient(
      this.width * 0.5, this.height * 0.48, Math.min(this.width, this.height) * 0.24,
      this.width * 0.5, this.height * 0.48, Math.max(this.width, this.height) * 0.72,
    );
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(0.68, 'rgba(3,2,7,0.12)');
    gradient.addColorStop(0.88, 'rgba(3,2,7,0.52)');
    gradient.addColorStop(1, 'rgba(1,1,4,0.84)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
    this.vignette = canvas;
  }

  buildMenuGradient() {
    const { canvas, ctx } = this.createCanvas(this.width, this.height);
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, '#100c1c');
    gradient.addColorStop(0.4, '#0b0813');
    gradient.addColorStop(0.72, '#08060e');
    gradient.addColorStop(1, '#05040a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    const moonX = this.width * 0.5;
    const moonY = this.height * 0.21;
    const moonRadius = Math.min(this.width, this.height) * 0.095;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, moonRadius * 0.4, moonX, moonY, moonRadius * 2.4);
    moonGlow.addColorStop(0, 'rgba(231,211,160,0.16)');
    moonGlow.addColorStop(0.5, 'rgba(200,166,90,0.05)');
    moonGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(moonX - moonRadius * 2.5, moonY - moonRadius * 2.5, moonRadius * 5, moonRadius * 5);

    this.menuBackground = canvas;
  }

  createCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(width));
    canvas.height = Math.max(1, Math.floor(height));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas, ctx };
  }

  buildMenuParticles() {
    const fogCount = this.lowQuality ? 10 : 18;
    const emberCount = this.lowQuality ? 18 : 34;
    const batCount = this.lowQuality ? 4 : 7;
    this.menuFog.length = 0;
    for (let i = 0; i < fogCount; i += 1) {
      this.menuFog.push({
        x: Math.random(),
        y: Math.random(),
        w: 180 + Math.random() * 380,
        h: 30 + Math.random() * 70,
        speed: 0.006 + Math.random() * 0.012,
        alpha: 0.015 + Math.random() * 0.035,
      });
    }
    this.menuEmbers.length = 0;
    for (let i = 0; i < emberCount; i += 1) {
      this.menuEmbers.push({
        x: Math.random(),
        y: Math.random(),
        size: 1 + Math.random() * 2,
        speed: 0.008 + Math.random() * 0.02,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.15 + Math.random() * 0.35,
      });
    }
    this.menuBats.length = 0;
    for (let i = 0; i < batCount; i += 1) {
      this.menuBats.push({
        x: Math.random(),
        y: 0.08 + Math.random() * 0.32,
        speed: 0.012 + Math.random() * 0.022,
        phase: Math.random() * Math.PI * 2,
        scale: 0.5 + Math.random() * 0.65,
      });
    }
  }

  // ======================================================================
  // Fondo del menú
  // ======================================================================

  renderMenu(time) {
    const ctx = this.ctx;
    const width = this.width;
    const height = this.height;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    if (this.menuBackground) ctx.drawImage(this.menuBackground, 0, 0, width, height);
    else {
      ctx.fillStyle = '#08060f';
      ctx.fillRect(0, 0, width, height);
    }

    // Luna con cráteres
    const moonX = width * 0.5;
    const moonY = height * 0.2;
    const moonRadius = Math.min(width, height) * 0.085;
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#d8c99e';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = '#5f513c';
    ctx.beginPath();
    ctx.arc(moonX - moonRadius * 0.28, moonY - moonRadius * 0.2, moonRadius * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(moonX + moonRadius * 0.25, moonY + moonRadius * 0.26, moonRadius * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(moonX + moonRadius * 0.32, moonY - moonRadius * 0.34, moonRadius * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Nubes largas
    ctx.save();
    ctx.fillStyle = 'rgba(44,34,59,0.2)';
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 0.27 + time * 0.002) % 1.3) * width - width * 0.15;
      const y = height * (0.08 + i * 0.035);
      ctx.beginPath();
      ctx.ellipse(x, y, width * 0.18, 12 + i * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Silueta de la catedral
    const groundY = height * 0.74;
    ctx.save();
    ctx.fillStyle = '#09070e';
    ctx.fillRect(0, groundY, width, height - groundY);

    const centerX = width * 0.5;
    const scale = Math.min(width, height) / 720;
    // Nave central
    ctx.fillRect(centerX - 120 * scale, groundY - 150 * scale, 240 * scale, 150 * scale);
    ctx.beginPath();
    ctx.moveTo(centerX - 120 * scale, groundY - 150 * scale);
    ctx.lineTo(centerX, groundY - 290 * scale);
    ctx.lineTo(centerX + 120 * scale, groundY - 150 * scale);
    ctx.closePath();
    ctx.fill();

    // Torres
    for (const side of [-1, 1]) {
      const x = centerX + side * 185 * scale;
      ctx.fillRect(x - 34 * scale, groundY - 205 * scale, 68 * scale, 205 * scale);
      ctx.beginPath();
      ctx.moveTo(x - 45 * scale, groundY - 205 * scale);
      ctx.lineTo(x, groundY - 295 * scale);
      ctx.lineTo(x + 45 * scale, groundY - 205 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x - 24 * scale, groundY - 310 * scale, 8 * scale, 38 * scale);
    }

    // Ventanas iluminadas
    ctx.fillStyle = 'rgba(200,166,90,0.16)';
    for (const side of [-1, 1]) {
      ctx.fillRect(centerX + side * 62 * scale - 4 * scale, groundY - 96 * scale, 8 * scale, 22 * scale);
      ctx.fillRect(centerX + side * 185 * scale - 3 * scale, groundY - 142 * scale, 6 * scale, 17 * scale);
    }
    ctx.restore();

    // Niebla
    ctx.save();
    for (let i = 0; i < this.menuFog.length; i += 1) {
      const fog = this.menuFog[i];
      const x = ((fog.x + time * fog.speed) % 1.25) * width - width * 0.1;
      const y = fog.y * height;
      ctx.fillStyle = `rgba(115, 105, 135, ${fog.alpha})`;
      ctx.beginPath();
      ctx.ellipse(x, y, fog.w, fog.h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Brasas
    ctx.save();
    for (let i = 0; i < this.menuEmbers.length; i += 1) {
      const ember = this.menuEmbers[i];
      const y = (1 - ((ember.y + time * ember.speed) % 1)) * height;
      const x = ember.x * width + Math.sin(time * 0.8 + ember.phase) * 18;
      ctx.globalAlpha = ember.alpha * (0.5 + 0.5 * Math.sin(time * 2 + ember.phase));
      ctx.fillStyle = i % 3 === 0 ? '#d8ad55' : '#9b6f39';
      ctx.fillRect(x, y, ember.size, ember.size);
    }
    ctx.restore();

    // Murciélagos
    ctx.save();
    ctx.fillStyle = 'rgba(4,3,7,0.9)';
    for (let i = 0; i < this.menuBats.length; i += 1) {
      const bat = this.menuBats[i];
      const x = ((bat.x + time * bat.speed) % 1.2) * width - width * 0.1;
      const y = bat.y * height + Math.sin(time * 1.7 + bat.phase) * 22;
      const flap = Math.sin(time * 10 + bat.phase);
      const s = bat.scale * 9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - s, y + flap * s * 0.35);
      ctx.lineTo(x - s * 0.6, y + s * 0.45);
      ctx.lineTo(x, y + s * 0.18);
      ctx.lineTo(x + s * 0.6, y + s * 0.45);
      ctx.lineTo(x + s, y + flap * s * 0.35);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    if (this.vignette) ctx.drawImage(this.vignette, 0, 0, width, height);
  }

  // ======================================================================
  // Partida
  // ======================================================================

  renderGame(game) {
    const ctx = this.ctx;
    const width = this.width;
    const height = this.height;
    const camera = game.camera;
    this.setCameraBounds(camera.x, camera.y);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#07060c';
    ctx.fillRect(0, 0, width, height);

    const offsetX = Math.round(width * 0.5 - camera.x);
    const offsetY = Math.round(height * 0.5 - camera.y);

    ctx.save();
    ctx.translate(offsetX, offsetY);

    this.drawFloor(ctx, camera.x, camera.y);
    this.drawLightingGlow(ctx, game);
    this.drawDestructibles(ctx, game);
    this.drawPickups(ctx, game);
    this.drawGarlicAura(ctx, game);
    this.drawEnemies(ctx, game);
    this.drawPlayer(ctx, game);
    this.drawProjectiles(ctx, game);
    this.drawEffects(ctx, game);
    this.drawDamageNumbers(ctx, game);

    ctx.restore();

    // Vignette y avisos de estado
    if (this.vignette) ctx.drawImage(this.vignette, 0, 0, width, height);

    if (game.freezeTimer > 0) {
      ctx.fillStyle = 'rgba(94, 174, 222, 0.055)';
      ctx.fillRect(0, 0, width, height);
    }

    if (game.player.hitFlash > 0) {
      ctx.fillStyle = `rgba(151, 19, 40, ${game.player.hitFlash * 0.24})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (game.endgame) {
      const pulse = 0.82 + Math.sin(game.time * 5) * 0.18;
      ctx.globalAlpha = pulse;
      if (this.endgameOverlay) ctx.drawImage(this.endgameOverlay, 0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    this.drawOffscreenIndicators(ctx, game);
    this.drawTouchZones(ctx);
    this.drawJoystick(ctx);
  }

  drawOffscreenIndicators(ctx, game) {
    const boss = game.getActiveBoss();
    if (boss) {
      this.drawEdgeIndicator(
        ctx, game, boss.x, boss.y,
        boss.reaper ? '#d62f4b' : '#c59b49',
        boss.reaper ? 'MUERTE' : 'JEFE',
        0.72 + Math.sin(game.time * 5) * 0.22,
      );
    }

    const pickups = game.pools.pickups;
    for (let i = 0; i < pickups.size; i += 1) {
      const pickup = pickups.items[i];
      if (!pickup.active) continue;
      if (pickup.type === 'chest') {
        this.drawEdgeIndicator(
          ctx, game, pickup.x, pickup.y, '#f2ce69', 'COFRE',
          0.65 + Math.sin(game.time * 4) * 0.2,
        );
      } else if (pickup.type === 'weapon') {
        this.drawEdgeIndicator(
          ctx, game, pickup.x, pickup.y, '#79d6ff', 'ARMA',
          0.6 + Math.sin(game.time * 4.5) * 0.18,
        );
      }
    }
  }

  drawEdgeIndicator(ctx, game, worldX, worldY, color, label, pulse) {
    const camera = game.camera;
    const centerX = this.width * 0.5;
    const centerY = this.height * 0.5;
    const margin = 42;
    const screenX = centerX + (worldX - camera.x);
    const screenY = centerY + (worldY - camera.y);

    if (
      screenX > margin && screenX < this.width - margin &&
      screenY > margin && screenY < this.height - margin
    ) {
      return;
    }

    const angle = Math.atan2(screenY - centerY, screenX - centerX);
    const radiusX = centerX - margin;
    const radiusY = centerY - margin;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const scale = Math.min(
      Math.abs(cos) > 0.001 ? radiusX / Math.abs(cos) : Infinity,
      Math.abs(sin) > 0.001 ? radiusY / Math.abs(sin) : Infinity,
    );
    const x = centerX + cos * scale;
    const y = centerY + sin * scale;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = pulse * 0.85;
    ctx.font = 'bold 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f7e4b0';
    if (label) {
      ctx.rotate(-angle);
      ctx.fillText(label, 0, 19);
    }
    ctx.restore();
  }

  drawFloor(ctx, cameraX, cameraY) {
    const tileSize = 128;
    const startX = Math.floor((cameraX - this.width * 0.5) / tileSize) - 1;
    const endX = Math.ceil((cameraX + this.width * 0.5) / tileSize) + 1;
    const startY = Math.floor((cameraY - this.height * 0.5) / tileSize) - 1;
    const endY = Math.ceil((cameraY + this.height * 0.5) / tileSize) + 1;

    for (let tileY = startY; tileY <= endY; tileY += 1) {
      for (let tileX = startX; tileX <= endX; tileX += 1) {
        const variant = Math.abs((tileX * 928371 + tileY * 364479) % 4);
        const sprite = this.assets.get(`floor_${variant}`);
        ctx.drawImage(sprite.canvas, tileX * tileSize, tileY * tileSize, tileSize, tileSize);
      }
    }
  }

  drawLightingGlow(ctx, game) {
    const props = game.pools.destructibles;
    const glow = this.assets.get('glow_amber');
    const rhythmGlow = game.rhythmMode ? game.rhythmPulse * 0.08 : 0;
    for (let i = 0; i < props.size; i += 1) {
      const prop = props.items[i];
      if (!prop.active) continue;
      if (this.lowQuality && (i & 1) === 1) continue;
      if (!this.isVisible(prop.x, prop.y, 220)) continue;
      const flicker = 0.72 + Math.sin(game.time * 11 + prop.bob) * 0.12;
      ctx.globalAlpha = 0.34 * flicker + rhythmGlow;
      ctx.drawImage(glow.canvas, prop.x - 95, prop.y - 135, 190, 190);
      ctx.globalAlpha = 1;
    }
  }

  drawGarlicAura(ctx, game) {
    const weapons = game.player.weapons;
    const rhythmPulse = game.rhythmMode ? game.rhythmPulse : 0;
    for (let i = 0; i < weapons.length; i += 1) {
      if (weapons[i].id !== 'garlic' || !weapons[i].stats) continue;
      const stats = weapons[i].stats;
      const radius = stats.radius * stats.area;
      const player = game.player;
      const pulse = game.rhythmMode
        ? 0.84 + rhythmPulse * 0.16
        : 0.82 + Math.sin(game.time * 7.5) * 0.08;
      ctx.save();
      ctx.globalAlpha = 0.1 + (game.rhythmMode ? rhythmPulse * 0.045 : 0);
      ctx.fillStyle = weapons[i].evolved ? '#7fc366' : '#b6ad70';
      ctx.beginPath();
      ctx.arc(player.x, player.y - 9, radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.24 + (game.rhythmMode ? rhythmPulse * 0.12 : 0);
      ctx.strokeStyle = weapons[i].evolved ? '#86d36d' : '#c6bc7a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y - 9, radius * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawDestructibles(ctx, game) {
    const props = game.pools.destructibles;
    for (let i = 0; i < props.size; i += 1) {
      const prop = props.items[i];
      if (!prop.active) continue;
      if (!this.isVisible(prop.x, prop.y, 120)) continue;
      const key = prop.type === 'torch' ? 'prop_torch' : 'prop_candelabra';
      const sprite = this.assets.get(key);
      const bob = Math.sin(prop.bob) * 1.1;
      this.drawWorldSprite(ctx, key, prop.x, prop.y + bob, sprite.worldHeight, false, false, 1, 0);
      if (prop.flash > 0) {
        ctx.globalAlpha = prop.flash * 7;
        this.drawWorldSprite(ctx, key, prop.x, prop.y + bob, sprite.worldHeight, false, true, 1, 0);
        ctx.globalAlpha = 1;
      }
      if (prop.hp < prop.maxHp) {
        const width = 26;
        const ratio = clamp(prop.hp / prop.maxHp, 0, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(prop.x - width / 2, prop.y + 7, width, 4);
        ctx.fillStyle = '#b7894a';
        ctx.fillRect(prop.x - width / 2 + 1, prop.y + 8, (width - 2) * ratio, 2);
      }
    }
  }

  drawPickups(ctx, game) {
    const pickups = game.pools.pickups;
    const gems = game.pools.gems;

    // Gemas
    for (let i = 0; i < gems.size; i += 1) {
      const gem = gems.items[i];
      if (!gem.active || !this.isVisible(gem.x, gem.y, 60)) continue;
      const key = gem.kind === 'red' ? 'gem_red' : gem.kind === 'green' ? 'gem_green' : 'gem_blue';
      const sprite = this.assets.get(key);
      const bob = Math.sin(gem.bob) * 2.2;
      this.drawWorldSprite(ctx, key, gem.x, gem.y + bob, sprite.worldHeight, false, false, 1, 0);
    }

    // Objetos
    for (let i = 0; i < pickups.size; i += 1) {
      const pickup = pickups.items[i];
      if (!pickup.active || !this.isVisible(pickup.x, pickup.y, 90)) continue;
      const bob = Math.sin(pickup.bob) * 2.4;
      let key = 'coin';
      let glow = 'glow_amber';
      if (pickup.type === 'chicken') key = 'chicken';
      else if (pickup.type === 'magnet') { key = 'magnet'; glow = 'glow_blue'; }
      else if (pickup.type === 'rosary') key = 'rosary';
      else if (pickup.type === 'clock') { key = 'clock'; glow = 'glow_blue'; }
      else if (pickup.type === 'chest') { key = 'chest'; glow = 'glow_amber'; }
      else if (pickup.type === 'weapon') { key = pickup.icon || 'icon_whip'; glow = 'glow_blue'; }

      if (pickup.type === 'chest') {
        const glowSprite = this.assets.get('glow_amber');
        ctx.globalAlpha = 0.4 + Math.sin(game.time * 5) * 0.13;
        ctx.drawImage(glowSprite.canvas, pickup.x - 80, pickup.y - 95, 160, 160);
        ctx.globalAlpha = 1;
      } else if (pickup.type === 'magnet' || pickup.type === 'clock' || pickup.type === 'weapon') {
        const glowSprite = this.assets.get(glow);
        ctx.globalAlpha = pickup.type === 'weapon' ? 0.34 : 0.24;
        const glowSize = pickup.type === 'weapon' ? 120 : 90;
        ctx.drawImage(glowSprite.canvas, pickup.x - glowSize / 2, pickup.y - glowSize * 0.64, glowSize, glowSize);
        ctx.globalAlpha = 1;
      }

      if (pickup.type === 'weapon') {
        const pulse = game.rhythmMode ? game.rhythmPulse : 0.35 + Math.sin(game.time * 4) * 0.15;
        ctx.save();
        ctx.globalAlpha = 0.55 + pulse * 0.3;
        ctx.strokeStyle = '#9bdcff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(pickup.x, pickup.y + 3, 23 + pulse * 4, 8 + pulse * 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.2 + pulse * 0.18;
        ctx.fillStyle = '#5db8e8';
        ctx.beginPath();
        ctx.ellipse(pickup.x, pickup.y + 3, 19, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const sprite = this.assets.get(key);
      const drawHeight = pickup.type === 'weapon' ? 36 : sprite.worldHeight;
      this.drawWorldSprite(ctx, key, pickup.x, pickup.y + bob, drawHeight, false, false, 1, 0);
    }
  }

  drawEnemies(ctx, game) {
    const enemies = game.pools.enemies;
    const frozen = game.freezeTimer > 0;
    const rhythmPulse = game.rhythmHybrid ? game.rhythmPulse : 0;

    for (let i = 0; i < enemies.size; i += 1) {
      const enemy = enemies.items[i];
      if (!enemy.active) continue;
      const margin = enemy.boss ? 180 : 100;
      if (!this.isVisible(enemy.x, enemy.y, margin)) continue;

      const key = `enemy_${enemy.type}`;
      const sprite = this.assets.get(key);
      const banished = Boolean(enemy.banished);
      const baseBob = enemy.boss ? Math.sin(enemy.animTime * 0.7) * 2 : Math.sin(enemy.animTime) * 1.2;
      const bob = rhythmPulse > 0 ? -rhythmPulse * 3.4 + baseBob * 0.25 : baseBob;
      const beatScale = 1 + rhythmPulse * 0.06;
      const shadowWidth = enemy.spriteHeight * (enemy.boss ? 0.72 : 0.55);

      if (banished) {
        const glow = this.assets.get('glow_blue');
        const size = enemy.spriteHeight * 2.1;
        ctx.globalAlpha = 0.32 + Math.sin(game.time * 8) * 0.08;
        ctx.drawImage(glow.canvas, enemy.x - size / 2, enemy.y - size * 0.7, size, size);
        ctx.globalAlpha = 1;
      }

      if (enemy.reaper && !banished && enemy.banishMax > 0) {
        const ratio = Math.max(0, Math.min(1, enemy.banish / enemy.banishMax));
        const ringRadius = enemy.radius + 16;
        const ringY = enemy.y - enemy.spriteHeight * 0.45;
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = 'rgba(217, 198, 255, 0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(enemy.x, ringY, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#d9c6ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(enemy.x, ringY, ringRadius, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
        ctx.stroke();
        ctx.restore();
      }

      if (enemy.boss) {
        const glow = this.assets.get(enemy.reaper ? 'glow_red' : 'glow_amber');
        ctx.globalAlpha = enemy.reaper ? 0.36 : 0.22;
        const size = enemy.spriteHeight * 2.1;
        ctx.drawImage(glow.canvas, enemy.x - size / 2, enemy.y - size * 0.7, size, size);
        ctx.globalAlpha = 1;
      } else if (!this.lowQuality && enemy.elite) {
        const glow = this.assets.get('glow_red');
        ctx.globalAlpha = 0.22 + Math.sin(game.time * 5 + enemy.uid) * 0.05;
        const size = enemy.spriteHeight * 1.45;
        ctx.drawImage(glow.canvas, enemy.x - size / 2, enemy.y - size * 0.65, size, size);
        ctx.globalAlpha = 1;
      }

      if (!this.lowQuality || enemy.boss || enemy.elite) {
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.shadow, enemy.x - shadowWidth / 2, enemy.y - 6, shadowWidth, shadowWidth * 0.35);
        ctx.globalAlpha = 1;
      }

      this.drawWorldSprite(
        ctx, key, enemy.x, enemy.y + bob, enemy.spriteHeight,
        false, enemy.flash > 0, banished ? 0.38 : frozen && !enemy.reaper ? 0.92 : 1, 0,
        beatScale, beatScale,
      );

      if (frozen && !enemy.reaper && !enemy.boss) {
        ctx.save();
        ctx.strokeStyle = 'rgba(152,223,255,0.62)';
        ctx.lineWidth = 1;
        const x = enemy.x;
        const y = enemy.y - enemy.spriteHeight * 0.55;
        ctx.beginPath();
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y);
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y + 5);
        ctx.moveTo(x - 3.5, y - 3.5);
        ctx.lineTo(x + 3.5, y + 3.5);
        ctx.moveTo(x + 3.5, y - 3.5);
        ctx.lineTo(x - 3.5, y + 3.5);
        ctx.stroke();
        ctx.restore();
      }

      if (enemy.boss) {
        const width = enemy.spriteHeight * 0.86;
        const ratio = clamp(enemy.hp / enemy.maxHp, 0, 1);
        const barY = enemy.y - enemy.spriteHeight - 12;
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.fillRect(enemy.x - width / 2, barY, width, 5);
        ctx.fillStyle = enemy.reaper ? '#d62f4b' : '#c9a44f';
        ctx.fillRect(enemy.x - width / 2 + 1, barY + 1, (width - 2) * ratio, 3);
      }
    }
  }

  drawPlayer(ctx, game) {
    const player = game.player;
    if (!player || player.dead) {
      if (player) this.drawGrave(ctx, player.x, player.y, game.time);
      return;
    }

    const blink = player.invulnerable > 0 && Math.floor(game.time * 22) % 2 === 0;
    const rhythmPulse = game.rhythmMode ? game.rhythmPulse : 0;
    const bob = game.rhythmMode ? -rhythmPulse * 4.2 : Math.sin(player.animTime) * 1.4;
    const flip = player.faceHorizontal < 0;
    const heartScaleX = 1 + rhythmPulse * 0.08;
    const heartScaleY = 1 + rhythmPulse * 0.12;

    ctx.globalAlpha = 0.76;
    ctx.drawImage(
      this.shadow,
      player.x - 22 - rhythmPulse * 3,
      player.y - 5,
      44 + rhythmPulse * 6,
      16,
    );
    ctx.globalAlpha = 1;

    if (game.rhythmMode && rhythmPulse > 0.02) {
      ctx.save();
      const glow = this.assets.get('glow_amber');
      const glowSize = 92 + rhythmPulse * 28;
      ctx.globalAlpha = rhythmPulse * 0.22;
      ctx.drawImage(glow.canvas, player.x - glowSize / 2, player.y - glowSize * 0.62, glowSize, glowSize);
      ctx.globalAlpha = rhythmPulse * 0.34;
      ctx.strokeStyle = '#f0d47b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + 1, 20 + rhythmPulse * 10, 7 + rhythmPulse * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    this.drawWorldSprite(
      ctx, player.spriteKey, player.x, player.y + bob, player.spriteHeight,
      flip, player.hitFlash > 0.12, blink ? 0.38 : 1, 0,
      game.rhythmMode ? heartScaleX : 1,
      game.rhythmMode ? heartScaleY : 1,
    );

    // Pequeña barra de vida bajo el jugador.
    const barWidth = 48;
    const barY = player.y + 10;
    const ratio = clamp(player.hp / player.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(player.x - barWidth / 2 - 1, barY - 1, barWidth + 2, 7);
    ctx.fillStyle = '#2a0c13';
    ctx.fillRect(player.x - barWidth / 2, barY, barWidth, 5);
    ctx.fillStyle = ratio > 0.5 ? '#a83248' : '#d74c5d';
    ctx.fillRect(player.x - barWidth / 2, barY, barWidth * ratio, 5);
    ctx.fillStyle = 'rgba(255,220,225,0.32)';
    ctx.fillRect(player.x - barWidth / 2, barY, barWidth * ratio, 1);
  }

  drawGrave(ctx, x, y, time) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#1a1520';
    ctx.beginPath();
    ctx.ellipse(x, y, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#433a47';
    ctx.fillRect(x - 12, y - 30, 24, 30);
    ctx.beginPath();
    ctx.arc(x, y - 30, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#17121c';
    ctx.fillRect(x - 2, y - 37, 4, 17);
    ctx.fillRect(x - 7, y - 31, 14, 4);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#c04b65';
    ctx.beginPath();
    ctx.arc(x, y - 25, 8 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawProjectiles(ctx, game) {
    const projectiles = game.pools.projectiles;
    const rhythmPulse = game.rhythmMode ? game.rhythmPulse : 0;
    for (let i = 0; i < projectiles.size; i += 1) {
      const projectile = projectiles.items[i];
      if (!projectile.active || !this.isVisible(projectile.x, projectile.y, 80)) continue;

      if (projectile.kind === 'orbit') {
        if (!this.lowQuality) {
          const glowSize = 68 + rhythmPulse * 12;
          ctx.globalAlpha = 0.22 + rhythmPulse * 0.18;
          const glow = this.assets.get('glow_amber');
          ctx.drawImage(glow.canvas, projectile.x - glowSize / 2, projectile.y - glowSize * 0.58, glowSize, glowSize);
          ctx.globalAlpha = 1;
        }
        this.drawCenteredSprite(
          ctx, projectile.sprite, projectile.x, projectile.y,
          30 + rhythmPulse * 3, projectile.rotation, false,
        );
        continue;
      }

      if (projectile.kind === 'boomerang') {
        if (!this.lowQuality) {
          const glowSize = 60 + rhythmPulse * 10;
          ctx.globalAlpha = 0.2 + rhythmPulse * 0.12;
          const glow = this.assets.get('glow_amber');
          ctx.drawImage(glow.canvas, projectile.x - glowSize / 2, projectile.y - glowSize * 0.55, glowSize, glowSize);
          ctx.globalAlpha = 1;
        }
        this.drawCenteredSprite(
          ctx, projectile.sprite, projectile.x, projectile.y,
          26 + rhythmPulse * 3, projectile.rotation, false,
        );
        continue;
      }

      if (projectile.kind === 'drone') {
        if (!this.lowQuality) {
          const glowSize = 54 + rhythmPulse * 10;
          ctx.globalAlpha = 0.18 + rhythmPulse * 0.1;
          const glow = this.assets.get('glow_blue');
          ctx.drawImage(glow.canvas, projectile.x - glowSize / 2, projectile.y - glowSize * 0.55, glowSize, glowSize);
          ctx.globalAlpha = 1;
        }
        const bob = Math.sin(projectile.orbitAngle * 2) * 2;
        this.drawCenteredSprite(
          ctx, projectile.sprite, projectile.x, projectile.y + bob,
          30 + rhythmPulse * 3, projectile.rotation, false,
        );
        continue;
      }

      if (projectile.kind === 'summon') {
        if (!this.lowQuality) {
          const glowSize = 64 + rhythmPulse * 12;
          ctx.globalAlpha = 0.18 + rhythmPulse * 0.1;
          const glow = this.assets.get('glow_blue');
          ctx.drawImage(glow.canvas, projectile.x - glowSize / 2, projectile.y - glowSize * 0.6, glowSize, glowSize);
          ctx.globalAlpha = 1;
        }
        this.drawCenteredSprite(
          ctx, projectile.sprite, projectile.x, projectile.y,
          34 + rhythmPulse * 3, projectile.rotation, false,
        );
        continue;
      }

      if (projectile.kind === 'ricochet') {
        if (!this.lowQuality) {
          const glowSize = 44 + rhythmPulse * 8;
          ctx.globalAlpha = 0.18 + rhythmPulse * 0.1;
          const glow = this.assets.get('glow_blue');
          ctx.drawImage(glow.canvas, projectile.x - glowSize / 2, projectile.y - glowSize * 0.55, glowSize, glowSize);
          ctx.globalAlpha = 1;
        }
        this.drawCenteredSprite(
          ctx, projectile.sprite, projectile.x, projectile.y,
          19 + rhythmPulse * 2, projectile.rotation, false,
        );
        continue;
      }

      if (projectile.kind === 'beam') {
        const x2 = projectile.x + Math.cos(projectile.rotation) * projectile.beamLength;
        const y2 = projectile.y + Math.sin(projectile.rotation) * projectile.beamLength;
        if (this.lowQuality) {
          ctx.save();
          ctx.globalAlpha = 0.8;
          ctx.strokeStyle = projectile.color;
          ctx.lineWidth = projectile.beamWidth;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(projectile.x, projectile.y);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.restore();
          continue;
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.18 + rhythmPulse * 0.12;
        ctx.strokeStyle = projectile.color;
        ctx.lineWidth = projectile.beamWidth * 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(projectile.x, projectile.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = projectile.beamWidth;
        ctx.strokeStyle = projectile.color;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = Math.max(2, projectile.beamWidth * 0.32);
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (projectile.kind === 'zone') {
        const pulse = 1 + rhythmPulse * 0.04;
        ctx.save();
        ctx.globalAlpha = 0.16 + rhythmPulse * 0.08;
        ctx.fillStyle = projectile.color;
        ctx.beginPath();
        ctx.arc(projectile.x, projectile.y, projectile.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = projectile.color;
        ctx.lineWidth = 2 + rhythmPulse * 1.5;
        ctx.beginPath();
        ctx.arc(projectile.x, projectile.y, projectile.radius * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.32;
        ctx.setLineDash([6, 10]);
        ctx.beginPath();
        ctx.arc(projectile.x, projectile.y, projectile.radius * 0.72 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }

      if (projectile.kind === 'bolt') {
        if (!this.lowQuality) {
          if (projectile.sprite === 'bolt_holy') {
            const glowSize = 60 + rhythmPulse * 10;
            ctx.globalAlpha = 0.2 + rhythmPulse * 0.12;
            const glow = this.assets.get('glow_amber');
            ctx.drawImage(glow.canvas, projectile.x - glowSize / 2, projectile.y - glowSize * 0.55, glowSize, glowSize);
            ctx.globalAlpha = 1;
          } else if (projectile.sprite !== 'bolt_knife' && projectile.sprite !== 'bolt_knifeEvo') {
            const glowSize = 52 + rhythmPulse * 10;
            ctx.globalAlpha = 0.18 + rhythmPulse * 0.12;
            const glow = this.assets.get('glow_blue');
            ctx.drawImage(glow.canvas, projectile.x - glowSize / 2, projectile.y - glowSize * 0.56, glowSize, glowSize);
            ctx.globalAlpha = 1;
          }
        }
        const baseHeight = projectile.sprite === 'bolt_knife' ? 14 : projectile.sprite === 'bolt_knifeEvo' ? 18 : 20;
        const height = baseHeight + (game.rhythmMode ? rhythmPulse * 2 : 0);
        this.drawCenteredSprite(ctx, projectile.sprite, projectile.x, projectile.y, height, projectile.rotation, false);
      } else if (projectile.kind === 'axe') {
        if (!this.lowQuality) {
          const glowSize = 56 + rhythmPulse * 10;
          ctx.globalAlpha = 0.2 + rhythmPulse * 0.12;
          const glow = this.assets.get('glow_amber');
          ctx.drawImage(glow.canvas, projectile.x - glowSize / 2, projectile.y - glowSize / 2, glowSize, glowSize);
          ctx.globalAlpha = 1;
        }
        this.drawCenteredSprite(
          ctx, 'bolt_axe', projectile.x, projectile.y - 4,
          34 + (game.rhythmMode ? rhythmPulse * 3 : 0), projectile.rotation, false,
        );
      }
    }
  }

  drawEffects(ctx, game) {
    const effects = game.pools.effects;
    const rhythmPulse = game.rhythmMode ? game.rhythmPulse : 0;
    for (let i = 0; i < effects.size; i += 1) {
      const effect = effects.items[i];
      if (!effect.active) continue;
      const progress = 1 - effect.life / effect.maxLife;
      const alpha = Math.max(0, 1 - progress);
      if (!this.isVisible(effect.x, effect.y, Math.max(160, effect.radius + 80))) continue;

      if (effect.kind === 'slash') {
        ctx.save();
        ctx.translate(effect.x, effect.y);
        ctx.scale(effect.dirX >= 0 ? 1 : -1, 1);
        ctx.globalAlpha = alpha * (0.86 + rhythmPulse * 0.14);
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 7 * (1 - progress * 0.55) + rhythmPulse * 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, effect.radius * (1 + rhythmPulse * 0.045), -1.0 + progress * 0.3, 1.0 - progress * 0.3);
        ctx.stroke();
        ctx.globalAlpha = alpha * (0.22 + rhythmPulse * 0.1);
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.arc(0, 0, effect.radius * 0.96, -0.9, 0.9);
        ctx.stroke();
        ctx.restore();
      } else if (effect.kind === 'aura') {
        ctx.save();
        ctx.globalAlpha = alpha * (0.8 + rhythmPulse * 0.2);
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 1.5 + rhythmPulse;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * (0.72 + progress * 0.3 + rhythmPulse * 0.025), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (effect.kind === 'auraHit') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.32;
        ctx.fillStyle = effect.color;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * (1 + rhythmPulse * 0.04), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (effect.kind === 'step') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.38;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
          effect.x, effect.y + 4,
          effect.radius * (0.55 + progress * 0.9),
          effect.radius * 0.28 * (0.55 + progress * 0.9),
          0, 0, Math.PI * 2,
        );
        ctx.stroke();
        ctx.restore();
      } else if (effect.kind === 'hit' || effect.kind === 'orbitHit') {
        ctx.save();
        ctx.translate(effect.x, effect.y);
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2 + rhythmPulse * 1.2;
        const size = effect.radius * (0.5 + progress) * (1 + rhythmPulse * 0.16);
        for (let k = 0; k < 4; k += 1) {
          const angle = k * (Math.PI / 2) + Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * size * 0.2, Math.sin(angle) * size * 0.2);
          ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
          ctx.stroke();
        }
        ctx.restore();
      } else if (effect.kind === 'lightning') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2.5 + rhythmPulse * 2;
        ctx.beginPath();
        const segments = 6;
        ctx.moveTo(effect.x, effect.y);
        for (let s = 1; s < segments; s += 1) {
          const t = s / segments;
          const jitter = (Math.random() - 0.5) * 18;
          const nx = effect.x + (effect.vx - effect.x) * t + jitter;
          const ny = effect.y + (effect.vy - effect.y) * t + jitter * 0.6;
          ctx.lineTo(nx, ny);
        }
        ctx.lineTo(effect.vx, effect.vy);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.4;
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.restore();
      } else if (effect.kind === 'ricochet') {
        ctx.save();
        ctx.translate(effect.x, effect.y);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2;
        for (let k = 0; k < 3; k += 1) {
          const angle = (k / 3) * Math.PI * 2 + progress * 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * 4, Math.sin(angle) * 4);
          ctx.lineTo(Math.cos(angle) * effect.radius * (0.6 + progress), Math.sin(angle) * effect.radius * (0.6 + progress));
          ctx.stroke();
        }
        ctx.restore();
      } else if (effect.kind === 'zonePulse') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * (0.6 + progress * 0.45), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (effect.kind === 'summonHit' || effect.kind === 'shieldBlock') {
        ctx.save();
        ctx.translate(effect.x, effect.y);
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2 + rhythmPulse;
        for (let k = 0; k < 3; k += 1) {
          const angle = -0.7 + k * 0.7;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * effect.radius * 0.25, Math.sin(angle) * effect.radius * 0.25);
          ctx.lineTo(Math.cos(angle) * effect.radius, Math.sin(angle) * effect.radius);
          ctx.stroke();
        }
        ctx.restore();
      } else if (effect.kind === 'summonFade') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.4;
        ctx.fillStyle = effect.color;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * (1 - progress * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (effect.kind === 'vent') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.6;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2;
        for (let k = 0; k < 4; k += 1) {
          const radius = effect.radius * (0.3 + progress * 0.8) + k * 7;
          ctx.beginPath();
          ctx.arc(effect.x, effect.y - k * 4, radius, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
        ctx.restore();
      } else if (effect.kind === 'muzzle') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.8;
        ctx.fillStyle = effect.color;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * (0.5 + progress) * (1 + rhythmPulse * 0.08), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (effect.kind === 'death' || effect.kind === 'break') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.72;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2;
        for (let k = 0; k < 7; k += 1) {
          const angle = (k / 7) * Math.PI * 2 + effect.x * 0.004;
          const dist = effect.radius * progress;
          ctx.beginPath();
          ctx.arc(
            effect.x + Math.cos(angle) * dist,
            effect.y + Math.sin(angle) * dist - progress * 10,
            2 + (1 - progress) * 2,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
        ctx.restore();
      } else if (effect.kind === 'banish') {
        ctx.save();
        ctx.translate(effect.x, effect.y);
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 3;
        for (let k = 0; k < 4; k += 1) {
          const radius = effect.radius * (0.25 + progress * 0.8) + k * 18;
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = alpha * 0.22;
        ctx.fillStyle = effect.color;
        ctx.fillRect(-8, -effect.radius, 16, effect.radius * 2);
        ctx.restore();
      } else if (effect.kind === 'banishReturn') {
        ctx.save();
        ctx.translate(effect.x, effect.y);
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, effect.radius * (1 - progress * 0.65), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (effect.kind === 'freeze') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.14;
        ctx.fillStyle = effect.color;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (effect.kind === 'rosary') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.75;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 5 * (1 - progress) + 1;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * progress, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.1;
        ctx.fillStyle = effect.color;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.radius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (effect.kind === 'autoLevel' || effect.kind === 'weaponGet') {
        ctx.save();
        ctx.translate(effect.x, effect.y - 25);
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2.2;
        for (let ring = 0; ring < 3; ring += 1) {
          const phase = Math.max(0, progress - ring * 0.09);
          const radius = effect.radius * (0.12 + phase * (0.8 + ring * 0.12));
          ctx.globalAlpha = alpha * (0.75 - ring * 0.18);
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = alpha * 0.9;
        ctx.rotate(game.time * 1.8);
        for (let k = 0; k < 8; k += 1) {
          const angle = (k / 8) * Math.PI * 2;
          const distance = effect.radius * (0.2 + progress * 0.85);
          ctx.fillStyle = effect.color;
          ctx.fillRect(
            Math.cos(angle) * distance - 1.5,
            Math.sin(angle) * distance - 1.5,
            3,
            3,
          );
        }
        ctx.restore();
      } else if (effect.kind === 'chest') {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = effect.color;
        ctx.lineWidth = 2;
        for (let k = 0; k < 8; k += 1) {
          const angle = (k / 8) * Math.PI * 2 + game.time;
          ctx.beginPath();
          ctx.moveTo(effect.x + Math.cos(angle) * effect.radius * 0.3, effect.y + Math.sin(angle) * effect.radius * 0.3);
          ctx.lineTo(effect.x + Math.cos(angle) * effect.radius * (0.6 + progress * 0.5), effect.y + Math.sin(angle) * effect.radius * (0.6 + progress * 0.5));
          ctx.stroke();
        }
        ctx.restore();
      } else if (effect.kind === 'playerDeath') {
        ctx.save();
        ctx.globalAlpha = alpha * 0.4;
        ctx.fillStyle = effect.color;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y - 20, effect.radius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  drawDamageNumbers(ctx, game) {
    const numbers = game.pools.numbers;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let rendered = 0;
    for (let i = 0; i < numbers.size; i += 1) {
      const number = numbers.items[i];
      if (!number.active) continue;
      if (this.lowQuality && rendered >= 36) break;
      if (!this.isVisible(number.x, number.y, 90)) continue;
      const alpha = Math.min(1, number.life / number.maxLife * 1.7);
      ctx.globalAlpha = alpha;
      if (number.big) {
        ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
        ctx.lineWidth = 4;
      } else {
        ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
        ctx.lineWidth = 3;
      }
      const text = `${Math.round(number.value)}`;
      if (!this.lowQuality) {
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(text, number.x, number.y);
      }
      ctx.fillStyle = number.color;
      ctx.fillText(text, number.x, number.y);
      ctx.globalAlpha = 1;
      rendered += 1;
    }
  }

  drawTouchZones(ctx) {
    if (!this.input?.touchMode) return;
    const directions = this.input.touchDirections;
    const width = this.width;
    const height = this.height;
    const thickness = Math.min(64, Math.max(34, Math.min(width, height) * 0.09));
    const activeAlpha = 0.1;
    const idleAlpha = 0.012;
    const paint = (direction, x, y, w, h) => {
      const active = directions?.has(direction) ? activeAlpha : idleAlpha;
      ctx.fillStyle = `rgba(217, 198, 255, ${active})`;
      ctx.fillRect(x, y, w, h);
    };
    paint('left', 0, 0, thickness, height);
    paint('right', width - thickness, 0, thickness, height);
    paint('up', 0, 0, width, thickness);
    paint('down', 0, height - thickness, width, thickness);

    const chevron = (direction, x, y, rotation) => {
      const active = directions?.has(direction);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.globalAlpha = active ? 0.62 : 0.18;
      ctx.strokeStyle = '#d9c6ff';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(4, 0);
      ctx.lineTo(-6, 8);
      ctx.stroke();
      ctx.restore();
    };
    chevron('left', 20, height * 0.5, Math.PI);
    chevron('right', width - 20, height * 0.5, 0);
    chevron('up', width * 0.5, height * 0.28, -Math.PI / 2);
    chevron('down', width * 0.5, height * 0.72, Math.PI / 2);
  }

  drawJoystick(ctx) {
    const joystick = this.input.joystick;
    if (!joystick.active) return;
    ctx.save();
    ctx.globalAlpha = 0.86;
    ctx.strokeStyle = 'rgba(221, 191, 112, 0.55)';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(8, 6, 13, 0.28)';
    ctx.beginPath();
    ctx.arc(joystick.baseX, joystick.baseY, joystick.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const gradient = ctx.createRadialGradient(
      joystick.knobX - 5, joystick.knobY - 6, 2,
      joystick.knobX, joystick.knobY, 18,
    );
    gradient.addColorStop(0, 'rgba(243, 218, 148, 0.9)');
    gradient.addColorStop(1, 'rgba(108, 83, 37, 0.75)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(joystick.knobX, joystick.knobY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 232, 164, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // ======================================================================
  // Helpers de dibujo
  // ======================================================================

  drawWorldSprite(ctx, key, x, y, worldHeight, flipX, flash, alpha, rotation, scaleX = 1, scaleY = scaleX) {
    const sprite = this.assets.get(key);
    const height = worldHeight;
    const width = height * (sprite.width / sprite.height);

    if (!flipX && !rotation && scaleX === 1 && scaleY === 1) {
      const previousAlpha = ctx.globalAlpha;
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite.canvas, x - width / 2, y - height, width, height);
      if (flash) {
        ctx.globalAlpha = alpha * 0.88;
        ctx.drawImage(sprite.white, x - width / 2, y - height, width, height);
      }
      ctx.globalAlpha = previousAlpha;
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    if (flipX) ctx.scale(-1, 1);
    if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
    if (rotation) ctx.rotate(rotation);
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite.canvas, -width / 2, -height, width, height);
    if (flash) {
      ctx.globalAlpha = alpha * 0.88;
      ctx.drawImage(sprite.white, -width / 2, -height, width, height);
    }
    ctx.restore();
  }

  drawCenteredSprite(ctx, key, x, y, worldHeight, rotation, flash) {
    const sprite = this.assets.get(key);
    const height = worldHeight;
    const width = height * (sprite.width / sprite.height);

    if (!rotation) {
      const previousAlpha = ctx.globalAlpha;
      ctx.drawImage(sprite.canvas, x - width / 2, y - height / 2, width, height);
      if (flash) {
        ctx.globalAlpha = previousAlpha * 0.8;
        ctx.drawImage(sprite.white, x - width / 2, y - height / 2, width, height);
      }
      ctx.globalAlpha = previousAlpha;
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    if (rotation) ctx.rotate(rotation);
    ctx.drawImage(sprite.canvas, -width / 2, -height / 2, width, height);
    if (flash) {
      ctx.globalAlpha = 0.8;
      ctx.drawImage(sprite.white, -width / 2, -height / 2, width, height);
    }
    ctx.restore();
  }

  isVisible(x, y, margin = 80) {
    return x > this.cameraLeft - margin && x < this.cameraRight + margin &&
      y > this.cameraTop - margin && y < this.cameraBottom + margin;
  }

  setCameraBounds(cameraX, cameraY) {
    this.cameraLeft = cameraX - this.width * 0.5;
    this.cameraRight = cameraX + this.width * 0.5;
    this.cameraTop = cameraY - this.height * 0.5;
    this.cameraBottom = cameraY + this.height * 0.5;
  }
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
