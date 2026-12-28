import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type SpatialMode = 'card' | 'prism' | 'crt' | 'orbit' | 'cube';
export type SpatialShader =
  | 'natural'
  | 'holo'
  | 'cyber'
  | 'bloom'
  | 'noir'
  | 'golden'
  | 'fisheye'
  | 'kaleido';

interface SpatialStage3DProps {
  videoElement?: HTMLVideoElement | null;
  videoActive?: boolean;
  imageUrls?: string[];
  ghostUrl?: string | null;
  mode?: SpatialMode;
  shader?: SpatialShader;
  mirrored?: boolean;
  autoSpin?: boolean;
  interactive?: boolean;
  className?: string;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

const SHADER_INDEX: Record<SpatialShader, number> = {
  natural: 0,
  holo: 1,
  cyber: 2,
  bloom: 3,
  noir: 4,
  golden: 5,
  fisheye: 6,
  kaleido: 7,
};

const VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  uniform float uCurve;

  void main() {
    vUv = uv;
    vec3 pos = position;
    if (uCurve > 0.01) {
      float dist = pos.x * 0.45;
      pos.z -= (dist * dist) * uCurve;
    }
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTex;
  uniform sampler2D uGhostTex;
  uniform float uHasGhost;
  uniform float uTime;
  uniform int uShaderMode;
  uniform float uMirror;
  uniform float uHasTex;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;

  void main() {
    vec2 uv = vUv;
    if (uMirror > 0.5) {
      uv.x = 1.0 - uv.x;
    }

    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), 2.5);

    if (uHasTex < 0.5) {
      vec3 fallback = mix(vec3(0.08, 0.09, 0.14), vec3(0.16, 0.25, 0.35), uv.y);
      fallback += fresnel * vec3(0.2, 0.85, 0.95) * 0.6;
      gl_FragColor = vec4(fallback, 1.0);
      return;
    }

    // Optical UV warping for Fisheye (6) and Kaleidoscope (7)
    vec2 sampleUv = uv;
    float edgeMask = 1.0;
    if (uShaderMode == 6) {
      vec2 p = uv * 2.0 - 1.0;
      float r = length(p);
      float theta = atan(p.y, p.x);
      float rr = pow(r, 1.45);
      sampleUv = 0.5 + 0.5 * vec2(cos(theta), sin(theta)) * rr;
      edgeMask = smoothstep(1.05, 0.92, r);
    } else if (uShaderMode == 7) {
      vec2 p = uv - 0.5;
      float r = length(p);
      float a = atan(p.y, p.x);
      float seg = 6.2831853 / 6.0;
      a = mod(a, seg);
      a = abs(a - seg * 0.5);
      sampleUv = clamp(0.5 + vec2(cos(a), sin(a)) * r, 0.0, 1.0);
    }

    vec4 tex = texture2D(uTex, clamp(sampleUv, 0.0, 1.0));
    vec3 col = tex.rgb * edgeMask;

