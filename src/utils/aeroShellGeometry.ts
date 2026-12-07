import * as THREE from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import {
  BlueprintConfig,
  buildAerodynamicShellProfile,
} from './locomotiveBlueprint';

// Escala de cena Three.js: 1 unidade = 100 mm (0.1 m)
const MM_TO_SCENE = 0.01;

/**
 * Constroi malha BufferGeometry loftada fechada da carenagem estilo avião + trem-bala
 * (Shinkansen duckbill + bolha de canopy aeronáutica + carenagens laterais).
 * Eixo +X = nariz, +Y = altura, Z = largura transversal.
 */
export function buildLoftedFuselageGeometry(cfg: BlueprintConfig): THREE.BufferGeometry {
  const stations = buildAerodynamicShellProfile(cfg);
  const ringSegs = 28; // pontos ao redor da seção transversal (de -Z por cima até +Z e fechando na base)

  const positions: number[] = [];
  const indices: number[] = [];

  // Para cada estação longitudinal, geramos um anel de (ringSegs + 1) vértices formando o arco superior + saias laterais
  // θ varia de 0 (borda direita +Z, base) -> π/2 (crista central dorsal) -> π (borda esquerda -Z, base)
  // e fechamos o anel de volta pela borda inferior para manter geometria sólida estanque.
  const ptsPerRing = ringSegs + 2; // arco externo (0..ringSegs) + centro base (fecha seção)

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s];
    const x = st.xMm * MM_TO_SCENE;
    const hw = st.halfWidthMm * MM_TO_SCENE;
    const roof = st.roofHeightMm * MM_TO_SCENE;
    const belly = st.bellyCutMm * MM_TO_SCENE;

    for (let k = 0; k <= ringSegs; k++) {
      const theta = (k / ringSegs) * Math.PI; // 0 (+Z) -> π (-Z)
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Perfil super-elíptico estilo fuselagem/trem-bala (mais largo na linha da cintura, afunilado no canopy)
      const zSign = cosT >= 0 ? 1 : -1;
      const zMag = Math.pow(Math.abs(cosT), 0.72);
      const z = zSign * hw * zMag;

      const yNorm = Math.pow(sinT, 0.85);
      const y = belly + (roof - belly) * yNorm;

      positions.push(x, y, z);
    }
    // Ponto central inferior da seção (para fechar extremidades)
    positions.push(x, belly, 0);
  }

  // Liga estações adjacentes em triângulos
  for (let s = 0; s < stations.length - 1; s++) {
    const rowA = s * ptsPerRing;
    const rowB = (s + 1) * ptsPerRing;
    for (let k = 0; k < ringSegs; k++) {
      const a0 = rowA + k;
      const a1 = rowA + k + 1;
      const b0 = rowB + k;
      const b1 = rowB + k + 1;

      indices.push(a0, b0, a1);
      indices.push(a1, b0, b1);
    }

    // Fechamento inferior entre as bordas esquerda/direita e o centro (saias)
    const rightA = rowA;
    const leftA = rowA + ringSegs;
    const centerA = rowA + ringSegs + 1;
    const rightB = rowB;
    const leftB = rowB + ringSegs;
    const centerB = rowB + ringSegs + 1;

    indices.push(rightA, centerA, rightB);
    indices.push(rightB, centerA, centerB);
    indices.push(centerA, leftA, centerB);
    indices.push(centerB, leftA, leftB);
  }

  // Tampa frontal (nariz) e tampa traseira (cauda)
  const firstCenter = ringSegs + 1;
  for (let k = 0; k < ringSegs; k++) {
    indices.push(firstCenter, k, k + 1);
  }

  const lastRow = (stations.length - 1) * ptsPerRing;
  const lastCenter = lastRow + ringSegs + 1;
  for (let k = 0; k < ringSegs; k++) {
    indices.push(lastCenter, lastRow + k + 1, lastRow + k);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Monta o grupo visual completo da Carenagem Impressa em 3D (estilo avião + trem-bala)
 * pronto tanto para viewport PBR quanto para exportação STL.
 */
export function buildAeroBulletShellGroup(
  cfg: BlueprintConfig,
  options: { xray?: boolean } = {},
): THREE.Group {
  const shellGroup = new THREE.Group();
  shellGroup.name = 'Carcaca_3D_Aviao_TremBala';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc, // Branco pérola estilo Shinkansen / Jato executivo
    metalness: 0.18,
    roughness: 0.28,
    transparent: Boolean(options.xray),
    opacity: options.xray ? 0.42 : 1.0,
    side: THREE.DoubleSide,
  });

  const accentBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8, // Faixa azul aerodinâmica
    metalness: 0.35,
    roughness: 0.32,
    transparent: Boolean(options.xray),
    opacity: options.xray ? 0.55 : 1.0,
  });

  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a, // Canopy escuro fumê estilo avião de caça
    metalness: 0.88,
    roughness: 0.12,
    transparent: Boolean(options.xray),
    opacity: options.xray ? 0.65 : 1.0,
  });

  const intakeMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.34,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });

  // Fuselagem principal loftada (base em y = 0.32 acima do trilho)
  const fuselageGeom = buildLoftedFuselageGeometry(cfg);
  const fuselageMesh = new THREE.Mesh(fuselageGeom, bodyMat);
  fuselageMesh.position.y = 0.32;
  fuselageMesh.castShadow = true;
  fuselageMesh.receiveShadow = true;
  shellGroup.add(fuselageMesh);

  // Canopy de aeronave caça / Shinkansen elevado sobre o nariz-cabine
  const canopyGeom = new THREE.SphereGeometry(0.46, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
  canopyGeom.scale(1.85, 0.72, 0.96);
  const canopyMesh = new THREE.Mesh(canopyGeom, canopyMat);
  canopyMesh.position.set(0.42, 1.34, 0);
  canopyMesh.rotation.z = -0.14;
  shellGroup.add(canopyMesh);

  // Faixas longitudinais laterais estilo trem-bala + janelas contínuas aeronáuticas
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 0.06), accentBlueMat);
    stripe.position.set(-0.32, 0.72, side * 1.06);
    shellGroup.add(stripe);

    // Entradas de ar NACA estilo turbina lateral para arrefecimento do BTS7960/Motor
    const nacelle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.19, 0.78, 16),
      accentBlueMat,
    );
    nacelle.rotation.z = Math.PI / 2;
    nacelle.position.set(-0.18, 0.88, side * 1.04);
    shellGroup.add(nacelle);

    const intakeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.03, 10, 20),
      intakeMat,
    );
    intakeRing.rotation.y = Math.PI / 2;
    intakeRing.position.set(0.21, 0.88, side * 1.04);
    shellGroup.add(intakeRing);

    // Janelas panorâmicas estilo aeronave ao longo da fuselagem
    for (let w = 0; w < 4; w++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.05), canopyMat);
      win.position.set(-0.22 - w * 0.34, 1.05, side * 1.01);
      shellGroup.add(win);
    }

    // Faróis LED embutidos na carenagem frontal inclinada
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.18), glowMat);
    headlight.position.set(1.42, 0.62, side * 0.44);
    headlight.rotation.z = -0.35;
    headlight.rotation.y = side * 0.25;
    shellGroup.add(headlight);

    // Cones de exaustão de turbina dupla traseira
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.12, 0.28, 18),
      intakeMat,
    );
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(-1.74, 0.82, side * 0.42);
    shellGroup.add(nozzle);
  }

  // Estabilizador dorsal estilo avião (barbatana superior central)
  const finShape = new THREE.Shape();
  finShape.moveTo(-0.4, 0);
  finShape.lineTo(0.85, 0);
  finShape.lineTo(0.45, 0.28);
  finShape.lineTo(-0.35, 0.26);
  finShape.closePath();
  const finGeom = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  finGeom.translate(0, 0, -0.03);
  const dorsalFin = new THREE.Mesh(finGeom, accentBlueMat);
  dorsalFin.position.set(-1.15, 1.62, 0);
  shellGroup.add(dorsalFin);

  // Canards / asas pequenas dianteiras tipo jato (mantendo largura <= 216 mm)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.55, 0);
  wingShape.lineTo(-0.15, 0);
  wingShape.lineTo(-0.45, 1.07);
  wingShape.lineTo(-0.15, 1.07);
  wingShape.closePath();
  const wingGeom = new THREE.ExtrudeGeometry(wingShape, { depth: 0.04, bevelEnabled: false });
  wingGeom.rotateX(Math.PI / 2);
  const wL = new THREE.Mesh(wingGeom, accentBlueMat);
  wL.position.set(0.85, 0.56, 0);
  const wR = wL.clone();
  wR.scale.z = -1;
  shellGroup.add(wL, wR);

  return shellGroup;
}

