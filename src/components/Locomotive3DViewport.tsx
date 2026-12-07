import { ChangeEvent, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import {
  Play,
  Pause,
  RotateCcw,
  Upload,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Box,
} from 'lucide-react';
import {
  CompetitionInputs,
  CompetitionSummary,
  TrialId,
  computeLiveTrialTelemetry,
} from '../utils/competitionSim';
import { DEFAULT_BLUEPRINT_CONFIG } from '../utils/locomotiveBlueprint';
import {
  buildAeroBulletShellGroup,
  buildMdfChassisExplodable,
} from '../utils/aeroShellGeometry';

interface Locomotive3DViewportProps {
  trial: TrialId;
  summary: CompetitionSummary;
  inputs: CompetitionInputs;
  selectedHelpersIdx: number;
  selectedElevIdx: number;
  onTimeUpdate?: (elapsedS: number) => void;
}

type CameraPreset = 'iso' | 'side' | 'front' | 'follow';

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Monta uma locomotiva T-12 articulada em escala (1 unidade = 100 mm = 1 dm):
 * - Comprimento: 3.50 (350 mm), Largura: 2.20 (220 mm), Altura: 2.00 (200 mm)
 * - Bitola oficial centro-a-centro das rodas: 1.50 (150 mm)
 * - Roda perfil R10: Ø 60,0 mm pista / Ø 63,5 mm flange
 * - Altura dos engates: 1.08 (108 mm)
 */
function buildProceduralT12(bodyColorHex = 0x2563eb): {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  sprockets: THREE.Object3D[];
  chuck: THREE.Object3D;
} {
  const root = new THREE.Group();
  root.name = 'Locomotiva_T12_Procedural';

  const wheels: THREE.Object3D[] = [];
  const sprockets: THREE.Object3D[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColorHex,
    metalness: 0.25,
    roughness: 0.42,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.55,
    roughness: 0.48,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.24,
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
  const darkWindowMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.7,
    roughness: 0.18,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Base inferior estrutural (com vão livre para rodas)
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 1.32), chassisMat);
  basePlate.position.set(0, 0.34, 0);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  // Silhueta extrudada da carenagem (D-locomotiva.pdf: 350 mm compr., 200 mm altura)
  const shellShape = new THREE.Shape();
  shellShape.moveTo(-1.75, 0.32);
  shellShape.lineTo(-1.75, 1.98);
  shellShape.lineTo(0.25, 1.98);
  shellShape.quadraticCurveTo(1.25, 1.95, 1.72, 0.82);
  shellShape.lineTo(1.75, 0.32);
  shellShape.closePath();

  const extrudeGeom = new THREE.ExtrudeGeometry(shellShape, {
    depth: 2.08,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  extrudeGeom.translate(0, 0, -1.04);

  // Casca com paredes abertas lateralmente simuladas via placas de teto e colunas + janelas escuras
  const shellMesh = new THREE.Mesh(extrudeGeom, bodyMat);
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  root.add(shellMesh);

  // Janelas laterais em ambos os lados
  for (const side of [-1, 1]) {
    const winRear = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.06), darkWindowMat);
    winRear.position.set(-1.18, 1.42, side * 1.07);
    root.add(winRear);

    const winMid = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.95, 0.06), darkWindowMat);
    winMid.position.set(-0.56, 1.2, side * 1.07);
    root.add(winMid);

    const winFront = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.06), darkWindowMat);
    winFront.position.set(0.32, 1.38, side * 1.07);
    winFront.rotation.z = -0.35;
    root.add(winFront);
  }

  // Farol dianteiro duplo
  for (const side of [-0.45, 0.45]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), glowMat);
    lamp.rotation.z = Math.PI / 2;
    lamp.position.set(1.74, 0.65, side);
    root.add(lamp);
  }

  // Conjunto de Rodas (LatheGeometry com sulco côncavo R10, pista Ø 60 mm e flange Ø 63,5 mm)
  // Raio pista = 0.300 (60.0 mm), Raio flange = 0.3175 (63.5 mm)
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
  const wheelGeom = new THREE.LatheGeometry(wheelProfile, 28);
  wheelGeom.rotateX(Math.PI / 2); // eixo de rotação ao longo de Z (bitola)

  const axlePositionsX = [-1.05, 1.05];
  const wheelY = 0.3; // pista toca exatamente y = 0 (topo do trilho)
  const gaugeHalfZ = 0.75; // 150 mm centro-a-centro (±75 mm)

  for (const ax of axlePositionsX) {
    // Eixo de aço
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.02, 18), steelMat);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(ax, wheelY, 0);
    root.add(axle);

    // Assentos de mancal na base
    for (const side of [-1, 1]) {
      const bearing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.14), chassisMat);
      bearing.position.set(ax, wheelY + 0.05, side * 0.94);
      root.add(bearing);

      const wheel = new THREE.Mesh(wheelGeom, steelMat);
      wheel.position.set(ax, wheelY, side * gaugeHalfZ);
      wheel.castShadow = true;
      // Marcador radial visível para evidenciar o giro da roda
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.155), bronzeMat);
      wheel.add(spoke);
      root.add(wheel);
      wheels.push(wheel);
    }

    // Coroa dentada #25 no eixo
    const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 20), bronzeMat);
    sprocket.rotation.x = Math.PI / 2;
    sprocket.position.set(ax, wheelY, 0.38);
    root.add(sprocket);
    sprockets.push(sprocket);
  }

  // Motor ALOBRAX central em destaque laranja + mandril 10 mm + pinhão 12T
  const motorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.72, 20), motorMat);
  motorBody.rotation.z = Math.PI / 2;
  motorBody.position.set(-0.05, 0.78, 0.12);
  root.add(motorBody);

  const chuck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.24, 14), chassisMat);
  chuck.rotation.z = Math.PI / 2;
  chuck.position.set(0.44, 0.78, 0.38);
  const pinion = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), bronzeMat);
  pinion.rotation.z = Math.PI / 2;
  pinion.position.set(0, 0.11, 0);
  chuck.add(pinion);
  root.add(chuck);

  // Engates dianteiro e traseiro a 108 mm (y = 1.08) do topo do trilho
  for (const dir of [-1, 1]) {
    const couplerStem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), chassisMat);
    couplerStem.position.set(dir * 1.88, 1.08, 0);
    root.add(couplerStem);

    const couplerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 14), steelMat);
    couplerHead.position.set(dir * 2.04, 1.08, 0);
    root.add(couplerHead);
  }

  return { root, wheels, sprockets, chuck };
}

