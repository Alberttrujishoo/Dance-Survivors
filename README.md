# Dance Survivors — Ecos de la Noche

![Dance Survivors — pantalla principal](assets/preview.png)

**Dance Survivors** es un bullet heaven gótico con modo ritmo: importa tus canciones favoritas, conviértelas en fases y sobrevive a una horda que se mueve al compás. Las armas disparan en negras exactas, el personaje y los enemigos aceleran en cada beat y La Muerte aparece en el último tramo de cada pista.

> La música no es el fondo. Es la que decide el peligro.

## Por qué jugarlo

- **Cualquier canción es una fase**: análisis de BPM, onsets, energía y compases en un Web Worker.
- **Combate sincronizado**: armas, auras, proyectiles y visualizaciones siguen el beat real.
- **Movimiento híbrido**: el personaje y la horda bailan al ritmo sin perder el control continuo.
- **Bestiario completo**: una pista de 4 minutos garantiza los 9 tipos de enemigo.
- **La Muerte**: jefe final invencible, con sistema de **Destierro** para obtener cofres extra.
- **Progresión automática**: subidas de nivel y armas en el mapa sin pausar la música.
- **14 armas, 14 evoluciones, 6 pasivas, 4 personajes y afijos de pista**.
- **Sin frameworks ni build step**: HTML5 Canvas, CSS y JavaScript moderno.

## Demo

Si GitHub Pages está activado para este repositorio:

```text
https://alberttrujishoo.github.io/Dance-Survivors/
```

También puedes ejecutarlo en local con `iniciar_juego.bat` o `python -m http.server 8080`.

## Inicio rápido

Haz doble clic en:

```text
iniciar_juego.bat
```

El lanzador inicia un servidor local en `http://127.0.0.1:8080` y abre el navegador. Mantén la ventana de la consola abierta mientras juegas.

No hay un `.exe` compilado: Dance Survivors es una aplicación web estática. Su punto de entrada real es `index.html`, que debe abrirse mediante HTTP.

## Ejecutar en local

Los módulos ES necesitan un servidor HTTP (no abras `index.html` con `file://`).

```powershell
python -m http.server 8080
```

Abre `http://localhost:8080`.

## Desplegar en GitHub Pages

1. Sube el proyecto a un repositorio (la raíz debe contener `index.html`).
2. En GitHub: **Settings → Pages → Deploy from a branch**.
3. Elige la rama `main` y la carpeta `/ (root)`.
4. Todas las rutas son relativas, así que funciona también en `usuario.github.io/repositorio/`.

## Desplegar en Cloudflare Pages

- **Framework preset:** None
- **Build command:** (vacío)
- **Build output directory:** `/` o la raíz del proyecto

## Controles

- **WASD / flechas:** mover.
- **P / Esc:** pausa.
- **M:** silenciar/activar audio.
- **Móvil:** toca y arrastra sobre el campo de batalla para usar el joystick flotante.
- El ataque siempre es automático.

## Modos de juego

1. **Modo Ritmo**: modo principal. Setlist, análisis musical y movimiento híbrido sincronizado al beat.
2. **Modo Clásico**: la supervivencia original de 15 o 30 minutos.
3. **PowerUps permanentes**: mejoras entre partidas.

La versión anterior del modo ritmo queda desactivada en el menú principal. Su código se conserva por compatibilidad, pero ya no se puede seleccionar desde la pantalla de inicio.

## Características

