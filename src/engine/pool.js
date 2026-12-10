/**
 * Object Pool de capacidad fija.
 *
 * Todos los objetos se crean una sola vez al iniciar la partida. Durante el
 * juego no se instancian entidades nuevas ni se crean arrays auxiliares.
 * Si el pool se agota, `acquire()` devuelve null y el emisor simplemente no
 * aparece ese frame; nunca se rompe el bucle principal.
 */
export class Pool {
  /**
   * @param {object} options
   * @param {string} options.name Nombre para depuración.
   * @param {number} options.size Capacidad máxima.
   * @param {() => object} options.create Fábrica que se ejecuta solo al iniciar.
   * @param {(item: object) => void} options.reset Limpia un objeto reutilizado.
   */
  constructor({ name = 'pool', size, create, reset }) {
    this.name = name;
    this.size = size;
    this.create = create;
    this.reset = reset;
    this.items = new Array(size);
    this.free = new Array(size);
    this.freeCount = size;
    this.overflow = 0;
    this.activeCount = 0;

    for (let i = 0; i < size; i += 1) {
      const item = create();
      item.active = false;
      this.items[i] = item;
      this.free[i] = item;
    }
  }

  /** Toma un objeto inactivo del pool. */
  acquire() {
    if (this.freeCount <= 0) {
      this.overflow += 1;
      return null;
    }

    this.freeCount -= 1;
    const item = this.free[this.freeCount];
    this.free[this.freeCount] = null;
    this.reset(item);
    item.active = true;
    this.activeCount += 1;
    return item;
  }

  /** Devuelve un objeto al pool. Es seguro llamarlo dos veces. */
  release(item) {
    if (!item || !item.active) return;
    item.active = false;
    this.activeCount = Math.max(0, this.activeCount - 1);
    this.free[this.freeCount] = item;
    this.freeCount += 1;
  }

  /** Vacía el pool completo (reinicio de partida). */
  releaseAll() {
    for (let i = 0; i < this.size; i += 1) this.items[i].active = false;
    for (let i = 0; i < this.size; i += 1) this.free[i] = this.items[i];
    this.freeCount = this.size;
    this.activeCount = 0;
    this.overflow = 0;
  }

  /** Utilidad de depuración. Recorre activos sin crear arrays. */
  countActive() {
    let count = 0;
    for (let i = 0; i < this.size; i += 1) {
      if (this.items[i].active) count += 1;
    }
    return count;
  }
}