    if (uShaderMode == 1) {
      // Hologram Prism: chromatic edge + iridescent shimmer
      float shift = 0.008 * sin(uTime * 1.6 + uv.y * 6.0);
      float r = texture2D(uTex, clamp(uv + vec2(shift, 0.0), 0.0, 1.0)).r;
      float b = texture2D(uTex, clamp(uv - vec2(shift, 0.0), 0.0, 1.0)).b;
      col = vec3(r, col.g, b);
      vec3 holo = 0.5 + 0.5 * cos(uTime * 1.5 + uv.xyx * 3.5 + vec3(0.0, 2.0, 4.0));
      col = mix(col, holo, 0.16 + fresnel * 0.45);
    } else if (uShaderMode == 2) {
      // Cyber CRT: scanlines + RGB split + cyan/magenta pop
      float split = 0.007;
      float r = texture2D(uTex, clamp(uv + vec2(split, 0.0), 0.0, 1.0)).r;
      float b = texture2D(uTex, clamp(uv - vec2(split, 0.0), 0.0, 1.0)).b;
      col = vec3(r, col.g * 1.05, b * 1.12);
      float scan = sin(uv.y * 280.0 + uTime * 4.0) * 0.055;
      col -= scan;
      col += fresnel * vec3(0.13, 0.83, 0.93) * 0.35;
    } else if (uShaderMode == 3) {
      // Dreamy Bloom: soft pastel lift + radiant highlights
      col = pow(col, vec3(0.92));
      col = mix(col, vec3(1.0, 0.92, 0.96), 0.1);
      col += fresnel * vec3(0.98, 0.78, 0.92) * 0.3;
    } else if (uShaderMode == 4) {
      // Noir Silver: crisp B&W + subtle grain
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      lum = smoothstep(0.06, 0.94, lum);
      float grain = (fract(sin(dot(uv * (uTime + 1.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.05;
      col = vec3(lum + grain);
    } else if (uShaderMode == 5) {
      // Golden Aura: warm amber + soft sun leak
      col.r = min(1.0, col.r * 1.12 + 0.04);
      col.g = min(1.0, col.g * 1.04 + 0.02);
      col.b *= 0.88;
      float leak = smoothstep(0.9, 0.1, length(uv - vec2(0.85, 0.18)));
      col += vec3(1.0, 0.68, 0.25) * leak * 0.22;
    } else if (uShaderMode == 6) {
      // Fisheye subtle barrel vignette + glass rim
      col += fresnel * vec3(0.2, 0.85, 0.95) * 0.22 * edgeMask;
    } else if (uShaderMode == 7) {
      // Kaleidoscope subtle prism sheen
      col += fresnel * vec3(0.85, 0.55, 1.0) * 0.28;
    } else {
      // Natural Spatial: subtle glass edge highlight
      col += fresnel * vec3(0.5, 0.85, 1.0) * 0.15;
    }

    // Real-time Double Exposure ghost blend (for composing Shot #2 over Shot #1)
    if (uHasGhost > 0.5) {
      vec3 ghostCol = texture2D(uGhostTex, vUv).rgb;
      col = mix(col, max(col, ghostCol * 0.95), 0.48);
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const SpatialStage3D: React.FC<SpatialStage3DProps> = ({
  videoElement = null,
  videoActive = false,
  imageUrls = [],
  ghostUrl = null,
  mode = 'card',
  shader = 'natural',
  mirrored = false,
  autoSpin = false,
  interactive = true,
  className = '',
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const shaderRef = useRef<SpatialShader>(shader);
  const modeRef = useRef<SpatialMode>(mode);
  const autoSpinRef = useRef<boolean>(autoSpin);
  const mirroredRef = useRef<boolean>(mirrored);

  shaderRef.current = shader;
  modeRef.current = mode;
  autoSpinRef.current = autoSpin;
  mirroredRef.current = mirrored;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, mode === 'cube' ? 5.2 : 4.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    onCanvasReady?.(renderer.domElement);

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);
    const blushLight = new THREE.PointLight(0xf9a8d4, 2.0, 18);
    blushLight.position.set(-3, 2.5, 4);
    scene.add(blushLight);
    const butterLight = new THREE.PointLight(0xfde68a, 1.8, 18);
    butterLight.position.set(3, -2, 3.5);
    scene.add(butterLight);

    // Root 3D group for tilt/spin
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Video or Image Texture setup
    let videoTex: THREE.VideoTexture | null = null;
    const loadedTextures: THREE.Texture[] = [];

    if (videoElement && videoActive) {
      videoTex = new THREE.VideoTexture(videoElement);
      videoTex.minFilter = THREE.LinearFilter;
      videoTex.magFilter = THREE.LinearFilter;
      videoTex.colorSpace = THREE.SRGBColorSpace;
    } else if (imageUrls.length > 0) {
      const loader = new THREE.TextureLoader();
      imageUrls.forEach((url) => {
        const t = loader.load(url);
        t.colorSpace = THREE.SRGBColorSpace;
        loadedTextures.push(t);
      });
    }

    const primaryTex = videoTex || loadedTextures[0] || null;

    let ghostTex: THREE.Texture | null = null;
    if (ghostUrl) {
      const loader = new THREE.TextureLoader();
      ghostTex = loader.load(ghostUrl);
      ghostTex.colorSpace = THREE.SRGBColorSpace;
      loadedTextures.push(ghostTex);
    }

    const createShaderMat = (tex: THREE.Texture | null, curve: number) =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTex: { value: tex },
          uGhostTex: { value: ghostTex },
          uHasGhost: { value: ghostTex ? 1.0 : 0.0 },
          uTime: { value: 0 },
          uShaderMode: { value: SHADER_INDEX[shaderRef.current] },
          uMirror: { value: mirroredRef.current ? 1.0 : 0.0 },
          uHasTex: { value: tex ? 1.0 : 0.0 },
          uCurve: { value: curve },
        },
        side: THREE.DoubleSide,
      });

    const materialsToUpdate: THREE.ShaderMaterial[] = [];
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const otherMaterialsToDispose: THREE.Material[] = [];

    // Build 3D Geometry based on mode
    if (mode === 'cube') {
      const boxGeo = new THREE.BoxGeometry(2.2, 2.2, 2.2);
      geometriesToDispose.push(boxGeo);
      const faceMats: THREE.ShaderMaterial[] = [];
      for (let i = 0; i < 6; i++) {
        const tex = videoTex || loadedTextures[i % Math.max(1, loadedTextures.length)] || primaryTex;
        const m = createShaderMat(tex, 0.0);
        materialsToUpdate.push(m);
        faceMats.push(m);
      }
      const cube = new THREE.Mesh(boxGeo, faceMats);
      stageGroup.add(cube);

      // Sleek wireframe edge glow
      const edgesGeo = new THREE.EdgesGeometry(boxGeo);
      const edgesMat = new THREE.LineBasicMaterial({ color: 0xf9a8d4, transparent: true, opacity: 0.55 });
      geometriesToDispose.push(edgesGeo);
      otherMaterialsToDispose.push(edgesMat);
      cube.add(new THREE.LineSegments(edgesGeo, edgesMat));
    } else {
      const isCRT = mode === 'crt';
      const planeW = 3.2;
      const planeH = 2.4;
      const segs = isCRT ? 32 : 1;
      const planeGeo = new THREE.PlaneGeometry(planeW, planeH, segs, segs);
      geometriesToDispose.push(planeGeo);

      const frontMat = createShaderMat(primaryTex, isCRT ? 0.45 : 0.0);
      materialsToUpdate.push(frontMat);
      const frontMesh = new THREE.Mesh(planeGeo, frontMat);
      stageGroup.add(frontMesh);

      // Glass / Metallic backing frame
      const frameGeo = new THREE.BoxGeometry(planeW + 0.14, planeH + 0.14, 0.08);
      const frameMat = new THREE.MeshStandardMaterial({
        color: mode === 'prism' ? 0xf9a8d4 : 0xf8efe6,
        metalness: 0.8,
        roughness: 0.2,
        transparent: mode === 'prism',
        opacity: mode === 'prism' ? 0.35 : 0.95,
      });
      geometriesToDispose.push(frameGeo);
      otherMaterialsToDispose.push(frameMat);
      const frameMesh = new THREE.Mesh(frameGeo, frameMat);
      frameMesh.position.z = isCRT ? -0.22 : -0.05;
      stageGroup.add(frameMesh);

      if (mode === 'prism' || mode === 'orbit') {
        const ringGeo = new THREE.TorusGeometry(2.35, 0.018, 16, 96);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xf9a8d4,
          transparent: true,
          opacity: 0.55,
        });
        geometriesToDispose.push(ringGeo);
        otherMaterialsToDispose.push(ringMat);
        const ring1 = new THREE.Mesh(ringGeo, ringMat);
        ring1.rotation.x = Math.PI * 0.38;
        ring1.rotation.y = Math.PI * 0.15;
        stageGroup.add(ring1);

        if (mode === 'orbit') {
          const ring2Mat = new THREE.MeshBasicMaterial({
            color: 0xfde68a,
            transparent: true,
            opacity: 0.5,
          });
          otherMaterialsToDispose.push(ring2Mat);
          const ring2 = new THREE.Mesh(ringGeo, ring2Mat);
          ring2.rotation.x = -Math.PI * 0.32;
          ring2.rotation.y = -Math.PI * 0.22;
          stageGroup.add(ring2);
        }
      }
    }

    // Floating 3D Ambient Particles
    const particleCount = 90;
    const pGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xfbcfe8,
      size: 0.045,
      transparent: true,
      opacity: 0.65,
    });
    geometriesToDispose.push(pGeo);
    otherMaterialsToDispose.push(pMat);
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Interactive pointer tilt + drag rotation
    let targetRotX = 0;
    let targetRotY = 0;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        targetRotY += dx * 0.01;
        targetRotX += dy * 0.01;
      } else {
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        targetRotY = nx * 0.28;
        targetRotX = ny * 0.2;
      }
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    // ResizeObserver for crisp responsiveness
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      materialsToUpdate.forEach((m) => {
        m.uniforms.uTime.value = t;
        m.uniforms.uShaderMode.value = SHADER_INDEX[shaderRef.current];
        m.uniforms.uMirror.value = mirroredRef.current ? 1.0 : 0.0;
      });

      if (autoSpinRef.current && !isDragging) {
        if (modeRef.current === 'cube') {
          stageGroup.rotation.y = t * 0.65;
          stageGroup.rotation.x = Math.sin(t * 0.5) * 0.28;
        } else {
          stageGroup.rotation.y = Math.sin(t * 0.85) * 0.34;
          stageGroup.rotation.x = Math.cos(t * 0.6) * 0.14;
        }
      } else {
        stageGroup.rotation.y += (targetRotY - stageGroup.rotation.y) * 0.08;
        stageGroup.rotation.x += (targetRotX - stageGroup.rotation.x) * 0.08;
      }

      stageGroup.position.y = Math.sin(t * 1.4) * 0.06;
      particles.rotation.y = t * 0.04;
      particles.rotation.x = Math.sin(t * 0.2) * 0.05;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      if (videoTex) videoTex.dispose();
      loadedTextures.forEach((t) => t.dispose());
      materialsToUpdate.forEach((m) => m.dispose());
      otherMaterialsToDispose.forEach((m) => m.dispose());
      geometriesToDispose.forEach((g) => g.dispose());
      renderer.dispose();
    };
  }, [videoElement, videoActive, imageUrls.join('|'), ghostUrl, mode]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none touch-none ${className}`}
    />
  );
};