- 4 personajes, 14 armas, 6 pasivas, 8 niveles por arma/pasiva y 14 evoluciones.
- Partidas de 15 o 30 minutos, mini-jefes, cofres, jefes de minuto y La Muerte final. Al agotarse el tiempo, La Muerte es invencible: sobrevive 20 segundos para alcanzar la victoria.
- **Motor de análisis musical**: importa una o varias canciones antes de la partida, analiza el audio completo y convierte BPM, onsets, energía y compases en oleadas, élites y dificultad.
- **Modo Ritmo**: modo principal, con movimiento híbrido donde el personaje y la horda aceleran en cada beat y se frenan entre pulsos.
- **Modo Clásico**: supervivencia original con cartas de nivel.
- **Versión anterior del modo ritmo**: desactivada en el menú principal; se conserva como modo heredado.
- **Bestiario completo**: una pista de 4 minutos garantiza los 9 tipos de enemigo y reserva el último 20% para La Muerte.
- **Oleadas de hito**: cada 10% de la canción genera una oleada un 60% más grande.
- **Destierro**: cada golpe contra La Muerte vale un 50% para llenar su barra; al completarla queda desterrada y entrega un cofre extra.
- **Afijos de pista**: el análisis de graves, agudos, densidad de onsets y picos modifica enemigos, oleadas, botín y el cofre final.
- Pools de capacidad fija para enemigos, proyectiles, gemas, objetos, números y efectos.
- Spatial Hash Grid para separación y colisiones de cientos de enemigos.
- Mapa infinito con tiles procedurales, antorchas y candelabros destructibles.
- PowerUps permanentes con monedas guardadas en `localStorage` (Fuerza, Velocidad, Vitalidad, Imán y Codicia).
- Audio 100% sintetizado con Web Audio API y música chiptune opcional.
- **Visualizaciones de VisualEX Player** reutilizadas como capa de efectos para combos, evoluciones, cierres de pista y resonancia.
- Gráficos pixel-art procedurales de respaldo: el juego funciona sin ningún PNG.

## Nuevas familias de armas

Además de las seis armas clásicas, el juego incluye ocho comportamientos nuevos:

- **Bumerán de Ceniza**: sale, perfora y vuelve a tu mano. Su evolución no consume perforación.
- **Rayo en Cadena**: salta entre enemigos cercanos con daño decreciente.
- **Cuervo Autómata**: compañero persistente que orbita y dispara solo.
- **Escudo de Ánimas**: órbita defensiva que daña, reduce daño recibido y destruye proyectiles hostiles.
- **Láser de Éter**: haz perforante que ventila tras tres descargas.
- **Estigma**: zona persistente en el suelo que corroe a quien la pisa.
- **Sabueso Espectral**: invocación temporal que persigue a la horda.
- **Dardo Rebelde**: proyectil que rebota de enemigo en enemigo.

Los jefes mayores y los necromantes disparan proyectiles hostiles; el Escudo de Ánimas es la mejor defensa contra ellos.

## Modo Ritmo

El modo ritmo no necesita charts `.sm`: analiza cualquier audio importado.

1. En el menú principal pulsa **Modo Ritmo**.
2. Añade varias canciones locales (MP3, OGG, WAV, M4A, FLAC) o usa la demo `SYSTEM RAVE`.
3. Elige cazador e intensidad.
4. Pulsa **Analizar setlist y jugar**.
5. El juego decodifica y analiza todas las pistas en un Web Worker antes de empezar.
6. Cada pista se convierte en una fase: las oleadas aparecen en sus compases según la energía y los onsets.
7. Al acabar cada pista se reclama automáticamente un cofre de compás y la siguiente pista arranca sola.

Durante la partida aparecen **armas aleatorias en el mapa**. Al recogerlas se añaden al build o suben de nivel al instante, con una animación y sin pausar el juego.

### Progresión automática, sin cartas

En modo ritmo no se abre la pantalla de subida de nivel:

- Al llenar la barra de XP, se mejora automáticamente un arma o una pasiva aleatoria.
- La mejora se muestra con un anillo dorado, partículas y un aviso breve.
- El HUD se actualiza al momento y el juego sigue corriendo.
- Las armas nuevas se encuentran principalmente en el mapa.
- Las pasivas también se desarrollan automáticamente para mantener vivas las evoluciones.
- Al final de la pista no hay que elegir nivel ni power-up.

Las armas que aparecen en el mapa están marcadas con un halo azul y un indicador **ARMA** cuando quedan fuera de pantalla. Pueden ser armas nuevas o mejoras de armas que ya llevas.

### Modo Ritmo

**Modo Ritmo** es el modo principal del menú:

