import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThemePalette } from '../../constants/themes';
import {
  createHeartShape,
  createSoftGlowTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
  setupStudioRenderer,
} from './threeUtils';

interface RomanticBackdropCanvasProps {
  theme: ThemePalette;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function RomanticBackdropCanvas({ theme }: RomanticBackdropCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();
    const { renderer, scene, camera, envTex } = setupStudioRenderer(
      container,
      isSoftwareGl,
      themeRef.current.fogHex
    );

    camera.position.set(0, 0, 8.5);
    const disposables: Array<{ dispose: () => void }> = [envTex];
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    // 1. Soft Romantic Bokeh Aura Sprites (Love-friendly glowing mist orbs)
    const auraTex = createSoftGlowTexture(
      'rgba(255, 225, 240, 0.55)',
      'rgba(244, 114, 182, 0.16)'
    );
    disposables.push(auraTex);

    const bokehCount = 14;
    const bokehSprites: Array<{
      sprite: THREE.Sprite;
      baseX: number;
      baseY: number;
      phase: number;
      speed: number;
    }> = [];

    for (let i = 0; i < bokehCount; i++) {
      const palette = themeRef.current.particleColors;
      const mat = new THREE.SpriteMaterial({
        map: auraTex,
        color: new THREE.Color(palette[i % palette.length]),
        transparent: true,
        opacity: 0.32 + Math.random() * 0.25,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(mat);
      const sprite = new THREE.Sprite(mat);
      const scale = 2.6 + Math.random() * 3.8;
      sprite.scale.set(scale, scale, 1);
      const bx = (Math.random() - 0.5) * 16;
      const by = (Math.random() - 0.5) * 10;
      sprite.position.set(bx, by, -4 - Math.random() * 6);
      scene.add(sprite);
      bokehSprites.push({
        sprite,
        baseX: bx,
        baseY: by,
        phase: Math.random() * Math.PI * 2,
        speed: 0.25 + Math.random() * 0.35,
      });
    }

    // 2. Instanced Floating 3D Crystal Mini-Hearts (> 28 gently rising hearts)
    const heartCount = 34;
    const miniHeartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.16), {
      depth: 0.06,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    });
    miniHeartGeo.center();

    const miniHeartMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color(themeRef.current.heartEmissiveHex),
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.15,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.8,
    });
    disposables.push(miniHeartGeo, miniHeartMat);

    const heartsMesh = new THREE.InstancedMesh(miniHeartGeo, miniHeartMat, heartCount);
    heartsMesh.frustumCulled = false;

    const heartSeeds = Array.from({ length: heartCount }, (_, i) => {
      const palette = themeRef.current.particleColors;
      _color.set(palette[i % palette.length]);
      heartsMesh.setColorAt(i, _color);
      return {
        x: (Math.random() - 0.5) * 15,
        y: (Math.random() - 0.5) * 11,
        z: -1.5 - Math.random() * 6.5,
        speed: 0.24 + Math.random() * 0.42,
        rotSpeed: (Math.random() - 0.5) * 0.9,
        phase: Math.random() * Math.PI * 2,
        scale: 0.55 + Math.random() * 0.85,
      };
    });
    if (heartsMesh.instanceColor) heartsMesh.instanceColor.needsUpdate = true;
    scene.add(heartsMesh);

    // 3. Soft Twinkling Starlight Points
    const starCount = 140;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 20;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      starPositions[i * 3 + 2] = -3 - Math.random() * 10;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      map: auraTex,
      color: new THREE.Color(themeRef.current.textAccent),
      size: 0.24,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(starGeo, starMat);
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let timerId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 3.2, dt);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 3.2, dt);

      camera.position.x = pointerSmooth.x * 0.45;
      camera.position.y = pointerSmooth.y * 0.28;
      camera.lookAt(0, 0, -2);

      if (!prefersReduced) {
        for (const b of bokehSprites) {
          b.sprite.position.x = b.baseX + Math.sin(t * b.speed + b.phase) * 0.65;
          b.sprite.position.y = b.baseY + Math.cos(t * b.speed * 0.8 + b.phase) * 0.45;
        }
        stars.rotation.z = t * 0.015;
      }

      for (let i = 0; i < heartCount; i++) {
        const s = heartSeeds[i];
        const yPos = prefersReduced
          ? s.y
          : ((s.y + t * s.speed + 5.5) % 11) - 5.5;
        const xPos = prefersReduced ? s.x : s.x + Math.sin(t * 0.55 + s.phase) * 0.35;
        _dummy.position.set(xPos, yPos, s.z);
        _dummy.rotation.set(
          Math.sin(t * 0.4 + s.phase) * 0.18,
          t * s.rotSpeed + s.phase,
          Math.sin(t * 0.5 + s.phase) * 0.15
        );
        _dummy.scale.setScalar(s.scale);
        _dummy.updateMatrix();
        heartsMesh.setMatrixAt(i, _dummy.matrix);
      }
      heartsMesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleSoftwareFrame(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (contextLost) return null;

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
      aria-hidden="true"
    />
  );
}
