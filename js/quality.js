// Presets gráficos y límites de FPS.
// Los FPS que se ofrecen se filtran según lo que el dispositivo realmente mide.

export const FPS_OPTIONS = [15, 30, 60, 90, 120, 144, 240];

// texSize: resolución de las texturas del suelo (1K = 1024, 2K = 2048).
// 2K ocupa mucha memoria: solo en MÁXIMO, y en el Blade A54 conviene probarlo antes.
export const PRESETS = {
  BAJO:     { pixelRatio: 0.5,  shadows: false, chunkRadius: 2, viewDistance: 300,  grass: false, texSize: 256,  terrainSegments: 12 },
  SUAVE:    { pixelRatio: 0.65, shadows: false, chunkRadius: 2, viewDistance: 400,  grass: false, texSize: 512,  terrainSegments: 16 },
  ESTANDAR: { pixelRatio: 0.8,  shadows: true,  chunkRadius: 3, viewDistance: 600,  grass: true,  texSize: 1024, terrainSegments: 24 },
  ALTO:     { pixelRatio: 1.0,  shadows: true,  chunkRadius: 4, viewDistance: 900,  grass: true,  texSize: 1024, terrainSegments: 32 },
  MAXIMO:   { pixelRatio: 1.5,  shadows: true,  chunkRadius: 5, viewDistance: 1200, grass: true,  texSize: 2048, terrainSegments: 40 },
};

// Mide la frecuencia de refresco de la pantalla durante ~1 segundo.
export function measureRefreshRate() {
  return new Promise((resolve) => {
    let frames = 0;
    const start = performance.now();
    function tick(now) {
      frames++;
      if (now - start < 1000) {
        requestAnimationFrame(tick);
      } else {
        resolve(Math.round((frames * 1000) / (now - start)));
      }
    }
    requestAnimationFrame(tick);
  });
}

// Solo se ofrecen FPS que no superen el refresco medido (con tolerancia de 5 Hz).
export function supportedFpsOptions(detectedHz) {
  return FPS_OPTIONS.filter((f) => f <= detectedHz + 5);
}
