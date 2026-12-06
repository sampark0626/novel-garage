import * as THREE from "three";

export interface ProceduralPbrTextures {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates procedural Korean granite flagstone (박석) albedo, bump, and roughness textures.
 * Inspired by PBR micro-surface realism patterns in Threejs-realistic-rendering.
 */
export function createStoneCourtyardTextures(
  baseHex: string,
  repeatX = 12,
  repeatY = 7
): ProceduralPbrTextures {
  const size = 256;
  const albedoCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  albedoCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  albedoCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const actx = albedoCanvas.getContext("2d")!;
  const bctx = bumpCanvas.getContext("2d")!;
  const rctx = roughCanvas.getContext("2d")!;

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, size, size);

  bctx.fillStyle = "#c8c8c8";
  bctx.fillRect(0, 0, size, size);

  rctx.fillStyle = "#d8d8d8";
  rctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 1 ? cellW * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const sx = col * cellW + offset;
      const sy = row * cellH;
      const shadeSeed = ((row * 31 + col * 17) & 15) - 7;

      actx.fillStyle =
        shadeSeed > 0 ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)";
      actx.fillRect(sx + 3, sy + 3, cellW - 6, cellH - 6);

      // Grout seams
      actx.strokeStyle = "rgba(41,37,36,0.22)";
      actx.lineWidth = 3;
      actx.strokeRect(sx + 1.5, sy + 1.5, cellW - 3, cellH - 3);

      bctx.strokeStyle = "#484848";
      bctx.lineWidth = 4;
      bctx.strokeRect(sx + 1.5, sy + 1.5, cellW - 3, cellH - 3);

      rctx.fillStyle = shadeSeed > 2 ? "#b8b8b8" : "#e5e5e5";
      rctx.fillRect(sx + 4, sy + 4, cellW - 8, cellH - 8);
    }
  }

  // Granite mineral speckle
  for (let i = 0; i < 650; i++) {
    const px = (i * 73) % size;
    const py = (i * 137) % size;
    const dark = i % 3 === 0;
    actx.fillStyle = dark ? "rgba(28,25,23,0.1)" : "rgba(255,251,235,0.12)";
    actx.fillRect(px, py, 2, 2);
    bctx.fillStyle = dark ? "#909090" : "#e2e2e2";
    bctx.fillRect(px, py, 2, 2);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates procedural Korean palace/fortress stone & timber wall textures.
 */
export function createHanokWallTextures(
  repeatX = 10,
  repeatY = 1
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; dispose: () => void } {
  const size = 256;
  const albedo = document.createElement("canvas");
  const bump = document.createElement("canvas");
  albedo.width = bump.width = size;
  albedo.height = bump.height = size;

  const actx = albedo.getContext("2d")!;
  const bctx = bump.getContext("2d")!;

  actx.fillStyle = "#d6d3d1";
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#c0c0c0";
  bctx.fillRect(0, 0, size, size);

  const brickRows = 8;
  const brickCols = 4;
  const bw = size / brickCols;
  const bh = size / brickRows;

  for (let r = 0; r < brickRows; r++) {
    const off = r % 2 === 1 ? bw * 0.5 : 0;
    for (let c = -1; c <= brickCols; c++) {
      const x = c * bw + off;
      const y = r * bh;
      const tone = ((r * 19 + c * 29) % 14) - 7;
      actx.fillStyle =
        tone > 0 ? "rgba(255,255,255,0.08)" : "rgba(68,64,60,0.09)";
      actx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      actx.strokeStyle = "rgba(87,83,78,0.34)";
      actx.lineWidth = 2;
      actx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);

      bctx.strokeStyle = "#404040";
      bctx.lineWidth = 3;
      bctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
    }
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates an uncanny glowing radial seal & ghostly calligraphy veil texture
 * for the 3D anomaly entity aura and soft spectral alpha mask.
 */
export function createEerieBossTextures(accentHex: string): {
  sigilMap: THREE.CanvasTexture;
  veilAlphaMap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const size = 512;
  const sigilCanvas = document.createElement("canvas");
  sigilCanvas.width = sigilCanvas.height = size;
  const ctx = sigilCanvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Radial ghostly aura
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 250);
  grad.addColorStop(0, "rgba(220, 38, 38, 0.35)");
  grad.addColorStop(0.55, "rgba(127, 29, 29, 0.52)");
  grad.addColorStop(0.85, "rgba(15, 23, 42, 0.25)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 250, 0, Math.PI * 2);
  ctx.fill();

  // Concentric fractured ritual rings
  ctx.strokeStyle = "#f87171";
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 10, 6, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, 212, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.setLineDash([28, 14]);
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Eerie outward jagged ink spikes
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24;
    const r0 = 185;
    const r1 = i % 2 === 0 ? 245 : 220;
    ctx.strokeStyle =
      i % 2 === 0 ? "rgba(248, 113, 113, 0.85)" : "rgba(251, 191, 36, 0.65)";
    ctx.lineWidth = i % 2 === 0 ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(
      cx + Math.cos(a + 0.05) * r1,
      cy + Math.sin(a + 0.05) * r1
    );
    ctx.stroke();
  }

  // Three stylized spectral eye markings on the outer rim
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / 3;
    const ex = cx + Math.cos(a) * 195;
    const ey = cy + Math.sin(a) * 195;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#fca5a5";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const sigilMap = new THREE.CanvasTexture(sigilCanvas);
  sigilMap.colorSpace = THREE.SRGBColorSpace;

  // Radial vignette alpha mask so the entity portrait blends eerily into the vortex
  const alphaCanvas = document.createElement("canvas");
  alphaCanvas.width = alphaCanvas.height = 256;
  const actx = alphaCanvas.getContext("2d")!;
  const aGrad = actx.createRadialGradient(128, 128, 32, 128, 128, 126);
  aGrad.addColorStop(0, "#ffffff");
  aGrad.addColorStop(0.68, "#e5e5e5");
  aGrad.addColorStop(0.92, "#404040");
  aGrad.addColorStop(1, "#000000");
  actx.fillStyle = aGrad;
  actx.fillRect(0, 0, 256, 256);

  const veilAlphaMap = new THREE.CanvasTexture(alphaCanvas);

  return {
    sigilMap,
    veilAlphaMap,
    dispose: () => {
      sigilMap.dispose();
      veilAlphaMap.dispose();
    },
  };
}

/**
 * Swirling dark ink rift floor decal beneath the boss anomaly entity.
 */
export function createFloorVortexTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  const baseGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 240);
  baseGrad.addColorStop(0, "rgba(12, 10, 16, 0.92)");
  baseGrad.addColorStop(0.45, "rgba(127, 29, 29, 0.55)");
  baseGrad.addColorStop(0.78, "rgba(28, 25, 23, 0.25)");
  baseGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.fill();

  // Cracked radial fractures glowing crimson
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12 + 0.15;
    ctx.strokeStyle =
      i % 2 === 0 ? "rgba(239, 68, 68, 0.85)" : "rgba(245, 158, 11, 0.55)";
    ctx.lineWidth = i % 2 === 0 ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
    ctx.lineTo(
      cx + Math.cos(a + 0.12) * 115,
      cy + Math.sin(a + 0.12) * 115
    );
    ctx.lineTo(cx + Math.cos(a - 0.08) * 215, cy + Math.sin(a - 0.08) * 215);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