- Usa el mismo setlist, análisis, afijos, personajes, armas y progresión automática.
- El jugador mantiene el control continuo con WASD, flechas o joystick.
- La velocidad de movimiento se concentra en el beat: factor aproximado de **0,85× a 1,30×**.
- La media se mantiene cerca de 1×, así que la dificultad global no cambia.
- Los enemigos usan el mismo factor rítmico y además hacen un pequeño rebote visual en cada negra.
- El jugador deja una onda de paso en el suelo al moverse en el beat.
- El HUD muestra el nombre de la pista y sus afijos.
- El tope del **90%** de velocidad enemiga sigue activo.
- Cada **10%** de la canción hay una oleada de hito un **60% más grande**.
- La versión anterior del modo ritmo queda desactivada en el menú principal.
- El **Modo Clásico** ocupa la segunda casilla y conserva la supervivencia original.

### Dificultad adaptativa y latido musical

- La dificultad compara tu nivel real con el nivel esperado según la pista, el tiempo y las oleadas ya emitidas.
- Si vas por delante de la curva, aumentan la cantidad de enemigos, su vida, su daño y la probabilidad de élites.
- Si vas por detrás, la presión baja ligeramente.
- El multiplicador se suaviza para evitar saltos bruscos.
- El personaje late en cada negra: rebote, escala de corazón, sombra y anillo de luz.
- Las armas siguen disparando en intervalos exactos de **negra completa**.
- Ningún enemigo supera el **90% de la velocidad del jugador**, incluidos jefes, élites y enemigos acelerados por afijos.

### Densidad evaluada

En la demo `SYSTEM RAVE` de 36 segundos y 150 BPM, el análisis detecta **Crescendo + Frenesí**:

- 18 oleadas planificadas, 270 enemigos base y 9 oleadas de hito.
- Cada oleada de hito aparece en un múltiplo del 10% de la canción y lleva un 60% más de enemigos.
- Un goteo adicional cada 2 negras mantiene la presión entre oleadas.
- En una prueba automatizada de 28 segundos: 240 enemigos generados, 190 bajas y 50 enemigos activos.
- El objetivo de enemigos activos se adapta entre 13 y 108 según intensidad musical, pista, afijos y nivel del jugador.

### Afijos de pista

Cada canción recibe hasta dos afijos según su análisis:

- **Grave ♰**: más brutos y élites, menos enjambre, +8% vida enemiga.
- **Enjambre ✦**: más murciélagos y diablillos, +8% velocidad y +16% cantidad.
- **Frenesí ⚡**: oleadas más frecuentes, botín extra y +5% probabilidad de élite.
- **Crescendo ☀**: mini-jefe en el clímax, oleada final reforzada y cofre doble.

Los afijos se muestran en el aviso de inicio de pista y con sus símbolos en el HUD.

El audio nunca se sube a un servidor y las canciones se mantienen en memoria hasta recargar la página.

### Bestiario garantizado

En una pista promedio de 4 minutos aparecen los 9 tipos de enemigo:

- **8%**: Diablillo.
- **16%**: Esqueleto.
- **24%**: Espectro.
- **32%**: Bruto de la cripta.
- **35%**: Caballero del Compás (mini-jefe).
- **60%**: Necromante del Clímax (jefe).
- **80%**: La Muerte (jefe final invencible).

La Muerte aparece al 80% de la pista, por lo que siempre queda al menos el **20% final** para el combate, por encima del 15% mínimo. En pistas cortas se mantiene la Muerte y se omiten los jefes intermedios para no saturar la fase.

#### Destierro

La Muerte sigue siendo invencible, pero se puede **desterrar**:

- El daño recibido durante el tramo final llena la barra **DESTIERRO** del HUD.
- Cada golpe contra La Muerte aporta solo el **50%** de su daño a la barra.
- Al llenarla, La Muerte queda desterrada durante **5 segundos**.
- Mientras está desterrada no se mueve, no hace daño por contacto y no recibe más daño.
- El destierro entrega un cofre automático y monedas extra.
- Al volver, el umbral de la siguiente barra aumenta un 35%.
- La pista termina igualmente al 100%: el destierro es una recompensa, no una forma de matarla.