function buildRailwayTrack(lengthUnits: number): THREE.Group {
  const track = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.28,
  });
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    metalness: 0.05,
    roughness: 0.88,
  });
  const bedMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.1,
    roughness: 0.9,
  });

  // Base de lastro
  const bed = new THREE.Mesh(new THREE.BoxGeometry(lengthUnits, 0.08, 2.5), bedMat);
  bed.position.set(0, -0.14, 0);
  bed.receiveShadow = true;
  track.add(bed);

  // Trilhos exatamente na bitola 150 mm (z = ±0.75) com topo em y = 0
  for (const side of [-0.75, 0.75]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(lengthUnits, 0.09, 0.07), railMat);
    rail.position.set(0, -0.045, side);
    rail.receiveShadow = true;
    track.add(rail);
  }

  // Dormentes espaçados a cada 0.85
  const count = Math.floor(lengthUnits / 0.85);
  for (let i = 0; i <= count; i++) {
    const x = -lengthUnits / 2 + i * 0.85;
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 2.05), sleeperMat);
    sleeper.position.set(x, -0.09, 0);
    sleeper.receiveShadow = true;
    track.add(sleeper);
  }

  return track;
}

function buildHelperWagon(loadKg: number): THREE.Group {
  const wagon = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.45 });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.2, roughness: 0.5 });
  const weightMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.65, roughness: 0.35 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.75), frameMat);
  deck.position.set(0, 0.48, 0);
  deck.castShadow = true;
  wagon.add(deck);

  const tub = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.36, 1.55), bedMat);
  tub.position.set(0, 0.73, 0);
  tub.castShadow = true;
  wagon.add(tub);

  // Barras de lastro proporcionais à carga (0 a 20 kg)
  const plateCount = Math.min(10, Math.ceil(loadKg / 2));
  for (let i = 0; i < plateCount; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 1.25), weightMat);
    bar.position.set(-0.9 + col * 0.45, 0.98 + row * 0.18, 0);
    bar.castShadow = true;
    wagon.add(bar);
  }

  // Rodas na mesma bitola 150 mm
  for (const ax of [-0.85, 0.85]) {
    for (const side of [-0.75, 0.75]) {
      const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 20), wheelMat);
      wMesh.rotation.x = Math.PI / 2;
      wMesh.position.set(ax, 0.28, side);
      wagon.add(wMesh);
    }
  }

  // Barra de engate na frente (+X) do vagão conectando ao engate TRASEIRO da locomotiva (y = 1.08)
  const hitchRise = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.16), frameMat);
  hitchRise.position.set(1.3, 0.96, 0);
  wagon.add(hitchRise);

  const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), frameMat);
  hitch.position.set(1.42, 1.08, 0);
  wagon.add(hitch);

  const hitchPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.3 }),
  );
  hitchPin.position.set(1.46, 1.08, 0);
  wagon.add(hitchPin);

  return wagon;
}