/**
 * Monta o chassi estrutural de MDF corte a laser com encaixes finger-joint,
 * mancais Ø 13 mm, berço do motor ALOBRAX e rodados bitola 150 mm.
 */
export function buildMdfChassisExplodable(cfg: BlueprintConfig): {
  root: THREE.Group;
  basePlateGroup: THREE.Group;
  sideRailsGroup: THREE.Group;
  bulkheadsAndCradleGroup: THREE.Group;
  electronicsDeckGroup: THREE.Group;
  drivetrainGroup: THREE.Group;
  wheels: THREE.Object3D[];
} {
  const root = new THREE.Group();
  root.name = 'Base_MDF_Encaixes_T12';

  const t = cfg.mdfThicknessMm * MM_TO_SCENE;
  const mdfMat = new THREE.MeshStandardMaterial({
    color: 0xd4a373, // MDF cru corte a laser
    metalness: 0.04,
    roughness: 0.78,
  });
  const mdfDarkEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x9c6644, // Borda queimada do laser / camada secundária
    metalness: 0.05,
    roughness: 0.85,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.86,
    roughness: 0.22,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.78,
    roughness: 0.28,
  });
  const motorMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    metalness: 0.42,
    roughness: 0.36,
  });
  const pcbBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.3,
    roughness: 0.4,
  });
  const batteryMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.2,
    roughness: 0.55,
  });

  const basePlateGroup = new THREE.Group();
  const sideRailsGroup = new THREE.Group();
  const bulkheadsAndCradleGroup = new THREE.Group();
  const electronicsDeckGroup = new THREE.Group();
  const drivetrainGroup = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  // 1. Placa Base Horizontal de MDF (340 x 132 mm, altura livre 22 mm acima do trilho)
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(3.4, t, 1.32), mdfMat);
  baseSlab.position.set(0, 0.24, 0);
  baseSlab.castShadow = true;
  baseSlab.receiveShadow = true;
  basePlateGroup.add(baseSlab);

  // Dentes finger-joint ao longo das bordas da placa base para encaixe visual claro
  for (const sx of [-1.25, -0.65, 0, 0.65, 1.25]) {
    for (const sz of [-0.62, 0.62]) {
      const slotTab = new THREE.Mesh(new THREE.BoxGeometry(0.16, t + 0.015, t), mdfDarkEdgeMat);
      slotTab.position.set(sx, 0.24, sz);
      basePlateGroup.add(slotTab);
    }
  }

  // 2. Longarinas Laterais (340 x 64 mm) em ±60 mm com furos de mancal
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.64, t), mdfMat);
    rail.position.set(0, 0.56, side * 0.62);
    rail.castShadow = true;
    sideRailsGroup.add(rail);
  }

  // 3. Cavernas transversais (engates dianteiro/traseiro a 108 mm) + Berço do Motor ALOBRAX
  for (const bx of [-1.52, 1.52]) {
    const bulkhead = new THREE.Mesh(new THREE.BoxGeometry(t, 0.64, 1.32), mdfDarkEdgeMat);
    bulkhead.position.set(bx, 0.56, 0);
    bulkheadsAndCradleGroup.add(bulkhead);

    // Engate fixado exatamente em y = 1.08 (108 mm do trilho)
    const dir = bx > 0 ? 1 : -1;
    const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), steelMat);
    coupler.position.set(bx + dir * 0.22, cfg.couplerHeightMm * MM_TO_SCENE, 0);
    bulkheadsAndCradleGroup.add(coupler);
  }

  for (const cx of [-0.36, 0.36]) {
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(t, 0.56, 1.18), mdfMat);
    cradle.position.set(cx, 0.52, 0);
    bulkheadsAndCradleGroup.add(cradle);
  }

  // 4. Deck Superior de Eletrônica + Módulos (ESP32 + BTS7960 + Bateria 12V 2.0Ah)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.85, t, 1.18), mdfMat);
  deck.position.set(-0.22, 0.92, 0);
  electronicsDeckGroup.add(deck);

  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.54), batteryMat);
  battery.position.set(-0.68, 1.14, 0);
  electronicsDeckGroup.add(battery);

  const btsDriver = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.44), pcbBlueMat);
  btsDriver.position.set(0.05, 1.08, 0.26);
  electronicsDeckGroup.add(btsDriver);

  const esp32 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.26), pcbBlueMat);
  esp32.position.set(0.12, 1.02, -0.3);
  electronicsDeckGroup.add(esp32);

  // 5. Rodados bitola 150 mm (4 rodas Ø 60 mm pista / Ø 63,5 mm flange), eixos e motor ALOBRAX central
  const wheelProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.088, -0.072),
    new THREE.Vector2(0.3175, -0.072),
    new THREE.Vector2(0.3175, -0.048),
    new THREE.Vector2(0.3, -0.018),
    new THREE.Vector2(0.295, 0.0),
    new THREE.Vector2(0.3, 0.018),
    new THREE.Vector2(0.3175, 0.048),
    new THREE.Vector2(0.3175, 0.072),
    new THREE.Vector2(0.088, 0.072),
  ];
  const wheelGeom = new THREE.LatheGeometry(wheelProfile, 26);
  wheelGeom.rotateX(Math.PI / 2);

  const gaugeHalfZ = (cfg.trackGaugeMm * MM_TO_SCENE) / 2; // 0.75 (150 mm)
  for (const ax of [-1.05, 1.05]) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.98, 18), steelMat);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(ax, 0.3, 0);
    drivetrainGroup.add(axle);

    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(wheelGeom, steelMat);
      wheel.position.set(ax, 0.3, side * gaugeHalfZ);
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.155), bronzeMat);
      wheel.add(spoke);
      drivetrainGroup.add(wheel);
      wheels.push(wheel);
    }

    const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 18), bronzeMat);
    sprocket.rotation.x = Math.PI / 2;
    sprocket.position.set(ax, 0.3, 0.36);
    drivetrainGroup.add(sprocket);
  }

  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.72, 20), motorMat);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(0, 0.62, 0.12);
  drivetrainGroup.add(motor);

  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.24, 14), batteryMat);
  chuck.rotation.z = Math.PI / 2;
  chuck.position.set(0.48, 0.62, 0.36);
  drivetrainGroup.add(chuck);

  root.add(
    basePlateGroup,
    sideRailsGroup,
    bulkheadsAndCradleGroup,
    electronicsDeckGroup,
    drivetrainGroup,
  );

  return {
    root,
    basePlateGroup,
    sideRailsGroup,
    bulkheadsAndCradleGroup,
    electronicsDeckGroup,
    drivetrainGroup,
    wheels,
  };
}

/**
 * Exporta a carenagem 3D aerodinâmica em formato STL ASCII em milímetros reais (1:1)
 * pronto para fatiamento em Cura / PrusaSlicer / Bambu Studio.
 */
export function exportAeroShellToStl(cfg: BlueprintConfig): string {
  const group = buildAeroBulletShellGroup(cfg);
  // Converte de unidades de cena (100 mm) para milímetros reais (×100) e rotaciona Z-up para impressão 3D padrão
  group.scale.set(100, 100, 100);
  group.rotation.x = Math.PI / 2;
  group.updateMatrixWorld(true);

  const exporter = new STLExporter();
  const stlString = exporter.parse(group, { binary: false });

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });

  return typeof stlString === 'string' ? stlString : '';
}
