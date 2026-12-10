/**
 * Spatial Hash Grid de capacidad fija.
 *
 * Se usa para:
 *  - separación (repulsión) entre cientos de enemigos
 *  - colisiones de proyectiles y áreas
 *  - contacto enemigo/jugador
 *
 * `query()` rellena un buffer compartido y devuelve la cantidad de vecinos.
 * No reserva memoria durante la partida.
 */
export class SpatialGrid {
  /**
   * @param {number} cellSize Tamaño de celda en unidades del mundo.
   * @param {number} bucketCount Potencia de dos recomendada.
   * @param {number} queryCapacity Capacidad máxima del buffer de consulta.
   */
  constructor(cellSize = 72, bucketCount = 2048, queryCapacity = 4096) {
    this.cellSize = cellSize;
    this.bucketCount = bucketCount;
    this.mask = bucketCount - 1;
    this.buckets = new Array(bucketCount);
    for (let i = 0; i < bucketCount; i += 1) this.buckets[i] = [];

    this.queryBuffer = new Array(queryCapacity);
    this.queryCount = 0;
    this.queryX = 0;
    this.queryY = 0;
    this.queryRadiusSq = 0;
    this.inserted = 0;
  }

  clear() {
    for (let i = 0; i < this.bucketCount; i += 1) this.buckets[i].length = 0;
    this.inserted = 0;
  }

  /** Hash espacial rápido. Los operadores bit a bit fuerzan enteros de 32 bits. */
  hash(cellX, cellY) {
    return ((cellX * 73856093) ^ (cellY * 19349663)) & this.mask;
  }

  insert(entity) {
    const cellX = Math.floor(entity.x / this.cellSize);
    const cellY = Math.floor(entity.y / this.cellSize);
    entity.gridCellX = cellX;
    entity.gridCellY = cellY;
    this.buckets[this.hash(cellX, cellY)].push(entity);
    this.inserted += 1;
  }

  /**
   * Rellena queryBuffer con entidades dentro del radio.
   * Importante: el buffer se reutiliza en la siguiente consulta.
   */
  query(x, y, radius) {
    const cellSize = this.cellSize;
    const minCellX = Math.floor((x - radius) / cellSize);
    const maxCellX = Math.floor((x + radius) / cellSize);
    const minCellY = Math.floor((y - radius) / cellSize);
    const maxCellY = Math.floor((y + radius) / cellSize);
    const radiusSq = radius * radius;
    const buffer = this.queryBuffer;
    let count = 0;

    for (let cellX = minCellX; cellX <= maxCellX; cellX += 1) {
      for (let cellY = minCellY; cellY <= maxCellY; cellY += 1) {
        const bucket = this.buckets[this.hash(cellX, cellY)];
        for (let i = 0; i < bucket.length; i += 1) {
          const entity = bucket[i];
          if (!entity.active) continue;
          const dx = entity.x - x;
          const dy = entity.y - y;
          if (dx * dx + dy * dy <= radiusSq && count < buffer.length) {
            buffer[count] = entity;
            count += 1;
          }
        }
      }
    }

    this.queryCount = count;
    this.queryX = x;
    this.queryY = y;
    this.queryRadiusSq = radiusSq;
    return count;
  }

  /** Número de estructuras ocupadas (solo depuración). */
  occupiedBuckets() {
    let count = 0;
    for (let i = 0; i < this.bucketCount; i += 1) {
      if (this.buckets[i].length > 0) count += 1;
    }
    return count;
  }
}
