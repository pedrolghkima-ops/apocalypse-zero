# APOCALYPSE ZERO — Estado del proyecto

Última actualización: 2026-12-17

## Fase actual: 1 — base jugable

### Implementado (escrito, sin probar en dispositivo)
- Página principal `index.html` con menú, selector de calidad y selector de FPS.
- Detección de la frecuencia de refresco de la pantalla; solo se ofrecen FPS 15–240 que no la superen.
- Presets de calidad BAJO, SUAVE, ESTÁNDAR, ALTO y MÁXIMO (`js/quality.js`).
- Terreno procedural por chunks de 64 m, con semilla fija y colores por altura (`js/terrain.js`).
- Límites del mundo: cuadrado de ~31.6 km de lado (≈1000 km²). Solo se generan chunks cercanos.
- Descarga automática de chunks lejanos para limitar memoria.
- Personaje en tercera persona con joystick táctil, mirada por arrastre y botón de correr (`js/player.js`).
- Controles de teclado WASD + Shift para pruebas en PC.
- Bucle con límite de FPS.

### Probado
- Nada todavía. Ninguna de las funciones anteriores se ha ejecutado en un ZTE Blade A54 ni en otro dispositivo.

### Pendiente (fases siguientes)
- Catálogo de 2610 elementos (datos estructurados). Ningún modelo 3D existe todavía.
- Materiales PBR (albedo, normal, roughness, etc.). Actualmente solo hay colores por vértice.
- Animaciones de personaje, zombies, vehículos y entorno.
- Sistema de zombies, supervivencia, física y colisiones.
- Ciudades, carreteras, edificios, ríos y lagos. El terreno es solo ruido de altura.
- Sonido, interfaz completa (lobby, tienda, clanes, etc.) y pruebas automáticas.
- Vegetación, oclusión y LOD.

### Bloqueado
- **Repositorio de GitHub:** no se pudo crear `apocalypse-zero` desde el conector (error 403, la integración no tiene permiso para crear repositorios). Hace falta crear el repositorio vacío o dar permiso a Claude.

### Errores encontrados
- Ninguno probado todavía.

### Recursos faltantes
- Modelos 3D, texturas y audio: no existen todavía.
- Three.js se carga desde CDN (jsDelivr). Sin internet no arranca.

### Limitaciones del dispositivo (previstas)
- El ZTE Blade A54 es un dispositivo de gama media. Los presets ALTO y MÁXIMO pueden bajar FPS; hay que medirlo.
- El mundo de 1000 km² no se carga completo; solo el radio de chunks según calidad.
