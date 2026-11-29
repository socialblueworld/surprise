import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThemePalette } from '../../constants/themes';
import {
  createContactShadowTexture,
  createHeartOrbitRibbonCurve,
  createHeartShape,
  createSoftGlowTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
  setupStudioRenderer,
} from './threeUtils';

interface WelcomeHeartCanvasProps {
  theme: ThemePalette;
  isTransitioningOut?: boolean;
}

// Module-scope reusable scratch objects (zero GC inside animation loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function WelcomeHeartCanvas({
  theme,
  isTransitioningOut = false,
}: WelcomeHeartCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const themeRef = useRef(theme);
  themeRef.current = theme;

  const transitionRef = useRef(isTransitioningOut);
  transitionRef.current = isTransitioningOut;

  const sceneObjectsRef = useRef<{
    heartMat?: THREE.MeshPhysicalMaterial;
    innerHeartMat?: THREE.MeshPhysicalMaterial;
    glowLight?: THREE.PointLight;
    scene?: THREE.Scene;
    haloSpriteMat?: THREE.SpriteMaterial;
  }>({});

  // Live theme color updates without tearing down WebGL context
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (objs.heartMat) {
      objs.heartMat.color.set(theme.heartHex);
      objs.heartMat.emissive.set(theme.heartEmissiveHex);
    }
    if (objs.innerHeartMat) {
      objs.innerHeartMat.color.set(theme.heartEmissiveHex);
      objs.innerHeartMat.emissive.set(theme.heartHex);
    }
    if (objs.glowLight) {
      objs.glowLight.color.set(theme.heartHex);
    }
    if (objs.haloSpriteMat) {
      objs.haloSpriteMat.color.set(theme.heartHex);
    }
    if (objs.scene && objs.scene.fog instanceof THREE.FogExp2) {
      objs.scene.fog.color.set(theme.fogHex);
    }
  }, [theme]);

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

    const disposables: Array<{ dispose: () => void }> = [envTex];
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const auraTex = createSoftGlowTexture(
      'rgba(255, 225, 242, 0.9)',
      'rgba(244, 114, 182, 0.25)'
    );
    disposables.push(auraTex);

    // --- Romantic Volumetric Halo Backdrop behind Heart ---
    const haloSpriteMat = new THREE.SpriteMaterial({
      map: auraTex,
      color: new THREE.Color(themeRef.current.heartHex),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(haloSpriteMat);
    const haloSprite = new THREE.Sprite(haloSpriteMat);
    haloSprite.position.set(0, 0.35, -1.6);
    haloSprite.scale.set(6.8, 6.8, 1);
    scene.add(haloSprite);

    // --- Soft Floating Love Bokeh Orbs in Background ---
    const bokehSprites: Array<{
      sprite: THREE.Sprite;
      bx: number;
      by: number;
      phase: number;
      speed: number;
    }> = [];
    for (let i = 0; i < 10; i++) {
      const palette = themeRef.current.particleColors;
      const bMat = new THREE.SpriteMaterial({
        map: auraTex,
        color: new THREE.Color(palette[i % palette.length]),
        transparent: true,
        opacity: 0.26 + Math.random() * 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(bMat);
      const sp = new THREE.Sprite(bMat);
      const sc = 1.8 + Math.random() * 2.8;
      sp.scale.set(sc, sc, 1);
      const bx = (Math.random() - 0.5) * 12;
      const by = (Math.random() - 0.5) * 7;
      sp.position.set(bx, by, -3.5 - Math.random() * 4.5);
      scene.add(sp);
      bokehSprites.push({
        sprite: sp,
        bx,
        by,
        phase: Math.random() * Math.PI * 2,
        speed: 0.25 + Math.random() * 0.3,
      });
    }

    // --- Composite 3D Hero Heart Group (8 distinct procedural parts) ---
    const heroGroup = new THREE.Group();
    heroGroup.position.set(0, 0.35, 0);
    scene.add(heroGroup);

    // 1. Glowing pulsing inner heart core
    const innerHeartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.64), {
      depth: 0.24,
      bevelEnabled: true,
      bevelSegments: 5,
      bevelSize: 0.1,
      bevelThickness: 0.1,
      curveSegments: 24,
    });
    innerHeartGeo.center();
    const innerHeartMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartEmissiveHex),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 1.15,
      roughness: 0.15,
      metalness: 0.1,
    });
    const innerHeartMesh = new THREE.Mesh(innerHeartGeo, innerHeartMat);
    heroGroup.add(innerHeartMesh);
    disposables.push(innerHeartGeo, innerHeartMat);

    // 2. Outer glossy translucent iridescent crystal heart shell
    const heartGeo = new THREE.ExtrudeGeometry(createHeartShape(1.06), {
      depth: 0.36,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 2,
      bevelSize: 0.17,
      bevelThickness: 0.17,
      curveSegments: 36,
    });
    heartGeo.center();
    disposables.push(heartGeo);

    const heartMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartHex),
      emissive: new THREE.Color(themeRef.current.heartEmissiveHex),
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.65,
      iridescenceIOR: 1.35,
      sheen: 0.85,
      sheenColor: new THREE.Color('#fff1f2'),
      transparent: true,
      opacity: 0.86,
    });
    disposables.push(heartMat);

    const heartMesh = new THREE.Mesh(heartGeo, heartMat);
    heartMesh.castShadow = !isSoftwareGl;
    heroGroup.add(heartMesh);

    // 3. Rose-gold outer filigree halo ring
    const ringGeo1 = new THREE.TorusGeometry(1.62, 0.024, 16, 100);
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f7d6c4'),
      metalness: 0.92,
      roughness: 0.15,
      clearcoat: 0.7,
    });
    disposables.push(ringGeo1, goldMat);

    const haloRing1 = new THREE.Mesh(ringGeo1, goldMat);
    haloRing1.rotation.x = Math.PI * 0.36;
    haloRing1.rotation.y = Math.PI * 0.12;
    heroGroup.add(haloRing1);

    // 4. Secondary delicate tilted orbital ring
    const ringGeo2 = new THREE.TorusGeometry(1.9, 0.014, 12, 100);
    const silverMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fff5f7'),
      metalness: 0.86,
      roughness: 0.2,
    });
    disposables.push(ringGeo2, silverMat);

    const haloRing2 = new THREE.Mesh(ringGeo2, silverMat);
    haloRing2.rotation.x = -Math.PI * 0.28;
    haloRing2.rotation.z = Math.PI * 0.18;
    heroGroup.add(haloRing2);

    // 5. 3D Sculpted Love Ribbon Swirl around the heart
    const ribbonCurve = createHeartOrbitRibbonCurve(1.45, 1, 0.55);
    const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 96, 0.022, 10, true);
    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffd6e4'),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 0.4,
      metalness: 0.55,
      roughness: 0.22,
      clearcoat: 0.9,
    });
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    heroGroup.add(ribbonMesh);
    disposables.push(ribbonGeo, ribbonMat);

    // 6. Faceted center crystal accent nestled on heart crest
    const gemGeo = new THREE.OctahedronGeometry(0.17, 0);
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      metalness: 0.1,
      roughness: 0.04,
      clearcoat: 1.0,
      ior: 2.2,
      emissive: new THREE.Color('#ffd6e4'),
      emissiveIntensity: 0.6,
    });
    disposables.push(gemGeo, gemMat);

    const crownGem = new THREE.Mesh(gemGeo, gemMat);
    crownGem.position.set(0, 0.4, 0.39);
    heroGroup.add(crownGem);

    // 7. Mini heart charms orbiting along ring 1
    const charmGeo = new THREE.ExtrudeGeometry(createHeartShape(0.1), {
      depth: 0.03,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    charmGeo.center();
    disposables.push(charmGeo);
    for (let i = 0; i < 4; i++) {
      const charm = new THREE.Mesh(charmGeo, goldMat);
      const a = (i / 4) * Math.PI * 2;
      charm.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0);
      charm.rotation.z = a;
      haloRing1.add(charm);
    }

    // Soft glowing point light inside hero heart
    const glowLight = new THREE.PointLight(
      new THREE.Color(themeRef.current.heartHex),
      3.0,
      10,
      1.6
    );
    glowLight.position.set(0, 0.3, 1.5);
    scene.add(glowLight);

    // Contact shadow grounding plane below heart
    const shadowTex = createContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(3.4, 1.6);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    disposables.push(shadowTex, shadowPlaneGeo, shadowPlaneMat);
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.65, 0);
    scene.add(shadowPlane);

    // --- 8. Instanced 3D Floating Mini-Hearts + Twinkling Starfield ---
    const miniHeartCount = 42;
    const miniHeartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.09), {
      depth: 0.035,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    miniHeartGeo.center();
    const miniHeartMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 0.45,
      roughness: 0.2,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.85,
    });
    disposables.push(miniHeartGeo, miniHeartMat);

    const miniHeartsMesh = new THREE.InstancedMesh(
      miniHeartGeo,
      miniHeartMat,
      miniHeartCount
    );
    miniHeartsMesh.frustumCulled = false;

    const heartSeeds = Array.from({ length: miniHeartCount }, (_, i) => {
      const palette = themeRef.current.particleColors;
      _color.set(palette[i % palette.length]);
      miniHeartsMesh.setColorAt(i, _color);
      return {
        x: (Math.random() - 0.5) * 13,
        y: (Math.random() - 0.5) * 8.5,
        z: -1.4 - Math.random() * 6.5,
        speed: 0.22 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        scale: 0.55 + Math.random() * 0.9,
      };
    });
    if (miniHeartsMesh.instanceColor) miniHeartsMesh.instanceColor.needsUpdate = true;
    scene.add(miniHeartsMesh);

    // Starlight sparkle points
    const starCount = 130;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 18;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 11;
      starPos[i * 3 + 2] = -2.5 - Math.random() * 8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      map: auraTex,
      color: new THREE.Color('#fff1f2'),
      size: 0.2,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(starGeo, starMat);
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    sceneObjectsRef.current = {
      heartMat,
      innerHeartMat,
      glowLight,
      scene,
      haloSpriteMat,
    };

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
      camera.position.z = w < 640 ? 7.4 : 6.2;
      renderer.setSize(w, h);
    };
    onResize();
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

      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4, dt);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4, dt);

      if (!prefersReduced) {
        const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 2.1)), 6) * 0.075;
        const targetScale = transitionRef.current ? 1.55 : beat;
        const currentS = THREE.MathUtils.damp(heroGroup.scale.x, targetScale, 5, dt);
        heroGroup.scale.setScalar(currentS);

        innerHeartMesh.scale.setScalar(1 + Math.sin(t * 4.2) * 0.06);
        innerHeartMat.emissiveIntensity = 1.0 + Math.sin(t * 2.1) * 0.45;

        heroGroup.position.y = 0.42 + Math.sin(t * 1.15) * 0.14;
        heroGroup.rotation.y =
          Math.sin(t * 0.55) * 0.28 + pointerSmooth.x * 0.35;
        heroGroup.rotation.x = pointerSmooth.y * 0.2;

        haloRing1.rotation.z += dt * 0.35;
        haloRing2.rotation.z -= dt * 0.24;
        ribbonMesh.rotation.y -= dt * 0.28;
        crownGem.rotation.y += dt * 0.9;
        glowLight.intensity = 2.6 + Math.sin(t * 2.1) * 0.65;

        haloSprite.scale.setScalar(6.5 + Math.sin(t * 2.1) * 0.45);
        for (const b of bokehSprites) {
          b.sprite.position.x = b.bx + Math.sin(t * b.speed + b.phase) * 0.45;
          b.sprite.position.y = b.by + Math.cos(t * b.speed * 0.8 + b.phase) * 0.35;
        }
        stars.rotation.z = t * 0.012;
      }

      for (let i = 0; i < miniHeartCount; i++) {
        const s = heartSeeds[i];
        const yOffset = prefersReduced
          ? s.y
          : ((s.y + t * s.speed + 4.25) % 8.5) - 4.25;
        const xDrift = prefersReduced ? s.x : s.x + Math.sin(t * 0.6 + s.phase) * 0.26;
        _dummy.position.set(xDrift, yOffset, s.z);
        _dummy.rotation.set(
          Math.sin(t * 0.4 + s.phase) * 0.2,
          t * 0.7 + s.phase,
          Math.sin(t * 0.5 + s.phase) * 0.15
        );
        const twinkle = prefersReduced
          ? s.scale
          : s.scale * (0.78 + 0.25 * Math.sin(t * 2.2 + s.phase));
        _dummy.scale.setScalar(twinkle);
        _dummy.updateMatrix();
        miniHeartsMesh.setMatrixAt(i, _dummy.matrix);
      }
      miniHeartsMesh.instanceMatrix.needsUpdate = true;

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

  if (contextLost) {
    return (
      <div
        className="fixed inset-0 pointer-events-none"
        style={{ background: theme.bgGradient }}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}