export function Locomotive3DViewport({
  trial,
  summary,
  inputs,
  selectedHelpersIdx,
  selectedElevIdx,
  onTimeUpdate,
}: Locomotive3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [playing, setPlaying] = useState(true);
  const [speedMult, setSpeedMult] = useState(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [dockOpen, setDockOpen] = useState(true);

  // Estado de modelo na pista: padrão CAD, híbrido Aero-Trem (MDF+3D) ou arquivo importado
  const [modelMode, setModelMode] = useState<'standard' | 'aero' | 'imported'>('standard');
  const [importedName, setImportedName] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [clipNames, setClipNames] = useState<string[]>([]);
  const [activeClipIdx, setActiveClipIdx] = useState<number>(0);
  const [modelScale, setModelScale] = useState<number>(1);
  const [rotXDeg, setRotXDeg] = useState<number>(0);
  const [rotYDeg, setRotYDeg] = useState<number>(0);
  const [rotZDeg, setRotZDeg] = useState<number>(0);
  const [sceneStatusText, setSceneStatusText] = useState<string>('T-12 CAD · Bitola 150 mm');
  const [hudSpeedText, setHudSpeedText] = useState<string>('0.00 km/h');

  const runtimeRef = useRef<{
    trial: TrialId;
    summary: CompetitionSummary;
    inputs: CompetitionInputs;
    selectedHelpersIdx: number;
    selectedElevIdx: number;
    playing: boolean;
    speedMult: number;
    cameraPreset: CameraPreset;
    modelMode: 'standard' | 'aero' | 'imported';
    modelScale: number;
    rotXDeg: number;
    rotYDeg: number;
    rotZDeg: number;
    elapsed: number;
    cameraDirty: boolean;
    resetRequest: boolean;
    onTimeUpdate?: (elapsedS: number) => void;
    // Referências Three.js manipuladas por handlers externos
    loadCustomFile?: (file: File) => void;
    selectClip?: (idx: number) => void;
  }>({
    trial,
    summary,
    inputs,
    selectedHelpersIdx,
    selectedElevIdx,
    playing,
    speedMult,
    cameraPreset,
    modelMode,
    modelScale,
    rotXDeg,
    rotYDeg,
    rotZDeg,
    elapsed: 0,
    cameraDirty: true,
    resetRequest: false,
    onTimeUpdate,
  });

  runtimeRef.current.trial = trial;
  runtimeRef.current.summary = summary;
  runtimeRef.current.inputs = inputs;
  runtimeRef.current.selectedHelpersIdx = selectedHelpersIdx;
  runtimeRef.current.selectedElevIdx = selectedElevIdx;
  runtimeRef.current.playing = playing;
  runtimeRef.current.speedMult = speedMult;
  runtimeRef.current.modelMode = modelMode;
  runtimeRef.current.modelScale = modelScale;
  runtimeRef.current.rotXDeg = rotXDeg;
  runtimeRef.current.rotYDeg = rotYDeg;
  runtimeRef.current.rotZDeg = rotZDeg;
  runtimeRef.current.onTimeUpdate = onTimeUpdate;

  useEffect(() => {
    runtimeRef.current.elapsed = 0;
    runtimeRef.current.cameraPreset = cameraPreset;
    runtimeRef.current.cameraDirty = true;
    onTimeUpdate?.(0);
  }, [trial, selectedHelpersIdx, selectedElevIdx]);

  useEffect(() => {
    const live = computeLiveTrialTelemetry(
      trial,
      summary,
      inputs,
      selectedHelpersIdx,
      selectedElevIdx,
      runtimeRef.current.elapsed,
    );
    setHudSpeedText(
      `${live.speedKmh.toFixed(2)} km/h · ${live.distanceM.toFixed(2)}/${live.targetDistanceM.toFixed(2)} m · ${live.currentA.toFixed(1)} A`,
    );
  }, [trial, summary, inputs, selectedHelpersIdx, selectedElevIdx]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 28, 72);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    camera.position.set(10, 7.5, 13);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.9);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
    dirLight.position.set(14, 22, 16);
    dirLight.castShadow = !isSoftwareGl;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 65;
    dirLight.shadow.camera.left = -22;
    dirLight.shadow.camera.right = 22;
    dirLight.shadow.camera.top = 18;
    dirLight.shadow.camera.bottom = -18;
    scene.add(dirLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI * 0.49;

    // Piso da arena de ensaio
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92, metalness: 0.05 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.18;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(64, 32, 0x334155, 0x1e293b);
    grid.position.y = -0.175;
    scene.add(grid);

    // Grupo dinâmico da prova (trilhos, rampa, vagão, pórtico ou cabo de guerra)
    const arenaGroup = new THREE.Group();
    scene.add(arenaGroup);

    // Nossa locomotiva (wrapper que alterna entre procedural e modelo importado)
    const playerCarrier = new THREE.Group();
    arenaGroup.add(playerCarrier);

    const proceduralRig = buildProceduralT12(0x2563eb);
    playerCarrier.add(proceduralRig.root);

    // Chassi MDF com encaixes + carenagem avião/trem-bala construída via planta executiva
    const aeroPivot = new THREE.Group();
    const aeroChassis = buildMdfChassisExplodable(DEFAULT_BLUEPRINT_CONFIG);
    const aeroShell = buildAeroBulletShellGroup(DEFAULT_BLUEPRINT_CONFIG);
    aeroPivot.add(aeroChassis.root, aeroShell);
    aeroPivot.visible = false;
    playerCarrier.add(aeroPivot);

    // Sub-wrapper onde o modelo 3D importado é acoplado
    const importedPivot = new THREE.Group();
    importedPivot.visible = false;
    playerCarrier.add(importedPivot);

    let importedModelObj: THREE.Object3D | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let loadedClips: THREE.AnimationClip[] = [];
    let currentAction: THREE.AnimationAction | null = null;

    // Carregamento dinâmico da cena específica da prova atual
    let activeTrialTag = '';
    let wagonGroup: THREE.Group | null = null;
    let opponentCarrier: THREE.Group | null = null;
    let opponentRig: ReturnType<typeof buildProceduralT12> | null = null;
    let cableMesh: THREE.Mesh | null = null;
    let trackPivot: THREE.Group = new THREE.Group();

    const rebuildArena = (
      currentTrial: TrialId,
      compSummary: CompetitionSummary,
      helpersIdx: number,
      elevIdx: number,
    ) => {
      // Remove tudo de arenaGroup mantendo playerCarrier
      for (let i = arenaGroup.children.length - 1; i >= 0; i--) {
        const child = arenaGroup.children[i];
        if (child !== playerCarrier) {
          arenaGroup.remove(child);
        }
      }

      wagonGroup = null;
      opponentCarrier = null;
      opponentRig = null;
      cableMesh = null;

      trackPivot = new THREE.Group();
      arenaGroup.add(trackPivot);
      trackPivot.add(playerCarrier);
      playerCarrier.position.set(0, 0, 0);
      playerCarrier.rotation.set(0, 0, 0);

      if (currentTrial === 'helpers') {
        const stage = compSummary.helpers.stages[helpersIdx] ?? compSummary.helpers.stages[0];
        const railTrack = buildRailwayTrack(28);
        trackPivot.add(railTrack);

        wagonGroup = buildHelperWagon(stage.loadKg);
        trackPivot.add(wagonGroup);

        // Marcadores 0 m e 2.00 m
        const postMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.4 });
        const finishPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), postMat);
        finishPost.position.set(11.5, 1.0, -1.3);
        trackPivot.add(finishPost);
      } else if (currentTrial === 'elevation') {
        const stage = compSummary.elevation.stages[elevIdx] ?? compSummary.elevation.stages[0];
        const rad = (stage.angleDeg * Math.PI) / 180;
        const rampLen = 25;
        const railTrack = buildRailwayTrack(rampLen);
        railTrack.position.set(rampLen / 2, 0, 0);
        trackPivot.add(railTrack);
        trackPivot.position.set(-12.5, 0.18, 0);
        trackPivot.rotation.z = rad;

        const goalMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.5 });
        const goalPillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.14), goalMat);
        goalPillar.position.set(22.5, 1.1, -1.3);
        trackPivot.add(goalPillar);

        // Cavalete estrutural vertical no solo para apoiar a extremidade elevada da rampa
        const endXWorld = -12.5 + Math.cos(rad) * (rampLen - 1);
        const endYWorld = 0.18 + Math.sin(rad) * (rampLen - 1);
        const standH = Math.max(0.2, endYWorld + 0.18);
        const standMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.35, standH, 2.0), standMat);
        stand.position.set(endXWorld, standH / 2 - 0.18, 0);
        arenaGroup.add(stand);
      } else if (currentTrial === 'acceleration') {
        const railTrack = buildRailwayTrack(32);
        trackPivot.add(railTrack);

        // Pórtico fotoelétrico em +12.5 (2.5 m após largada em -12.5)
        const gateMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.5 });
        const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), gateMat);
        leftPost.position.set(12.5, 1.2, -1.4);
        const rightPost = leftPost.clone();
        rightPost.position.set(12.5, 1.2, 1.4);
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.96), gateMat);
        topBar.position.set(12.5, 2.45, 0);
        trackPivot.add(leftPost, rightPost, topBar);
      } else {
        // Cabo de guerra 3,00 m (vitória a ±1,20 m = ±12 unidades)
        const railTrack = buildRailwayTrack(34);
        trackPivot.add(railTrack);

        const winMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.45 });
        const markL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.7), winMat);
        markL.position.set(-12, 0.02, 0);
        const markR = markL.clone();
        markR.position.set(12, 0.02, 0);
        const centerMark = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.12, 2.7),
          new THREE.MeshStandardMaterial({ color: 0xfacc15 }),
        );
        centerMark.position.set(0, 0.02, 0);
        trackPivot.add(markL, markR, centerMark);

        opponentRig = buildProceduralT12(0xdc2626);
        opponentCarrier = new THREE.Group();
        opponentCarrier.add(opponentRig.root);
        opponentCarrier.rotation.y = Math.PI;
        trackPivot.add(opponentCarrier);

        cableMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 1, 10),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 }),
        );
        cableMesh.rotation.z = Math.PI / 2;
        cableMesh.position.set(0, 1.08, 0);
        trackPivot.add(cableMesh);
      }
    };

    const disposeImported = () => {
      if (mixer) {
        mixer.stopAllAction();
        mixer = null;
      }
      currentAction = null;
      loadedClips = [];
      if (importedModelObj) {
        importedPivot.remove(importedModelObj);
        importedModelObj.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.geometry.dispose();
          }
        });
        importedModelObj = null;
      }
    };

    const normalizeAndMountImported = (
      obj: THREE.Object3D,
      clips: THREE.AnimationClip[],
      fileName: string,
    ) => {
      disposeImported();
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      // Normaliza comprimento principal para ~3.5 unidades (350 mm) encaixando sobre a bitola 150 mm
      const normScale = 3.5 / maxDim;
      obj.scale.multiplyScalar(normScale);

      obj.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(obj);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);

      // Centraliza em X e Z, e apoia o fundo (min.y) exatamente no topo do trilho (y = 0)
      obj.position.x -= scaledCenter.x;
      obj.position.z -= scaledCenter.z;
      obj.position.y -= scaledBox.min.y;

      obj.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = !isSoftwareGl;
          child.receiveShadow = true;
        }
      });

      importedModelObj = obj;
      importedPivot.add(obj);

      if (clips.length > 0) {
        mixer = new THREE.AnimationMixer(obj);
        loadedClips = clips;
        currentAction = mixer.clipAction(clips[0]);
        currentAction.play();
        setClipNames(clips.map((c, idx) => c.name || `Animação ${idx + 1}`));
        setActiveClipIdx(0);
      } else {
        setClipNames([]);
        setActiveClipIdx(0);
      }

      const animLabel =
        clips.length === 1 ? '1 animação' : `${clips.length} animações`;
      setImportedName(fileName);
      setModelMode('imported');
      setImportError(null);
      setSceneStatusText(`${fileName} (${animLabel})`);
    };

    runtimeRef.current.selectClip = (idx: number) => {
      if (!mixer || !loadedClips[idx]) return;
      if (currentAction) currentAction.stop();
      currentAction = mixer.clipAction(loadedClips[idx]);
      currentAction.reset().play();
      setActiveClipIdx(idx);
    };

    runtimeRef.current.loadCustomFile = async (file: File) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const url = URL.createObjectURL(file);
      try {
        if (ext === 'glb' || ext === 'gltf') {
          const loader = new GLTFLoader();
          const gltf = await loader.loadAsync(url);
          normalizeAndMountImported(gltf.scene, gltf.animations || [], file.name);
        } else if (ext === 'stl') {
          const loader = new STLLoader();
          const geom = await loader.loadAsync(url);
          geom.computeVertexNormals();
          const mat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            metalness: 0.35,
            roughness: 0.38,
            side: THREE.DoubleSide,
          });
          const mesh = new THREE.Mesh(geom, mat);
          normalizeAndMountImported(mesh, [], file.name);
        } else if (ext === 'obj') {
          const loader = new OBJLoader();
          const group = await loader.loadAsync(url);
          group.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.material = new THREE.MeshStandardMaterial({
                color: 0x38bdf8,
                metalness: 0.3,
                roughness: 0.42,
                side: THREE.DoubleSide,
              });
            }
          });
          normalizeAndMountImported(group, [], file.name);
        } else {
          setImportError('Formato não suportado. Envie arquivos .glb, .gltf, .stl ou .obj.');
        }
      } catch {
        setImportError('Falha ao interpretar o arquivo 3D. Verifique se a geometria está válida.');
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let frameId = 0;
    let lastTs = performance.now();
    let lastTelemetryPush = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const applyCameraPreset = (preset: CameraPreset, followX: number, followY: number) => {
      if (preset === 'iso') {
        camera.position.set(11, 8.8, 19);
        controls.target.set(0, 1.2, 0);
      } else if (preset === 'side') {
        camera.position.set(0, 3.6, 22);
        controls.target.set(0, 1.2, 0);
      } else if (preset === 'front') {
        camera.position.set(16, 2.8, 0);
        controls.target.set(0, 0.85, 0);
      } else if (preset === 'follow') {
        camera.position.set(followX - 5.2, followY + 3.2, 6.2);
        controls.target.set(followX + 1.0, followY + 0.8, 0);
      }
      controls.update();
    };

    const stepAndRender = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const r = runtimeRef.current;
      const tag = `${r.trial}-${r.selectedHelpersIdx}-${r.selectedElevIdx}-${r.summary.totalScore}-${r.inputs.drivetrain.axleSprocketTeeth}-${r.inputs.drivetrain.motorPinionTeeth}-${r.inputs.drivetrain.pwmDutyPercent}`;
      if (tag !== activeTrialTag) {
        activeTrialTag = tag;
        rebuildArena(r.trial, r.summary, r.selectedHelpersIdx, r.selectedElevIdx);
      }

      if (r.resetRequest) {
        r.elapsed = 0;
        r.resetRequest = false;
        lastTelemetryPush = 0;
        r.onTimeUpdate?.(0);
      }

      // Alternância entre T-12 padrão, híbrido Aero-Trem (MDF+3D) e modelo importado
      const showImported = r.modelMode === 'imported' && importedModelObj !== null;
      const showAero = r.modelMode === 'aero';
      proceduralRig.root.visible = !showImported && !showAero;
      aeroPivot.visible = showAero;
      importedPivot.visible = showImported;
      if (showImported) {
        importedPivot.scale.setScalar(r.modelScale);
        importedPivot.rotation.set(
          (r.rotXDeg * Math.PI) / 180,
          (r.rotYDeg * Math.PI) / 180,
          (r.rotZDeg * Math.PI) / 180,
        );
      }

      if (r.playing) {
        r.elapsed += dt * r.speedMult;
        if (mixer && showImported) {
          mixer.update(dt * r.speedMult);
        }
      }

      const live = computeLiveTrialTelemetry(
        r.trial,
        r.summary,
        r.inputs,
        r.selectedHelpersIdx,
        r.selectedElevIdx,
        r.elapsed,
      );

      if (now - lastTelemetryPush >= 120) {
        lastTelemetryPush = now;
        setHudSpeedText(
          `${live.speedKmh.toFixed(2)} km/h · ${live.distanceM.toFixed(2)}/${live.targetDistanceM.toFixed(2)} m · ${live.currentA.toFixed(1)} A`,
        );
        r.onTimeUpdate?.(r.elapsed);
      }

      let locoLocalX = 0;
      let wheelSpin = -live.wheelSpinRad;

      if (r.trial === 'helpers') {
        locoLocalX = -7.6 + live.moveFrac * 17.5;
        playerCarrier.position.set(locoLocalX, 0, 0);
        if (wagonGroup) {
          // Engate traseiro da locomotiva (-2.04) acoplado ao engate dianteiro do vagão (+1.42)
          wagonGroup.position.set(locoLocalX - 3.46, 0, 0);
        }
      } else if (r.trial === 'elevation') {
        locoLocalX = 2.6 + live.moveFrac * 18.2;
        playerCarrier.position.set(locoLocalX, 0, 0);
      } else if (r.trial === 'acceleration') {
        locoLocalX = -12.5 + live.moveFrac * 25.0;
        playerCarrier.position.set(locoLocalX, 0, 0);
      } else {
        // Cabo de guerra
        const shift = live.moveFrac * 8.2;
        locoLocalX = -4.2 + shift;
        const oppX = 4.2 + shift;
        wheelSpin = -shift * 2.4;

        playerCarrier.position.set(locoLocalX, 0, 0);
        if (opponentCarrier) {
          opponentCarrier.position.set(oppX, 0, 0);
        }
        if (cableMesh) {
          const span = Math.max(0.4, oppX - locoLocalX - 3.9);
          cableMesh.scale.set(1, span, 1);
          cableMesh.position.set((locoLocalX + oppX) / 2, 1.08, 0);
        }
        if (opponentRig) {
          for (const wMesh of opponentRig.wheels) wMesh.rotation.z = -wheelSpin;
        }
      }

      // Gira rodas, coroas e mandril da locomotiva procedural e das rodas do conjunto Aero-Trem
      for (const wMesh of proceduralRig.wheels) wMesh.rotation.z = wheelSpin;
      for (const sMesh of proceduralRig.sprockets) sMesh.rotation.z = wheelSpin;
      proceduralRig.chuck.rotation.x = wheelSpin * 3;
      for (const wMesh of aeroChassis.wheels) wMesh.rotation.z = wheelSpin;

      if (r.cameraDirty || r.cameraPreset === 'follow') {
        const worldPos = new THREE.Vector3();
        playerCarrier.getWorldPosition(worldPos);
        applyCameraPreset(r.cameraPreset, worldPos.x, worldPos.y);
        r.cameraDirty = false;
      } else {
        controls.update();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(stepAndRender);
      } else {
        frameId = requestAnimationFrame(stepAndRender);
      }
    };

    if (isSoftwareGl) {
      frameId = requestAnimationFrame(stepAndRender);
    } else {
      frameId = requestAnimationFrame(stepAndRender);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      disposeImported();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && runtimeRef.current.loadCustomFile) {
      runtimeRef.current.loadCustomFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="border border-slate-200 rounded-md overflow-hidden bg-slate-900">
      {/* Barra superior sólida sem backdrop-blur para não interferir com WebGL */}
      <div className="px-4 py-2.5 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
          <Box className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-slate-100">Viewport 3D PBR</span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-300" data-testid="three-status-label">
            {sceneStatusText}
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-amber-300 font-semibold tabular-nums" data-testid="three-live-speed">
            {hudSpeedText}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'iso', label: 'Isométrica' },
              { id: 'side', label: 'Lateral' },
              { id: 'front', label: 'Bitola 150 mm' },
              { id: 'follow', label: 'Acompanhar' },
            ] as const
          ).map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => {
                setCameraPreset(cam.id);
                runtimeRef.current.cameraPreset = cam.id;
                runtimeRef.current.cameraDirty = true;
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-sm transition-colors ${
                cameraPreset === cam.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </div>

      {/* Área limpa de renderização WebGL sem sobreposição com blur */}
      <div
        ref={mountRef}
        data-testid="three-canvas-mount"
        className="w-full h-[460px] bg-slate-900 select-none"
      />

      {/* Dock de controle colapsável abaixo do viewport */}
      <div className="bg-white border-t border-slate-200">
        <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md transition-colors"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{playing ? 'Pausar 3D' : 'Executar 3D'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                runtimeRef.current.elapsed = 0;
                runtimeRef.current.resetRequest = true;
                onTimeUpdate?.(0);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar</span>
            </button>

            <select
              aria-label="Velocidade da animação 3D"
              value={speedMult}
              onChange={(e) => setSpeedMult(Number(e.target.value))}
              className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 text-slate-800 rounded-md"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1.0x</option>
              <option value={2}>2.0x</option>
            </select>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-md cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Importar Modelo 3D (.glb / .gltf / .stl / .obj)</span>
              <input
                type="file"
                accept=".glb,.gltf,.stl,.obj"
                onChange={handleFileChange}
                data-testid="import-3d-input"
                className="sr-only"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => setDockOpen((d) => !d)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 rounded-md"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Ajustes do Modelo & Animação</span>
            {dockOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {dockOpen && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-4 items-center text-xs">
            <div className="md:col-span-5 space-y-1">
              <p className="font-semibold text-slate-800">Fonte do Modelo na Pista</p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setModelMode('standard');
                    setSceneStatusText('T-12 CAD · Bitola 150 mm');
                  }}
                  className={`px-2.5 py-1.5 rounded-md font-medium border ${
                    modelMode === 'standard'
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  T-12 Padrão
                </button>
                <button
                  type="button"
                  data-testid="select-aero-model"
                  onClick={() => {
                    setModelMode('aero');
                    setSceneStatusText('T-12 Aero-Trem (MDF + Shinkansen)');
                  }}
                  className={`px-2.5 py-1.5 rounded-md font-medium border ${
                    modelMode === 'aero'
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Aero-Trem (Avião/Trem-Bala)
                </button>
                <button
                  type="button"
                  disabled={!importedName}
                  onClick={() => {
                    if (importedName) {
                      setModelMode('imported');
                      const animLabel =
                        clipNames.length === 1 ? '1 animação' : `${clipNames.length} animações`;
                      setSceneStatusText(`${importedName} (${animLabel})`);
                    }
                  }}
                  className={`px-2.5 py-1.5 rounded-md font-medium border truncate max-w-[160px] ${
                    modelMode === 'imported'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-slate-700 border-slate-300 disabled:opacity-45'
                  }`}
                >
                  {importedName ? importedName : 'Nenhum importado'}
                </button>
              </div>
              {importError && <p className="text-rose-700 font-medium">{importError}</p>}
            </div>

            <div className="md:col-span-3 space-y-1">
              <label htmlFor="clip-select" className="block font-semibold text-slate-800">
                Clipe de Animação Embutida (GLB / GLTF)
              </label>
              <select
                id="clip-select"
                disabled={clipNames.length === 0 || modelMode !== 'imported'}
                value={activeClipIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  runtimeRef.current.selectClip?.(idx);
                }}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-mono text-xs disabled:bg-slate-100"
              >
                {clipNames.length === 0 ? (
                  <option value={0}>Animação procedural de rodas e eixos</option>
                ) : (
                  clipNames.map((name, i) => (
                    <option key={`${name}-${i}`} value={i}>
                      {name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">Orientação e Escala (Importado)</span>
                <span className="font-mono text-slate-600">{modelScale.toFixed(2)}x</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="range"
                  aria-label="Escala do modelo importado"
                  min={0.4}
                  max={2.0}
                  step={0.05}
                  value={modelScale}
                  disabled={modelMode !== 'imported'}
                  onChange={(e) => setModelScale(Number(e.target.value))}
                  className="w-24 accent-amber-600"
                />
                <button
                  type="button"
                  disabled={modelMode !== 'imported'}
                  onClick={() => setRotXDeg((d) => (d + 90) % 360)}
                  className="px-2 py-1 bg-white border border-slate-300 rounded-sm font-mono disabled:opacity-45"
                >
                  X:{rotXDeg}°
                </button>
                <button
                  type="button"
                  disabled={modelMode !== 'imported'}
                  onClick={() => setRotYDeg((d) => (d + 90) % 360)}
                  className="px-2 py-1 bg-white border border-slate-300 rounded-sm font-mono disabled:opacity-45"
                >
                  Y:{rotYDeg}°
                </button>
                <button
                  type="button"
                  disabled={modelMode !== 'imported'}
                  onClick={() => setRotZDeg((d) => (d + 90) % 360)}
                  className="px-2 py-1 bg-white border border-slate-300 rounded-sm font-mono disabled:opacity-45"
                >
                  Z:{rotZDeg}°
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
