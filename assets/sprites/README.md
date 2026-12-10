# Sprites opcionales

Los archivos `.png` de esta carpeta son marcadores transparentes de 1×1 píxel.
El juego los ignora y usa su arte pixel-art procedural.

Para reemplazar un sprite:

1. Conserva el nombre del archivo (por ejemplo `morgana.png`).
2. Guarda tu PNG con fondo transparente.
3. El motor lo detectará al cargar la página y lo usará en lugar del arte procedural.

Los enemigos están en `assets/sprites/enemies/`.

Si quieres añadir un personaje nuevo con su propio sprite, define su `spritePath`
en `src/config/characters.js` y coloca el archivo en esta carpeta o en una
subcarpeta.
