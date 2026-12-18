// Presets gráficos y límites de FPS.
// Los FPS que se ofrecen se filtran según lo que el dispositivo realmente mide.

export const FPS_OPTIONS = [15, 30, 60, 90, 120, 144, 240];

export const PRESETS = {
  BAJO:     { pixelRatio: 0.5,  shadows: false, chunkRadius: 2, viewDistance: 300, grass: false },
  SUAVE:    { pixelRatio: 0.65, shadows: false, chunkRadius: 2, viewDistance: 400, grass: false },
  ESTANDAR: { pixelRatio: 0.8,  shadows: true,  chunkRadius: 3, viewDistance: 600, grass: true  },
  ALTO:     { pixelRatio: 1.0,  shadows: true,  chunkRadius: 4, viewDistance: 900, grass: true  },
  MAXIMO:   { pixelRatio: 1.5,  shadows: true,  chunkRadius: 5, viewDistance: 1200, grass: true },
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
