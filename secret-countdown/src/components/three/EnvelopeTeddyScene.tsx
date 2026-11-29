import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThemePalette } from '../../constants/themes';
import {
  createContactShadowTexture,
  createHeartShape,
  createLinenRoughnessTexture,
  createPlushFurTexture,
  createSoftGlowTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
  setupStudioRenderer,
} from './threeUtils';

export type EnvelopeStage =
  | 'idle'
  | 'seal-burst'
  | 'flap-open'
  | 'teddy-emerge'
  | 'heart-rise'
  | 'celebrate'
  | 'ready';

interface EnvelopeTeddySceneProps {
  theme: ThemePalette;
  stage: EnvelopeStage;
  onEnvelopeClick: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function EnvelopeTeddyScene({
  theme,
  stage,
  onEnvelopeClick,
}: EnvelopeTeddySceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const stageRef = useRef<EnvelopeStage>(stage);
  stageRef.current = stage;

  const themeRef = useRef<ThemePalette>(theme);
  themeRef.current = theme;

  const onClickRef = useRef(onEnvelopeClick);
  onClickRef.current = onEnvelopeClick;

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

    camera.position.set(0, 0.9, 6.8);
    camera.lookAt(0, 0.35, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const linenTex = createLinenRoughnessTexture(maxAniso);
    const furTex = createPlushFurTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const auraTex = createSoftGlowTexture(
      'rgba(255, 225, 242, 0.9)',
      'rgba(244, 114, 182, 0.25)'
    );

    const disposables: Array<{ dispose: () => void }> = [
      envTex,
      linenTex,
      furTex,
      shadowTex,
      auraTex,
    ];

    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    // --- 0. ROMANTIC LOVE-FRIENDLY 3D BACKDROP (Bokeh + Ambient Hearts + Stars) ---
    const bgBokeh: Array<{
      sprite: THREE.Sprite;
      bx: number;
      by: number;
      phase: number;
      speed: number;
    }> = [];
    for (let i = 0; i < 12; i++) {
      const palette = themeRef.current.particleColors;
      const bMat = new THREE.SpriteMaterial({
        map: auraTex,
        color: new THREE.Color(palette[i % palette.length]),
        transparent: true,
        opacity: 0.25 + Math.random() * 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposables.push(bMat);
      const sp = new THREE.Sprite(bMat);
      const sc = 2.0 + Math.random() * 3.2;
      sp.scale.set(sc, sc, 1);
      const bx = (Math.random() - 0.5) * 14;
      const by = (Math.random() - 0.5) * 8;
      sp.position.set(bx, by, -4 - Math.random() * 5);
      scene.add(sp);
      bgBokeh.push({
        sprite: sp,
        bx,
        by,
        phase: Math.random() * Math.PI * 2,
        speed: 0.22 + Math.random() * 0.3,
      });
    }

    const starCount = 110;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 18;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 11;
      starPos[i * 3 + 2] = -3 - Math.random() * 8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      map: auraTex,
      color: new THREE.Color('#fff5f8'),
      size: 0.2,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);
    disposables.push(starGeo, starMat);

    // Root stage group
    const rootGroup = new THREE.Group();
    rootGroup.position.set(0, -0.35, 0);
    scene.add(rootGroup);

    // --- 1. COMPOSITE 3D ENVELOPE GROUP (10 distinct parts) ---
    const envelopeGroup = new THREE.Group();
    rootGroup.add(envelopeGroup);

    const paperMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.envelopePaperHex),
      roughness: 0.7,
      roughnessMap: linenTex,
      bumpMap: linenTex,
      bumpScale: 0.012,
      metalness: 0.04,
      sheen: 0.35,
      sheenColor: new THREE.Color('#ffffff'),
    });
    const liningMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.envelopeLiningHex),
      roughness: 0.26,
      metalness: 0.52,
      clearcoat: 0.45,
    });
    const goldTrimMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f4cfa6'),
      metalness: 0.92,
      roughness: 0.16,
    });
    disposables.push(paperMat, liningMat, goldTrimMat);

    const envW = 3.15;
    const envH = 2.02;
    const envD = 0.34;

    const backGeo = new THREE.BoxGeometry(envW, envH, 0.06);
    const backMesh = new THREE.Mesh(backGeo, paperMat);
    backMesh.position.set(0, 0, -envD / 2);
    backMesh.castShadow = !isSoftwareGl;
    backMesh.receiveShadow = !isSoftwareGl;
    envelopeGroup.add(backMesh);

    const linerGeo = new THREE.PlaneGeometry(envW - 0.18, envH - 0.16);
    const linerMesh = new THREE.Mesh(linerGeo, liningMat);
    linerMesh.position.set(0, 0, -envD / 2 + 0.036);
    envelopeGroup.add(linerMesh);

    const sideWallGeo = new THREE.BoxGeometry(0.08, envH, envD);
    const leftWall = new THREE.Mesh(sideWallGeo, paperMat);
    leftWall.position.set(-envW / 2 + 0.04, 0, 0);
    const rightWall = new THREE.Mesh(sideWallGeo, paperMat);
    rightWall.position.set(envW / 2 - 0.04, 0, 0);

    const bottomWallGeo = new THREE.BoxGeometry(envW, 0.08, envD);
    const bottomWall = new THREE.Mesh(bottomWallGeo, paperMat);
    bottomWall.position.set(0, -envH / 2 + 0.04, 0);

    const frontGeo = new THREE.BoxGeometry(envW, envH * 0.94, 0.055);
    const frontMesh = new THREE.Mesh(frontGeo, paperMat);
    frontMesh.position.set(0, -0.06, envD / 2);
    frontMesh.castShadow = !isSoftwareGl;
    frontMesh.receiveShadow = !isSoftwareGl;

    const frontFoldShape = new THREE.Shape();
    frontFoldShape.moveTo(-envW / 2, -envH / 2);
    frontFoldShape.lineTo(envW / 2, -envH / 2);
    frontFoldShape.lineTo(0, 0.15);
    frontFoldShape.closePath();
    const frontFoldGeo = new THREE.ExtrudeGeometry(frontFoldShape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    const frontFoldMesh = new THREE.Mesh(frontFoldGeo, paperMat);
    frontFoldMesh.position.set(0, 0, envD / 2 + 0.022);

    const pocketRimGeo = new THREE.BoxGeometry(envW - 0.06, 0.038, 0.068);
    const pocketRim = new THREE.Mesh(pocketRimGeo, goldTrimMat);
    pocketRim.position.set(0, envH * 0.41, envD / 2 + 0.005);

    // Decorative gold corner accents on envelope bottom corners
    const cornerGeo = new THREE.BoxGeometry(0.24, 0.05, 0.075);
    const cornerL = new THREE.Mesh(cornerGeo, goldTrimMat);
    cornerL.position.set(-envW / 2 + 0.16, -envH / 2 + 0.08, envD / 2 + 0.02);
    const cornerR = new THREE.Mesh(cornerGeo, goldTrimMat);
    cornerR.position.set(envW / 2 - 0.16, -envH / 2 + 0.08, envD / 2 + 0.02);

    // Inner glowing light bloom radiating out of envelope when opened
    const innerGlowMat = new THREE.SpriteMaterial({
      map: auraTex,
      color: new THREE.Color(themeRef.current.heartHex),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerGlowSprite = new THREE.Sprite(innerGlowMat);
    innerGlowSprite.position.set(0, 0.95, 0);
    innerGlowSprite.scale.set(3.4, 2.8, 1);
    envelopeGroup.add(innerGlowSprite);

    const innerPocketLight = new THREE.PointLight(
      new THREE.Color(themeRef.current.heartHex),
      0,
      6,
      1.8
    );
    innerPocketLight.position.set(0, 0.7, 0.1);
    envelopeGroup.add(innerPocketLight);

    envelopeGroup.add(
      leftWall,
      rightWall,
      bottomWall,
      frontMesh,
      frontFoldMesh,
      pocketRim,
      cornerL,
      cornerR
    );
    disposables.push(
      backGeo,
      linerGeo,
      sideWallGeo,
      bottomWallGeo,
      frontGeo,
      frontFoldGeo,
      pocketRimGeo,
      cornerGeo,
      innerGlowMat
    );

    // Articulated Top Flap hinged along top back edge
    const flapHinge = new THREE.Group();
    flapHinge.position.set(0, envH / 2, -envD / 2 + 0.04);
    envelopeGroup.add(flapHinge);

    const flapShape = new THREE.Shape();
    flapShape.moveTo(-envW / 2, 0);
    flapShape.lineTo(envW / 2, 0);
    flapShape.lineTo(0.14, -1.18);
    flapShape.quadraticCurveTo(0, -1.28, -0.14, -1.18);
    flapShape.closePath();

    const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    const flapMesh = new THREE.Mesh(flapGeo, paperMat);
    flapMesh.position.set(0, 0, 0.25);
    flapMesh.rotation.x = -0.14;
    flapMesh.castShadow = !isSoftwareGl;
    flapHinge.add(flapMesh);

    const flapInnerGeo = new THREE.ShapeGeometry(flapShape);
    const flapInnerMesh = new THREE.Mesh(flapInnerGeo, liningMat);
    flapInnerMesh.position.set(0, -0.02, 0.24);
    flapInnerMesh.rotation.x = -0.14 + Math.PI;
    flapInnerMesh.rotation.z = Math.PI;
    flapHinge.add(flapInnerMesh);
    disposables.push(flapGeo, flapInnerGeo);

    // --- 2. WAX SEAL WITH EMBOSSED GLOWING HEART + SHOCKWAVE RING ---
    const sealGroup = new THREE.Group();
    sealGroup.position.set(0, -1.04, 0.34);
    flapHinge.add(sealGroup);

    const waxMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.waxSealHex),
      emissive: new THREE.Color(themeRef.current.waxSealHex),
      emissiveIntensity: 0.28,
      roughness: 0.24,
      metalness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.12,
    });
    const sealDiskGeo = new THREE.CylinderGeometry(0.3, 0.33, 0.08, 32);
    const sealDisk = new THREE.Mesh(sealDiskGeo, waxMat);
    sealDisk.rotation.x = Math.PI / 2;
    sealGroup.add(sealDisk);

    const sealRimGeo = new THREE.TorusGeometry(0.28, 0.036, 12, 36);
    const sealRim = new THREE.Mesh(sealRimGeo, waxMat);
    sealRim.position.z = 0.035;
    sealGroup.add(sealRim);

    const sealHeartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.17), {
      depth: 0.038,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    sealHeartGeo.center();
    const sealHeartMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffe4e6'),
      emissive: new THREE.Color('#fb7185'),
      emissiveIntensity: 0.85,
      roughness: 0.16,
      metalness: 0.38,
    });
    const sealHeart = new THREE.Mesh(sealHeartGeo, sealHeartMat);
    sealHeart.position.z = 0.065;
    sealGroup.add(sealHeart);

    // Expanding shockwave ring on seal burst
    const shockGeo = new THREE.TorusGeometry(0.34, 0.02, 12, 48);
    const shockMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(themeRef.current.textAccent),
      transparent: true,
      opacity: 0,
    });
    const shockRing = new THREE.Mesh(shockGeo, shockMat);
    shockRing.position.set(0, -0.05, 0.35);
    envelopeGroup.add(shockRing);

    disposables.push(
      waxMat,
      sealDiskGeo,
      sealRimGeo,
      sealHeartGeo,
      sealHeartMat,
      shockGeo,
      shockMat
    );

    // --- 3. COMPOSITE 3D CUTE TEDDY BEAR (12 articulated parts!) ---
    const teddyGroup = new THREE.Group();
    teddyGroup.position.set(-0.22, -0.45, 0);
    teddyGroup.scale.setScalar(0.55);
    teddyGroup.visible = false;
    rootGroup.add(teddyGroup);

    const furMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#c68b59'),
      roughness: 0.88,
      roughnessMap: furTex,
      bumpMap: furTex,
      bumpScale: 0.02,
      metalness: 0.0,
      sheen: 0.85,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#f7d9bd'),
    });
    const creamPlushMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f5dfc8'),
      roughness: 0.85,
      roughnessMap: furTex,
      sheen: 0.7,
      sheenColor: new THREE.Color('#ffffff'),
    });
    const earPinkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f4a6b8'),
      roughness: 0.78,
    });
    const darkEyeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#171215'),
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
    });
    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.ribbonHex),
      roughness: 0.3,
      metalness: 0.15,
      sheen: 0.9,
      sheenColor: new THREE.Color('#ffffff'),
    });
    disposables.push(furMat, creamPlushMat, earPinkMat, darkEyeMat, ribbonMat);

    const torsoGeo = new THREE.SphereGeometry(0.46, 28, 24);
    const torso = new THREE.Mesh(torsoGeo, furMat);
    torso.scale.set(1, 1.08, 0.92);
    torso.castShadow = !isSoftwareGl;
    teddyGroup.add(torso);

    const bellyGeo = new THREE.SphereGeometry(0.32, 24, 20);
    const belly = new THREE.Mesh(bellyGeo, creamPlushMat);
    belly.position.set(0, -0.02, 0.24);
    belly.scale.set(0.95, 1.05, 0.6);
    teddyGroup.add(belly);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.66, 0.04);
    teddyGroup.add(headGroup);

    const headGeo = new THREE.SphereGeometry(0.42, 32, 26);
    const headMesh = new THREE.Mesh(headGeo, furMat);
    headMesh.scale.set(1.06, 0.98, 0.96);
    headMesh.castShadow = !isSoftwareGl;
    headGroup.add(headMesh);

    const snoutGeo = new THREE.SphereGeometry(0.18, 24, 20);
    const snout = new THREE.Mesh(snoutGeo, creamPlushMat);
    snout.position.set(0, -0.07, 0.34);
    snout.scale.set(1.15, 0.85, 0.78);
    headGroup.add(snout);

    const noseGeo = new THREE.SphereGeometry(0.062, 16, 16);
    const nose = new THREE.Mesh(noseGeo, darkEyeMat);
    nose.position.set(0, -0.02, 0.48);
    nose.scale.set(1.2, 0.82, 0.7);
    headGroup.add(nose);

    const earGeo = new THREE.SphereGeometry(0.16, 20, 18);
    const innerEarGeo = new THREE.SphereGeometry(0.095, 16, 14);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(earGeo, furMat);
      ear.position.set(side * 0.34, 0.34, -0.02);
      ear.scale.set(1, 1, 0.65);
      headGroup.add(ear);

      const pad = new THREE.Mesh(innerEarGeo, earPinkMat);
      pad.position.set(side * 0.34, 0.34, 0.05);
      pad.scale.set(1, 1, 0.45);
      headGroup.add(pad);
    });

    const eyeGeo = new THREE.SphereGeometry(0.052, 16, 16);
    const catchGeo = new THREE.SphereGeometry(0.017, 10, 10);
    const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(eyeGeo, darkEyeMat);
      eye.position.set(side * 0.16, 0.08, 0.37);
      headGroup.add(eye);

      const catchlight = new THREE.Mesh(catchGeo, catchMat);
      catchlight.position.set(side * 0.16 + 0.016, 0.1, 0.415);
      headGroup.add(catchlight);
    });

    const blushGeo = new THREE.CircleGeometry(0.078, 20);
    const blushMat = new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.48,
    });
    [-1, 1].forEach((side) => {
      const blush = new THREE.Mesh(blushGeo, blushMat);
      blush.position.set(side * 0.25, -0.04, 0.36);
      blush.rotation.y = side * 0.45;
      headGroup.add(blush);
    });

    const armGeo = new THREE.CapsuleGeometry(0.13, 0.3, 12, 16);
    const leftArm = new THREE.Mesh(armGeo, furMat);
    leftArm.position.set(-0.46, 0.16, 0.12);
    leftArm.rotation.z = 0.85;
    leftArm.rotation.x = -0.3;
    teddyGroup.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, furMat);
    rightArm.position.set(0.42, 0.08, 0.2);
    rightArm.rotation.z = -0.45;
    rightArm.rotation.x = -0.45;
    teddyGroup.add(rightArm);

    // Mini 3D Heart held gently near teddy's right paw
    const heldHeartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.17), {
      depth: 0.07,
      bevelEnabled: true,
      bevelSize: 0.028,
      bevelThickness: 0.028,
    });
    heldHeartGeo.center();
    const heldHeartMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartHex),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 0.55,
      roughness: 0.18,
      clearcoat: 1.0,
    });
    const heldHeart = new THREE.Mesh(heldHeartGeo, heldHeartMat);
    heldHeart.position.set(0.26, 0.06, 0.44);
    heldHeart.rotation.z = -0.18;
    teddyGroup.add(heldHeart);

    const legGeo = new THREE.CapsuleGeometry(0.145, 0.24, 12, 16);
    [-1, 1].forEach((side) => {
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(side * 0.26, -0.44, 0.22);
      leg.rotation.x = Math.PI * 0.38;
      leg.rotation.z = side * -0.18;
      teddyGroup.add(leg);
    });

    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, 0.34, 0.38);
    const bowKnotGeo = new THREE.SphereGeometry(0.06, 14, 14);
    const bowLoopGeo = new THREE.ConeGeometry(0.09, 0.18, 14);
    const bowKnot = new THREE.Mesh(bowKnotGeo, ribbonMat);
    const bowLeft = new THREE.Mesh(bowLoopGeo, ribbonMat);
    bowLeft.position.x = -0.11;
    bowLeft.rotation.z = -Math.PI / 2;
    const bowRight = new THREE.Mesh(bowLoopGeo, ribbonMat);
    bowRight.position.x = 0.11;
    bowRight.rotation.z = Math.PI / 2;
    bowGroup.add(bowKnot, bowLeft, bowRight);
    teddyGroup.add(bowGroup);

    disposables.push(
      torsoGeo,
      bellyGeo,
      headGeo,
      snoutGeo,
      noseGeo,
      earGeo,
      innerEarGeo,
      eyeGeo,
      catchGeo,
      catchMat,
      blushGeo,
      blushMat,
      armGeo,
      heldHeartGeo,
      heldHeartMat,
      legGeo,
      bowKnotGeo,
      bowLoopGeo
    );

    // --- 4. GLOWING RISING 3D HEART WITH ORBITING RINGS ALONGSIDE TEDDY ---
    const risingHeartGroup = new THREE.Group();
    risingHeartGroup.position.set(0.75, 0.2, 0.1);
    risingHeartGroup.scale.setScalar(0.01);
    risingHeartGroup.visible = false;
    rootGroup.add(risingHeartGroup);

    const risingHeartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.6), {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 6,
      bevelSize: 0.09,
      bevelThickness: 0.09,
      curveSegments: 30,
    });
    risingHeartGeo.center();

    const risingHeartMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(themeRef.current.heartHex),
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 0.95,
      roughness: 0.14,
      metalness: 0.15,
      clearcoat: 1.0,
      iridescence: 0.5,
    });
    const risingHeartMesh = new THREE.Mesh(risingHeartGeo, risingHeartMat);
    risingHeartGroup.add(risingHeartMesh);

    const risingHaloGeo = new THREE.TorusGeometry(0.9, 0.016, 12, 72);
    const risingHalo1 = new THREE.Mesh(risingHaloGeo, goldTrimMat);
    risingHalo1.rotation.x = Math.PI * 0.35;
    risingHeartGroup.add(risingHalo1);

    const risingHalo2 = new THREE.Mesh(risingHaloGeo, goldTrimMat);
    risingHalo2.rotation.x = -Math.PI * 0.3;
    risingHalo2.rotation.y = Math.PI * 0.22;
    risingHeartGroup.add(risingHalo2);

    const risingGlowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: auraTex,
        color: new THREE.Color(themeRef.current.heartHex),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    risingGlowSprite.scale.set(2.8, 2.8, 1);
    risingHeartGroup.add(risingGlowSprite);
    disposables.push(risingGlowSprite.material);

    const risingHeartLight = new THREE.PointLight(
      new THREE.Color(themeRef.current.heartHex),
      0,
      6,
      1.8
    );
    risingHeartGroup.add(risingHeartLight);
    disposables.push(risingHeartGeo, risingHeartMat, risingHaloGeo);

    // --- 5. INSTANCED CELEBRATION MINI-HEARTS & SPARKLES ---
    const burstCount = 72;
    const miniHeartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.088), {
      depth: 0.03,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    miniHeartGeo.center();
    const miniHeartMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(themeRef.current.heartHex),
      emissiveIntensity: 0.45,
      roughness: 0.2,
      clearcoat: 0.8,
      transparent: true,
      opacity: 0.92,
    });
    disposables.push(miniHeartGeo, miniHeartMat);

    const burstMesh = new THREE.InstancedMesh(miniHeartGeo, miniHeartMat, burstCount);
    burstMesh.frustumCulled = false;
    burstMesh.visible = false;
    rootGroup.add(burstMesh);

    const burstSeeds = Array.from({ length: burstCount }, (_, i) => {
      const palette = themeRef.current.particleColors;
      _color.set(palette[i % palette.length]);
      burstMesh.setColorAt(i, _color);
      const angle = (i / burstCount) * Math.PI * 2 + Math.random() * 0.4;
      const radius = 0.65 + Math.random() * 2.3;
      return {
        vx: Math.cos(angle) * radius,
        vy: 1.1 + Math.random() * 2.6,
        vz: (Math.random() - 0.5) * 1.5,
        rotSpeed: (Math.random() - 0.5) * 3.8,
        scale: 0.55 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
      };
    });
    if (burstMesh.instanceColor) burstMesh.instanceColor.needsUpdate = true;

    const shadowGeo = new THREE.PlaneGeometry(4.4, 1.9);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -1.45, 0);
    rootGroup.add(shadowMesh);
    disposables.push(shadowGeo, shadowMat);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let lastHoverCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = -(e.clientY / window.innerHeight) * 2 + 1;

      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      if (stageRef.current !== 'idle') {
        setHovered(false);
        return;
      }
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(envelopeGroup, true);
      setHovered(hits.length > 0);
    };

    const handleClick = (e: MouseEvent) => {
      if (stageRef.current !== 'idle') return;
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(envelopeGroup, true);
      if (hits.length > 0) {
        onClickRef.current();
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    renderer.domElement.addEventListener('click', handleClick);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.position.z = w < 640 ? 8.3 : 6.8;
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

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let timerId = 0;
    let disposed = false;
    let sealBurstTime = 0;
    let celebrateTime = 0;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const s = stageRef.current;

      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 3.8, dt);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 3.8, dt);

      // Gentle 3D camera parallax so visitor feels full depth
      camera.position.x = pointerSmooth.x * 0.5;
      camera.position.y = 0.9 + pointerSmooth.y * 0.3;
      camera.lookAt(0, 0.35, 0);

      if (!prefersReduced) {
        for (const b of bgBokeh) {
          b.sprite.position.x = b.bx + Math.sin(t * b.speed + b.phase) * 0.5;
          b.sprite.position.y = b.by + Math.cos(t * b.speed * 0.8 + b.phase) * 0.35;
        }
        stars.rotation.z = t * 0.015;
      }

      const targetEnvY = s === 'idle' ? Math.sin(t * 1.4) * 0.1 : -0.32;
      const targetEnvRotY = s === 'idle' ? Math.sin(t * 0.7) * 0.14 + pointerSmooth.x * 0.15 : pointerSmooth.x * 0.08;
      envelopeGroup.position.y = THREE.MathUtils.damp(
        envelopeGroup.position.y,
        targetEnvY,
        4.5,
        dt
      );
      envelopeGroup.rotation.y = THREE.MathUtils.damp(
        envelopeGroup.rotation.y,
        targetEnvRotY,
        4.5,
        dt
      );

      if (s === 'idle') {
        sealGroup.visible = true;
        sealGroup.scale.setScalar(1 + Math.sin(t * 2.4) * 0.045);
        waxMat.emissiveIntensity = 0.28 + Math.sin(t * 2.4) * 0.18;
        shockMat.opacity = 0;
      } else if (s === 'seal-burst') {
        sealBurstTime += dt;
        const p = Math.min(sealBurstTime / 0.7, 1);
        sealGroup.scale.setScalar(1 + p * 0.75);
        waxMat.emissiveIntensity = 0.4 + p * 3.5;
        sealHeartMat.emissiveIntensity = 0.9 + p * 4.5;
        shockRing.scale.setScalar(1 + p * 4.8);
        shockMat.opacity = Math.max(0, (1 - p) * 0.85);
        if (p > 0.75) {
          sealGroup.visible = false;
        }
      } else {
        sealGroup.visible = false;
        shockMat.opacity = 0;
      }

      const flapOpenStages: EnvelopeStage[] = [
        'flap-open',
        'teddy-emerge',
        'heart-rise',
        'celebrate',
        'ready',
      ];
      const isFlapOpen = flapOpenStages.includes(s);
      const targetFlapRotX = isFlapOpen ? -Math.PI * 0.84 : 0;
      flapHinge.rotation.x = THREE.MathUtils.damp(
        flapHinge.rotation.x,
        targetFlapRotX,
        5.5,
        dt
      );

      // Warm glowing light radiating from inside the envelope
      innerGlowMat.opacity = THREE.MathUtils.damp(
        innerGlowMat.opacity,
        isFlapOpen ? 0.65 : 0,
        4.0,
        dt
      );
      innerPocketLight.intensity = THREE.MathUtils.damp(
        innerPocketLight.intensity,
        isFlapOpen ? 2.8 : 0,
        4.0,
        dt
      );

      const teddyStages: EnvelopeStage[] = [
        'teddy-emerge',
        'heart-rise',
        'celebrate',
        'ready',
      ];
      if (teddyStages.includes(s)) {
        teddyGroup.visible = true;
        teddyGroup.position.y = THREE.MathUtils.damp(
          teddyGroup.position.y,
          1.22 + (prefersReduced ? 0 : Math.sin(t * 2.2) * 0.055),
          4.2,
          dt
        );
        teddyGroup.position.z = THREE.MathUtils.damp(teddyGroup.position.z, 0.25, 4.2, dt);
        const sVal = THREE.MathUtils.damp(teddyGroup.scale.x, 1.04, 4.5, dt);
        teddyGroup.scale.setScalar(sVal);
        if (!prefersReduced) {
          leftArm.rotation.z = 0.88 + Math.sin(t * 4.8) * 0.3;
          headGroup.rotation.z = Math.sin(t * 1.8) * 0.08;
          heldHeart.scale.setScalar(1 + Math.sin(t * 3.5) * 0.08);
        }
      } else {
        teddyGroup.visible = false;
      }

      const heartStages: EnvelopeStage[] = ['heart-rise', 'celebrate', 'ready'];
      if (heartStages.includes(s)) {
        risingHeartGroup.visible = true;
        risingHeartGroup.position.y = THREE.MathUtils.damp(
          risingHeartGroup.position.y,
          1.48 + (prefersReduced ? 0 : Math.sin(t * 2.6 + 0.8) * 0.09),
          4.0,
          dt
        );
        risingHeartGroup.position.x = THREE.MathUtils.damp(
          risingHeartGroup.position.x,
          0.98,
          4.0,
          dt
        );
        const hs = THREE.MathUtils.damp(risingHeartGroup.scale.x, 1.02, 4.5, dt);
        risingHeartGroup.scale.setScalar(hs);
        if (!prefersReduced) {
          risingHeartMesh.rotation.y += dt * 1.1;
          risingHalo1.rotation.z += dt * 0.85;
          risingHalo2.rotation.z -= dt * 0.65;
        }
        risingHeartLight.intensity = THREE.MathUtils.damp(
          risingHeartLight.intensity,
          3.0,
          4.0,
          dt
        );
      } else {
        risingHeartGroup.visible = false;
      }

      const showBurst =
        s === 'seal-burst' ||
        s === 'teddy-emerge' ||
        s === 'heart-rise' ||
        s === 'celebrate' ||
        s === 'ready';
      if (showBurst) {
        burstMesh.visible = true;
        celebrateTime += dt;
        for (let i = 0; i < burstCount; i++) {
          const b = burstSeeds[i];
          const age = (celebrateTime * 0.65 + b.phase) % 3.2;
          const x = b.vx * (0.4 + age * 0.55);
          const y = 0.35 + b.vy * age - 0.18 * age * age;
          const z = b.vz * (0.5 + age * 0.4);
          _dummy.position.set(x, y, z);
          _dummy.rotation.set(0, t * b.rotSpeed, Math.sin(t + b.phase) * 0.3);
          const fade = Math.sin((age / 3.2) * Math.PI);
          _dummy.scale.setScalar(b.scale * Math.max(0.05, fade));
          _dummy.updateMatrix();
          burstMesh.setMatrixAt(i, _dummy.matrix);
        }
        burstMesh.instanceMatrix.needsUpdate = true;
      } else {
        burstMesh.visible = false;
      }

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
      window.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handleClick);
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
        className="w-full h-full flex items-center justify-center"
        style={{ background: theme.bgGradient }}
      >
        <button
          type="button"
          onClick={onEnvelopeClick}
          className="px-6 py-3 rounded-2xl font-medium shadow-lg"
          style={{ background: theme.buttonBg, color: theme.buttonText }}
        >
          Open Your Envelope ♡
        </button>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full"
      style={{ cursor: stage === 'idle' && hovered ? 'pointer' : 'default' }}
    />
  );
}
