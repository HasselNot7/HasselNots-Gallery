"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface RippleSettings {
  ink1: string;
  ink2: string;
  inkTop: number;
  strength: number;
}

export default function WaterRippleBackground({
  settings: s,
  dark = false,
}: {
  settings: RippleSettings;
  dark?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  // WebGL 管线与模拟缓冲只在挂载时按当时的参数搭建：把调参补进依赖会整条重建，
  // 代价远大于收益，所以经 ref 读取，前台靠刷新生效（与后台提示一致）。
  const sRef = useRef(s);
  useEffect(() => {
    sRef.current = s;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.OrthographicCamera | null = null;
    let clock: THREE.Clock | null = null;
    let waterBuffers: { current: Float32Array; previous: Float32Array };
    let halfBuffer: Uint16Array | null = null;
    let waterTexture: THREE.DataTexture | null = null;
    let useHalfFloat = false;
    let backgroundMaterial: THREE.ShaderMaterial | null = null;
    let planeMesh: THREE.Mesh | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let autoDropsInterval: ReturnType<typeof setInterval> | null = null;
    let rafId = 0;
    let disposed = false;
    const lastMousePosition = { x: -1, y: -1 };
    let mouseThrottleTime = 0;

    const settings = {
      damping: 0.98,
      tension: 0.02,
      rippleStrength: sRef.current.strength,
      mouseIntensity: 0.3,
      clickIntensity: 2.0,
      rippleRadius: window.matchMedia("(max-width: 767px)").matches ? 14 : 20,
      autoDrops: true,
      autoDropInterval: 3000,
      autoDropIntensity: 1.0,
    };

    // 移动端使用等比正方形模拟网格 + 30fps 上限：波纹保持正圆且降低 ~60% CPU 开销与发热
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const BASE_GRID = isMobile ? 260 : 512;
    // 最外圈软吸收层宽度（网格单元）：让传到屏幕边缘的波纹自然衰减，避免硬反射和边缘抖动
    const EDGE_SPONGE = isMobile ? 10 : 14;
    let gridW = BASE_GRID;
    let gridH = BASE_GRID;
    const frameInterval = isMobile ? 1000 / 30 : 0;
    let lastFrameTs = 0;

    function computeGrid(w: number, h: number) {
      const aspect = w / Math.max(h, 1);
      if (aspect >= 1) {
        const gh = BASE_GRID;
        const gw = Math.max(96, Math.min(768, Math.round(gh * aspect)));
        return { gw, gh };
      }
      // 竖屏手机：按真实宽高比分配格数，保证每个网格单元为 1:1 正方形，彻底消除波纹横向压扁变形
      const gw = Math.max(120, Math.min(240, Math.round(BASE_GRID * 0.62)));
      const gh = Math.max(160, Math.min(480, Math.round(gw / Math.max(aspect, 0.35))));
      return { gw, gh };
    }

    function hexToRgb(hex: string): [number, number, number] {
      const h = hex.replace("#", "");
      const v = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
      return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
    }

    const gradientColors = dark
      ? {
          colorA1: [0.051, 0.051, 0.059] as [number, number, number],
          colorA2: [0.068, 0.068, 0.082] as [number, number, number],
          colorB1: [0.165, 0.168, 0.195] as [number, number, number],
          colorB2: [0.11, 0.112, 0.135] as [number, number, number],
        }
      : {
          colorA1: [1.0, 1.0, 1.0] as [number, number, number],
          colorA2: [0.995, 0.994, 0.99] as [number, number, number],
          colorB1: hexToRgb(sRef.current.ink1),
          colorB2: hexToRgb(sRef.current.ink2),
        };

    function createWaterTexture(w: number, h: number) {
      if (useHalfFloat) {
        halfBuffer = new Uint16Array(w * h);
        const tex = new THREE.DataTexture(halfBuffer, w, h, THREE.RedFormat, THREE.HalfFloatType);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.unpackAlignment = 2;
        tex.needsUpdate = true;
        return tex;
      }
      halfBuffer = null;
      const tex = new THREE.DataTexture(waterBuffers.current, w, h, THREE.RedFormat, THREE.FloatType);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      return tex;
    }

    function uploadWaterTexture() {
      if (!waterTexture) return;
      if (useHalfFloat && halfBuffer) {
        const src = waterBuffers.current;
        for (let i = 0; i < src.length; i++) {
          halfBuffer[i] = THREE.DataUtils.toHalfFloat(src[i]);
        }
        waterTexture.image.data = halfBuffer;
      } else {
        waterTexture.image.data = waterBuffers.current;
      }
      waterTexture.needsUpdate = true;
    }

    function addRipple(x: number, y: number, strength = 1.0) {
      const w = container?.clientWidth || window.innerWidth || 1;
      const h = container?.clientHeight || window.innerHeight || 1;
      const { rippleRadius } = settings;
      const normalizedX = x / w;
      const normalizedY = 1.0 - y / h;
      const texX = Math.floor(normalizedX * gridW);
      const texY = Math.floor(normalizedY * gridH);
      const radius = rippleRadius;
      const radiusSquared = radius * radius;
      for (let i = -radius; i <= radius; i++) {
        for (let j = -radius; j <= radius; j++) {
          const distanceSquared = i * i + j * j;
          if (distanceSquared <= radiusSquared) {
            const posX = texX + i;
            const posY = texY + j;
            // 严禁写入边界格（0 与 grid-1），防止双缓冲交替在边缘永动闪烁
            if (posX >= 1 && posX < gridW - 1 && posY >= 1 && posY < gridH - 1) {
              const index = posY * gridW + posX;
              const distance = Math.sqrt(distanceSquared);
              const rippleValue = Math.cos(((distance / radius) * Math.PI) / 2) * strength;
              const next = waterBuffers.previous[index] + rippleValue;
              waterBuffers.previous[index] = Math.max(-1.0, Math.min(1.0, next));
            }
          }
        }
      }
    }

    function updateWaterSimulation() {
      const { current, previous } = waterBuffers;
      const { damping, tension } = settings;
      const safeTension = Math.min(tension, 0.05);
      const maxX = gridW - 1;
      const maxY = gridH - 1;

      for (let i = 1; i < maxY; i++) {
        const edgeY = Math.min(i, maxY - i);
        const rowOffset = i * gridW;
        for (let j = 1; j < maxX; j++) {
          const index = rowOffset + j;
          const top = previous[index - gridW];
          const bottom = previous[index + gridW];
          const left = previous[index - 1];
          const right = previous[index + 1];

          let next = (top + bottom + left + right) * 0.5 - current[index];

          const edgeDist = Math.min(edgeY, j, maxX - j);
          let localDamping = damping;
          if (edgeDist < EDGE_SPONGE) {
            const t = edgeDist / EDGE_SPONGE;
            localDamping = 0.8 + (damping - 0.8) * (t * t);
          }

          next = next * localDamping + previous[index] * (1 - localDamping);
          next += -previous[index] * safeTension;
          current[index] = Math.max(-1.0, Math.min(1.0, next));
        }
      }

      [waterBuffers.current, waterBuffers.previous] = [waterBuffers.previous, waterBuffers.current];
      uploadWaterTexture();
    }

    function tick(now = 0) {
      if (disposed) return;
      if (!document.hidden && !reducedMotion && renderer && scene && camera && clock) {
        if (frameInterval === 0 || now - lastFrameTs >= frameInterval) {
          lastFrameTs = now;
          updateWaterSimulation();
          if (backgroundMaterial) {
            backgroundMaterial.uniforms.time.value += Math.min(clock.getDelta(), 0.1);
          }
          renderer.render(scene, camera);
        }
      } else if (clock) {
        clock.getDelta();
      }
      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    }

    const width = container.clientWidth || window.innerWidth || 1;
    const height = container.clientHeight || window.innerHeight || 1;
    const initialGrid = computeGrid(width, height);
    gridW = initialGrid.gw;
    gridH = initialGrid.gh;

    // 全屏不透明着色器关闭 alpha 与 MSAA：消除高分屏（125%/150% DPR）或奇数尺寸下
    // 四边 1px 透明抗锯齿缝隙导致的边缘闪烁；WebGL 不可用时静默回退静态底色，绝不崩溃整页。
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: "default",
        alpha: false,
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2));
    renderer.setSize(width, height, false);
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.appendChild(canvas);

    // WebGL2 核心规范保证 R16F（HalfFloat）原生支持 LinearFilter；
    // 只有驱动明确支持 OES_texture_float_linear 时才用 R32F，否则切到 R16F 避免纹理不完整闪烁。
    useHalfFloat = !renderer.extensions.has("OES_texture_float_linear");

    scene = new THREE.Scene();
    // 使用 NDC [-1, 1] 正交相机 + 2×2 全屏平面，确保任意视口尺寸/缩放下四边严丝合缝
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    clock = new THREE.Clock();

    waterBuffers = {
      current: new Float32Array(gridW * gridH),
      previous: new Float32Array(gridW * gridH),
    };
    waterTexture = createWaterTexture(gridW, gridH);

    const uniforms = {
      waterTexture: { value: waterTexture },
      rippleStrength: { value: settings.rippleStrength },
      resolution: { value: new THREE.Vector2(width, height) },
      texelSize: { value: new THREE.Vector2(1 / gridW, 1 / gridH) },
      time: { value: 0 },
      uInkTop: { value: sRef.current.inkTop },
      colorA1: { value: new THREE.Vector3(...gradientColors.colorA1) },
      colorA2: { value: new THREE.Vector3(...gradientColors.colorA2) },
      colorB1: { value: new THREE.Vector3(...gradientColors.colorB1) },
      colorB2: { value: new THREE.Vector3(...gradientColors.colorB2) },
    };

    backgroundMaterial = new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D waterTexture;
        uniform float rippleStrength;
        uniform vec2 resolution;
        uniform vec2 texelSize;
        uniform float time;
        uniform float uInkTop;
        uniform vec3 colorA1;
        uniform vec3 colorA2;
        uniform vec3 colorB1;
        uniform vec3 colorB2;
        varying vec2 vUv;

        float S(float a, float b, float t) { return smoothstep(a, b, t); }
        mat2 Rot(float a) {
          float s = sin(a);
          float c = cos(a);
          return mat2(c, -s, s, c);
        }
        float noise(vec2 p) {
          vec2 ip = floor(p);
          vec2 fp = fract(p);
          float a = fract(sin(dot(ip, vec2(12.9898, 78.233))) * 43758.5453);
          float b = fract(sin(dot(ip + vec2(1.0, 0.0), vec2(12.9898, 78.233))) * 43758.5453);
          float c = fract(sin(dot(ip + vec2(0.0, 1.0), vec2(12.9898, 78.233))) * 43758.5453);
          float d = fract(sin(dot(ip + vec2(1.0, 1.0), vec2(12.9898, 78.233))) * 43758.5453);
          fp = fp * fp * (3.0 - 2.0 * fp);
          return mix(mix(a, b, fp.x), mix(c, d, fp.x), fp.y);
        }
        void main() {
          vec2 uvR = clamp(vUv + vec2(texelSize.x, 0.0), 0.0, 1.0);
          vec2 uvL = clamp(vUv - vec2(texelSize.x, 0.0), 0.0, 1.0);
          vec2 uvU = clamp(vUv + vec2(0.0, texelSize.y), 0.0, 1.0);
          vec2 uvD = clamp(vUv - vec2(0.0, texelSize.y), 0.0, 1.0);

          float edgeFade = smoothstep(0.0, 0.04, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
          vec2 rawDist = vec2(
            texture2D(waterTexture, uvR).r - texture2D(waterTexture, uvL).r,
            texture2D(waterTexture, uvU).r - texture2D(waterTexture, uvD).r
          ) * rippleStrength * 3.5 * edgeFade;
          vec2 distortion = clamp(rawDist, vec2(-0.08), vec2(0.08));

          vec2 tuv = vUv + distortion;
          tuv -= 0.5;
          float ratio = resolution.x / max(resolution.y, 1.0);
          // 横屏沿用桌面比例；竖屏手机压缩 X 而不放大 Y，避免 1/ratio > 2 把下半屏墨色拉成死黑
          vec2 shadeUv = ratio >= 1.0
            ? vec2(tuv.x, tuv.y / ratio)
            : vec2(tuv.x * ratio, tuv.y * 0.62);

          vec3 layer1 = mix(colorA1, colorA2, S(-0.3, 0.2, (shadeUv * Rot(radians(-5.0))).x));
          vec3 layer2 = mix(colorB1, colorB2, S(-0.3, 0.2, (shadeUv * Rot(radians(-5.0))).x));
          float inkMask = S(uInkTop, -0.5, shadeUv.y);
          vec3 finalComp = mix(layer1, layer2, inkMask);

          float noiseValue = noise(shadeUv * 20.0 + time * 0.1) * 0.025;
          finalComp += vec3(noiseValue);

          float vignette = 1.0 - smoothstep(0.5, 1.5, length(shadeUv * 1.5));
          finalComp *= mix(0.95, 1.0, vignette);

          gl_FragColor = vec4(clamp(finalComp, 0.0, 1.0), 1.0);
        }
      `,
    });

    const geometry = new THREE.PlaneGeometry(2, 2);
    planeMesh = new THREE.Mesh(geometry, backgroundMaterial);
    scene.add(planeMesh);

    // 同步首帧渲染：避免画布刚挂载时在首个 rAF 之前露出一帧空白底色
    renderer.render(scene, camera);

    const handleMouseMove = (ev: MouseEvent) => {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      const now = performance.now();
      if (now - mouseThrottleTime < 16) return;
      mouseThrottleTime = now;
      if (lastMousePosition.x < 0) {
        lastMousePosition.x = x;
        lastMousePosition.y = y;
        return;
      }
      const dx = x - lastMousePosition.x;
      const dy = y - lastMousePosition.y;
      if (dx * dx + dy * dy > 5) {
        addRipple(x, y, settings.mouseIntensity);
        lastMousePosition.x = x;
        lastMousePosition.y = y;
      }
    };
    const handleClick = (e: MouseEvent) => {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      addRipple(e.clientX - rect.left, e.clientY - rect.top, settings.clickIntensity);
    };
    const handleTouchStart = (e: TouchEvent) => {
      if (!container || e.touches.length === 0) return;
      const rect = container.getBoundingClientRect();
      const t = e.touches[0];
      addRipple(t.clientX - rect.left, t.clientY - rect.top, settings.clickIntensity * 0.65);
    };

    const syncSize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || window.innerWidth || 1;
      const h = container.clientHeight || window.innerHeight || 1;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2));
      renderer.setSize(w, h, false);
      if (backgroundMaterial) backgroundMaterial.uniforms.resolution.value.set(w, h);
      const nextGrid = computeGrid(w, h);
      // 仅当宽高发生实质变化（如横竖屏旋转、窗口大幅缩放）才重建缓冲；
      // 避免手机滚动时地址栏收放或桌面滚动条出现导致的频繁重建与闪屏。
      if (Math.abs(nextGrid.gw - gridW) > 24 || Math.abs(nextGrid.gh - gridH) > 48) {
        gridW = nextGrid.gw;
        gridH = nextGrid.gh;
        waterBuffers = {
          current: new Float32Array(gridW * gridH),
          previous: new Float32Array(gridW * gridH),
        };
        waterTexture?.dispose();
        waterTexture = createWaterTexture(gridW, gridH);
        if (backgroundMaterial) {
          backgroundMaterial.uniforms.waterTexture.value = waterTexture;
          backgroundMaterial.uniforms.texelSize.value.set(1 / gridW, 1 / gridH);
        }
      }
      if (scene && camera) renderer.render(scene, camera);
    };

    resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(container);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleClick);
    window.addEventListener("touchstart", handleTouchStart, { passive: true });

    if (settings.autoDrops) {
      autoDropsInterval = setInterval(() => {
        if (document.hidden || !container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const x = (0.12 + Math.random() * 0.76) * w;
        const y = (0.12 + Math.random() * 0.76) * h;
        addRipple(x, y, settings.autoDropIntensity);
      }, settings.autoDropInterval);
    }

    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleClick);
      window.removeEventListener("touchstart", handleTouchStart);
      if (autoDropsInterval) clearInterval(autoDropsInterval);
      cancelAnimationFrame(rafId);
      planeMesh?.geometry.dispose();
      backgroundMaterial?.dispose();
      waterTexture?.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [dark]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-x-0 top-0 h-[100lvh] md:inset-0 md:h-auto overflow-hidden pointer-events-none"
      aria-hidden="true"
      style={{
        zIndex: 0,
        background: dark
          ? "linear-gradient(to bottom, #101013 35%, #0c0c0e 100%)"
          : "linear-gradient(to bottom, #ffffff 35%, #f3f2ee 100%)",
      }}
    />
  );
}
