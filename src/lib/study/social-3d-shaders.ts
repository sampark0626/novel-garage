import * as THREE from "three";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

export interface AnimatedShaderHandle {
  update: (timeSec: number) => void;
  dispose: () => void;
}

/**
 * Procedural GLSL Hexagonal Energy Shield shader (inspired by cortiz2894/flow-shield-effect & kekkorider/threejs-shield).
 * Features UV-free hexagonal grid distance lines, upward scanning pulse, and pulsing edge rim.
 */
export function createHexBarrierMaterial(
  colorHex = 0xdc2626,
  accentHex = 0xfbbf24,
  baseOpacity = 0.58
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uAccent: { value: new THREE.Color(accentHex) },
      uOpacity: { value: baseOpacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uAccent;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hexDist(vec2 p) {
        p = abs(p);
        float c = dot(p, normalize(vec2(1.0, 1.73205)));
        return max(c, p.x);
      }

      float hexGrid(vec2 p, float scale) {
        p *= scale;
        vec2 r = vec2(1.0, 1.73205);
        vec2 h = r * 0.5;
        vec2 a = mod(p, r) - h;
        vec2 b = mod(p - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        float d = 0.5 - hexDist(gv);
        return smoothstep(0.0, 0.08, d);
      }

      void main() {
        vec2 coord = vec2(vWorldPos.x * 0.35 + vWorldPos.z * 0.35, vWorldPos.y * 0.45);
        float grid = 1.0 - hexGrid(coord + vec2(0.0, -uTime * 0.18), 2.2);

        float scanWave = 0.5 + 0.5 * sin(vWorldPos.y * 2.8 - uTime * 3.4);
        float scanLine = smoothstep(0.86, 1.0, scanWave);

        float edgeV = 1.0 - abs(vUv.y * 2.0 - 1.0);
        float rimGlow = pow(1.0 - clamp(edgeV, 0.0, 1.0), 2.2);

        vec3 col = mix(uColor, uAccent, clamp(grid * 0.65 + scanLine * 0.6, 0.0, 1.0));
        col += uAccent * (rimGlow * 0.75 + scanLine * 0.45);

        float alpha = clamp(
          uOpacity * (0.28 + grid * 0.62 + scanLine * 0.38 + rimGlow * 0.45),
          0.12,
          0.92
        );
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Swirling GLSL Dimensional Portal Vortex shader for Exit Gates (inspired by Three.js FBM portal shaders).
 */
export function createPortalVortexMaterial(
  innerHex = 0x38bdf8,
  outerHex = 0x1e3a5f
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uInnerColor: { value: new THREE.Color(innerHex) },
      uOuterColor: { value: new THREE.Color(outerHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uInnerColor;
      uniform vec3 uOuterColor;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);
        float swirl = sin(angle * 4.0 + r * 9.0 - uTime * 4.2);
        float swirl2 = cos(angle * 3.0 - r * 7.0 + uTime * 3.1);
        float energy = 0.5 + 0.5 * (swirl * 0.65 + swirl2 * 0.35);

        float coreGlow = smoothstep(0.45, 0.0, r);
        float outerFade = smoothstep(1.0, 0.78, r);

        vec3 col = mix(uOuterColor, uInnerColor, clamp(energy * 0.8 + coreGlow * 0.7, 0.0, 1.0));
        col += vec3(0.45, 0.85, 1.0) * coreGlow * 0.85;

        float alpha = outerFade * (0.45 + energy * 0.45 + coreGlow * 0.35);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Animated GLSL Fire shader for stone lanterns and courtyard braziers
 * (inspired by achrefelouafi/HandCastAbilityThreeJS & Housz/ThreeVolumetricFire).
 */
export function createAnimatedFlameMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float heightFactor = smoothstep(0.0, 1.0, vUv.y);
        pos.x += sin(uTime * 7.5 + pos.y * 4.0) * 0.08 * heightFactor;
        pos.z += cos(uTime * 6.2 + pos.x * 5.0) * 0.07 * heightFactor;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        float flicker = 0.5 + 0.5 * sin(uTime * 10.0 + vUv.y * 8.0 + sin(vUv.x * 12.0));
        vec3 hotCore = vec3(1.0, 0.95, 0.55);
        vec3 midFlame = vec3(1.0, 0.48, 0.08);
        vec3 tipCrimson = vec3(0.85, 0.12, 0.05);

        vec3 col = mix(hotCore, midFlame, smoothstep(0.1, 0.55, vUv.y));
        col = mix(col, tipCrimson, smoothstep(0.55, 0.95, vUv.y));
        col *= (1.1 + flicker * 0.45);

        float alpha = smoothstep(1.0, 0.25, vUv.y) * (0.72 + flicker * 0.28);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Animated stylized caustic water surface shader for courtyard ponds.
 */
export function createStylizedWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 6.0;
        float w1 = sin(p.x * 2.1 + uTime * 2.2) * cos(p.y * 2.4 - uTime * 1.8);
        float w2 = sin((p.x + p.y) * 3.1 - uTime * 2.6);
        float caustic = smoothstep(0.35, 0.92, 0.5 + 0.35 * w1 + 0.25 * w2);

        vec3 deepWater = vec3(0.06, 0.28, 0.45);
        vec3 shallowTeal = vec3(0.12, 0.58, 0.72);
        vec3 foam = vec3(0.82, 0.96, 1.0);

        vec3 col = mix(deepWater, shallowTeal, 0.5 + 0.3 * w1);
        col = mix(col, foam, caustic * 0.65);

        gl_FragColor = vec4(col, 0.92);
      }
    `,
    transparent: true,
  });
}

/**
 * Generates a soft radial halo sprite texture so ambient particles glow smoothly
 * instead of rendering as flat squares.
 */
export function createSoftParticleTexture(colorHex = "#fef3c7"): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.35, colorHex);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft dark-to-transparent radial contact shadow texture placed under characters.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, "rgba(15, 23, 42, 0.52)");
  grad.addColorStop(0.55, "rgba(15, 23, 42, 0.24)");
  grad.addColorStop(1, "rgba(15, 23, 42, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Single-draw-call GPU Instanced Stylized Grass System with custom wind shader
 * (inspired by cortiz2894/stylized-components & achrefelouafi/GrassSystemThreeJS).
 * Places ~1,100 grass blades cleanly along courtyard borders and corner garden beds
 * without overlapping walkways or interactive nodes.
 */
export function createInstancedGrassField(caseId: string): {
  mesh: THREE.InstancedMesh;
  material: THREE.ShaderMaterial;
  dispose: () => void;
} {
  // Build tapered 3-segment single grass blade geometry
  const positions = new Float32Array([
    -0.06, 0.0, 0.0,
     0.06, 0.0, 0.0,
    -0.04, 0.28, 0.02,
     0.04, 0.28, 0.02,
     0.0,  0.62, 0.05,
  ]);
  const uvs = new Float32Array([
    0, 0,
    1, 0,
    0.15, 0.5,
    0.85, 0.5,
    0.5, 1,
  ]);
  const indices = [0, 1, 2, 1, 3, 2, 2, 3, 4];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const isWinterish = caseId === "case-03" || caseId === "case-09";
  const baseCol = isWinterish ? 0x264638 : 0x2d5a3c;
  const tipCol = isWinterish ? 0x6b9078 : 0x6fa85e;

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseCol) },
      uTipColor: { value: new THREE.Color(tipCol) },
    },
    vertexShader: `
      uniform float uTime;
      varying float vHeight;
      void main() {
        vHeight = uv.y;
        vec3 localPos = position;
        vec4 worldBase = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #endif
        float wind = sin(uTime * 2.2 + worldBase.x * 0.35 + worldBase.z * 0.28) * 0.16;
        float gust = cos(uTime * 3.4 - worldBase.x * 0.22) * 0.07;
        localPos.x += (wind + gust) * (vHeight * vHeight);
        localPos.z += (wind * 0.55) * (vHeight * vHeight);

        vec4 mvPosition = vec4(localPos, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uBaseColor;
      uniform vec3 uTipColor;
      varying float vHeight;
      void main() {
        vec3 col = mix(uBaseColor, uTipColor, smoothstep(0.0, 1.0, vHeight));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });

  // Curate deterministic tufts along courtyard edges & open corners (away from roads z=[-3..3] & x=[-30,-9.5,9.5,26,40.5])
  const coords: Array<{ x: number; z: number; rot: number; scale: number }> = [];
  const bands = [
    { zMin: -23.0, zMax: -16.8 },
    { zMin: 16.8, zMax: 23.0 },
  ];
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (const b of bands) {
    for (let i = 0; i < 480; i++) {
      const x = -46.5 + nextRand() * 93.0;
      const z = b.zMin + nextRand() * (b.zMax - b.zMin);
      coords.push({
        x,
        z,
        rot: nextRand() * Math.PI,
        scale: 0.8 + nextRand() * 0.85,
      });
    }
  }
  // West & East border grass strips
  [-47.5, 47.5].forEach((sideX) => {
    for (let i = 0; i < 70; i++) {
      const x = sideX + (nextRand() - 0.5) * 2.2;
      const z = -22 + nextRand() * 44;
      if (Math.abs(z) < 4.5) continue;
      coords.push({
        x,
        z,
        rot: nextRand() * Math.PI,
        scale: 0.75 + nextRand() * 0.8,
      });
    }
  });

  const mesh = new THREE.InstancedMesh(geo, material, coords.length);
  const dummy = new THREE.Object3D();
  coords.forEach((c, idx) => {
    dummy.position.set(c.x, 0.02, c.z);
    dummy.rotation.set(0, c.rot, 0);
    dummy.scale.set(c.scale, c.scale, c.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(idx, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;

  return {
    mesh,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

/**
 * Floating 3D RPG world feedback sprite ("+15 RP!", "관문 돌파!", "개체 정화!", "구조 완료!")
 */
export function createFloatingWorldPopupSprite(
  text: string,
  bgHex = "#0f766e"
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = bgHex;
  ctx.strokeStyle = "#fde68a";
  ctx.lineWidth = 4;
  const r = 22;
  ctx.beginPath();
  ctx.moveTo(r + 16, 16);
  ctx.lineTo(canvas.width - r - 16, 16);
  ctx.quadraticCurveTo(canvas.width - 16, 16, canvas.width - 16, r + 16);
  ctx.lineTo(canvas.width - 16, 80 - r);
  ctx.quadraticCurveTo(canvas.width - 16, 80, canvas.width - r - 16, 80);
  ctx.lineTo(r + 16, 80);
  ctx.quadraticCurveTo(16, 80, 16, 80 - r);
  ctx.lineTo(16, r + 16);
  ctx.quadraticCurveTo(16, 16, r + 16, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 28px 'Noto Sans KR', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.8, 0.95, 1);
  return sprite;
}

/**
 * Volumetric Sunbeam / God-Ray cone shaft material descending across HD-2D courtyards.
 */
export function createGodRayMaterial(colorHex = 0xfffbeb): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float edge = pow(abs(dot(vNormalView, vViewDir)), 1.6);
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float shimmer = 0.8 + 0.2 * sin(uTime * 1.4 + vUv.x * 8.0);
        float alpha = edge * verticalFade * shimmer * 0.14;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Glowing Zone 2 Boss Crimson Ink Shockwave Ring shader.
 */
export function createShockwaveRingMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color(0xef4444) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float ring = smoothstep(0.68, 0.88, r) * smoothstep(1.0, 0.9, r);
        float fade = (1.0 - uProgress);
        gl_FragColor = vec4(uColor * 1.6, ring * fade * 0.78);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Octopath-inspired HD-2D Tilt-Shift Depth Softness + Subtle Warm Vignette Post-Process Pass.
 * Keeps the central 65% gameplay strip razor sharp while softly feathering top/bottom edges.
 */
export function createCinematicTiltShiftPass(): ShaderPass {
  const shader = {
    uniforms: {
      tDiffuse: { value: null },
      uVignette: { value: 0.28 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uVignette;
      varying vec2 vUv;

      void main() {
        float distFromCenterY = abs(vUv.y - 0.48);
        float blurAmount = smoothstep(0.24, 0.52, distFromCenterY) * 0.0028;

        vec4 base = texture2D(tDiffuse, vUv);
        vec4 s1 = texture2D(tDiffuse, vUv + vec2(blurAmount, blurAmount));
        vec4 s2 = texture2D(tDiffuse, vUv + vec2(-blurAmount, blurAmount));
        vec4 s3 = texture2D(tDiffuse, vUv + vec2(blurAmount, -blurAmount));
        vec4 s4 = texture2D(tDiffuse, vUv + vec2(-blurAmount, -blurAmount));

        vec4 col = mix(base, (base + s1 + s2 + s3 + s4) * 0.2, smoothstep(0.24, 0.52, distFromCenterY));

        // Gentle atmospheric edge vignette
        vec2 vigUv = (vUv - 0.5) * 1.45;
        float vig = smoothstep(0.35, 1.15, dot(vigUv, vigUv));
        col.rgb *= (1.0 - vig * uVignette);

        gl_FragColor = col;
      }
    `,
  };
  return new ShaderPass(shader);
}
