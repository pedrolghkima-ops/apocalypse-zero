# APOCALYPSE ZERO

Videojuego de mundo abierto hecho con Three.js, JavaScript, HTML y CSS.
Pensado para jugarse y desarrollarse desde Android.

## Cómo abrirlo

Se necesita conexión a internet (Three.js se carga desde CDN).

1. Sube la carpeta a un hosting estático (por ejemplo GitHub Pages).
2. Abre la URL en Chrome para Android.
3. Elige calidad y FPS, y pulsa JUGAR.

Para pruebas en PC: WASD para moverse, Shift para correr, arrastrar el ratón para mirar (en la mitad derecha).

## Estructura

- `index.html`: menú y HUD.
- `css/style.css`: estilos.
- `js/main.js`: arranque, renderer, bucle, input.
- `js/quality.js`: presets gráficos y límites de FPS.
- `js/terrain.js`: terreno procedural por chunks.
- `js/player.js`: movimiento del personaje y cámara.
- `PROJECT_STATUS.md`: estado real del proyecto.

Ver `PROJECT_STATUS.md` para lo implementado, lo pendiente y lo no probado.