El mismo sistema se aplica a La Muerte del modo supervivencia durante sus 20 segundos finales.

### Análisis musical

- Detección de BPM y rejilla de beats.
- Energía RMS y bandas graves/medias/agudas.
- Flujo espectral y densidad de onsets.
- Secciones aproximadas: intro, build, peak, breakdown y outro.
- Picos de intensidad para élites y efectos visuales.
- Afijos de pista: Grave, Enjambre, Frenesí y Crescendo.
- Cada oleada se genera a partir de compases, no de notas individuales.

### Visualizaciones de VisualEX Player

Las 16 escenas del VisualEX Player están integradas como overlay ligero:

- Hitos de combo (`×10`, `×25`, `×50`, `×100`...) activan una escena y una **Resonancia** temporal de +25% de daño.
- Las evoluciones de armas activan una escena especial.
- El cierre de cada pista activa una visualización de final de fase.
- La capa visual se dibuja sobre el mundo pero debajo del HUD, sin bloquear los controles.

### Sincronización rítmica de poderes

- Las armas convierten su recarga a una rejilla común de **una negra completa**.
- El BPM se refina con un ajuste por mínimos cuadrados sobre los onsets reales, no solo con autocorrelación.
- La fase de la rejilla compensa la ventana FFT para no adelantarse al ataque audible.
- Los disparos, efectos de impacto, auras y proyectiles se activan en el beat.
- La velocidad orbital de la Biblia y el giro de las hachas se ajustan a tiempos musicales.
- El aura del Ajo, los brillos, el rebote del jugador y los efectos de golpe pulsan con el BPM.
- La capa de visualización recibe el beat real de la canción para que sus escenas no vayan desfasadas.
- Los combos siguen activando **Resonancia +25% de daño** durante 8 beats.

## Lista de contenido y edición

Consulta `LISTA_PERSONAJES_ARMAS_PODERES.txt` (texto plano para Bloc de notas).
Incluye todos los personajes, armas, pasivas, evoluciones, PowerUps, enemigos,
plantillas para añadir contenido y reglas para renombrar sin romper referencias.

## Añadir un personaje

Edita `src/config/characters.js` y añade un objeto nuevo:

```js
{
  id: 'nuevo',
  name: 'Nuevo',
  title: 'El Recién Llegado',
  description: '...',
  spritePath: 'assets/sprites/nuevo.png', // opcional
  startingWeapon: 'whip',
  stats: {
    maxHp: 100,
    moveSpeed: 105,
    might: 1,
    area: 1,
    cooldown: 1,
    amount: 0,
    magnet: 1,
    growth: 1,
  },
  statBars: { Vida: 0.6, Poder: 0.6, Velocidad: 0.6, Suerte: 0.6 },
}
```

El motor genera un sprite procedural para cualquier id que no tenga PNG. Para usar arte propio, coloca el archivo en la ruta indicada. Los marcadores transparentes de 1×1 que vienen por defecto se ignoran automáticamente.

## Añadir armas, pasivas y enemigos

- Armas y pasivas: `src/config/weapons.js`.
- Enemigos, tablas de aparición, jefes y botín: `src/config/enemies.js`.
- Mejoras permanentes: `src/config/powerups.js`.

## Estructura

```text
index.html
style.css
src/
  main.js
  config/
    characters.js
    weapons.js
    enemies.js
    powerups.js
  engine/
    assets.js
    audio.js
    input.js
    pool.js
    renderer.js
    spatialGrid.js
    storage.js
  game/
    Game.js
  rhythm/
    analysisWorker.js
    audioAnalyzer.js
    wavePlan.js
    rhythmRun.js
    VisualizerFX.js
    visualex/
      utils.js
      scenes.js
      demo.js
  ui/
    UI.js
assets/sprites/
```

## Créditos de visualizaciones

Las escenas del overlay provienen de **VisualEX Player — Rhythm Simulation Visualizer** (`D:\VisualEX Player`), adaptadas como capa de efectos del modo ritmo. La lógica de audio y el juego se mantienen independientes del visualizador original.
