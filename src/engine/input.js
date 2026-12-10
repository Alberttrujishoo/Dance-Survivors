/**
 * Entrada unificada: teclado (WASD / flechas) y joystick táctil flotante.
 * El joystick aparece justo donde el jugador toca la pantalla, como en los
 * juegos móviles de acción.
 */
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.enabled = false;
    this.keys = Object.create(null);
    this.axisX = 0;
    this.axisY = 0;
    this.facingX = 1;
    this.facingY = 0;
    this.touchMode = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.touchDirections = new Map();

    this.joystick = {
      active: false,
      pointerId: -1,
      baseX: 0,
      baseY: 0,
      knobX: 0,
      knobY: 0,
      dx: 0,
      dy: 0,
      radius: 48,
    };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onBlur = this.reset.bind(this);
    this._onVisibility = () => {
      if (document.hidden) this.reset();
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp, { passive: false });
    canvas.addEventListener('pointerdown', this._onPointerDown, { passive: false });
    canvas.addEventListener('pointermove', this._onPointerMove, { passive: false });
    canvas.addEventListener('pointerup', this._onPointerUp, { passive: false });
    canvas.addEventListener('pointercancel', this._onPointerUp, { passive: false });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.reset();
  }

  reset() {
    this.keys = Object.create(null);
    this.axisX = 0;
    this.axisY = 0;
    this.touchDirections.clear();
    this.joystick.active = false;
    this.joystick.pointerId = -1;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
  }

  /**
   * Detecta si el toque cae en una de las cuatro zonas direccionales.
   * El centro queda libre para el joystick flotante.
   */
  _getTouchDirection(clientX, clientY) {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    const xEdge = width * 0.26;
    const yEdge = height * 0.2;
    const horizontal = clientX < xEdge ? -1 : clientX > width - xEdge ? 1 : 0;
    const vertical = clientY < yEdge ? -1 : clientY > height - yEdge ? 1 : 0;

    if (horizontal === 0 && vertical === 0) return null;
    if (horizontal !== 0 && vertical !== 0) {
      const horizontalDistance = horizontal < 0 ? clientX : width - clientX;
      const verticalDistance = vertical < 0 ? clientY : height - clientY;
      if (horizontalDistance / width <= verticalDistance / height) {
        return horizontal < 0 ? 'left' : 'right';
      }
      return vertical < 0 ? 'up' : 'down';
    }
    if (horizontal !== 0) return horizontal < 0 ? 'left' : 'right';
    return vertical < 0 ? 'up' : 'down';
  }

  _handleKeyDown(event) {
    if (!this.enabled) return;
    const code = event.code;
    if (
      code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' ||
      code === 'ArrowRight' || code === 'Space'
    ) {
      event.preventDefault();
    }

    if (
      code === 'KeyW' || code === 'ArrowUp' || code === 'KeyA' || code === 'ArrowLeft' ||
      code === 'KeyS' || code === 'ArrowDown' || code === 'KeyD' || code === 'ArrowRight'
    ) {
      this.keys[code] = true;
    }
  }

  _handleKeyUp(event) {
    this.keys[event.code] = false;
  }

  _handlePointerDown(event) {
    if (!this.enabled) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const direction = (this.touchMode || event.pointerType === 'touch')
      ? this._getTouchDirection(event.clientX, event.clientY)
      : null;
    if (direction) {
      event.preventDefault();
      this.touchDirections.set(event.pointerId, direction);
      try {
        this.canvas.setPointerCapture(event.pointerId);
      } catch {
        // Algunos navegadores no permiten capturar ratón sintético.
      }
      return;
    }

    // Solo un dedo controla el joystick a la vez.
    if (this.joystick.active) return;

    event.preventDefault();
    const joystick = this.joystick;
    joystick.active = true;
    joystick.pointerId = event.pointerId;
    joystick.baseX = event.clientX;
    joystick.baseY = event.clientY;
    joystick.knobX = event.clientX;
    joystick.knobY = event.clientY;
    joystick.dx = 0;
    joystick.dy = 0;
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Algunos navegadores no permiten capturar ratón sintético.
    }
  }

  _handlePointerMove(event) {
    if (!this.enabled) return;
    if (this.touchDirections.has(event.pointerId)) {
      event.preventDefault();
      const nextDirection = this._getTouchDirection(event.clientX, event.clientY);
      if (nextDirection) this.touchDirections.set(event.pointerId, nextDirection);
      return;
    }
    const joystick = this.joystick;
    if (!joystick.active || event.pointerId !== joystick.pointerId) return;
    event.preventDefault();

    const dx = event.clientX - joystick.baseX;
    const dy = event.clientY - joystick.baseY;
    const distance = Math.hypot(dx, dy);
    const radius = joystick.radius;
    if (distance > radius) {
      joystick.knobX = joystick.baseX + (dx / distance) * radius;
      joystick.knobY = joystick.baseY + (dy / distance) * radius;
      joystick.dx = dx / distance;
      joystick.dy = dy / distance;
    } else {
      joystick.knobX = event.clientX;
      joystick.knobY = event.clientY;
      joystick.dx = distance > 8 ? dx / radius : 0;
      joystick.dy = distance > 8 ? dy / radius : 0;
    }
  }

  _handlePointerUp(event) {
    if (this.touchDirections.has(event.pointerId)) {
      this.touchDirections.delete(event.pointerId);
      try {
        this.canvas.releasePointerCapture(event.pointerId);
      } catch {
        // Ignorar si ya se liberó.
      }
      return;
    }
    const joystick = this.joystick;
    if (!joystick.active) return;
    if (event.pointerId !== joystick.pointerId) return;
    joystick.active = false;
    joystick.pointerId = -1;
    joystick.dx = 0;
    joystick.dy = 0;
    try {
      this.canvas.releasePointerCapture(event.pointerId);
    } catch {
      // Ignorar si ya se liberó.
    }
  }

  /** Calcula el eje del frame actual. Llamar una vez por actualización. */
  update() {
    if (!this.enabled) {
      this.axisX = 0;
      this.axisY = 0;
      return;
    }

    let x = 0;
    let y = 0;

    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.keys.KeyW || this.keys.ArrowUp) y -= 1;
    if (this.keys.KeyS || this.keys.ArrowDown) y += 1;

    if (x !== 0 || y !== 0) {
      const length = Math.hypot(x, y);
      x /= length;
      y /= length;
    }

    if (this.touchDirections.size > 0) {
      x = 0;
      y = 0;
      for (const direction of this.touchDirections.values()) {
        if (direction === 'left') x -= 1;
        else if (direction === 'right') x += 1;
        else if (direction === 'up') y -= 1;
        else if (direction === 'down') y += 1;
      }
      if (x !== 0 || y !== 0) {
        const length = Math.hypot(x, y);
        x /= length;
        y /= length;
      }
      this.axisX = x;
      this.axisY = y;
      if (Math.abs(x) > 0.08 || Math.abs(y) > 0.08) {
        this.facingX = x;
        this.facingY = y;
      }
      return;
    }

    if (this.joystick.active) {
      const touchLength = Math.hypot(this.joystick.dx, this.joystick.dy);
      if (touchLength > 0.12) {
        x = this.joystick.dx;
        y = this.joystick.dy;
        const length = Math.hypot(x, y);
        if (length > 1) {
          x /= length;
          y /= length;
        }
      }
    }

    this.axisX = x;
    this.axisY = y;

    if (Math.abs(x) > 0.08 || Math.abs(y) > 0.08) {
      this.facingX = x;
      this.facingY = y;
    }
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    document.removeEventListener('visibilitychange', this._onVisibility);
  }
}
