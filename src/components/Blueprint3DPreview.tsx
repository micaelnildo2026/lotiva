import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Box, Eye, Layers } from 'lucide-react';
import { BlueprintConfig } from '../utils/locomotiveBlueprint';
import {
  buildAeroBulletShellGroup,
  buildMdfChassisExplodable,
} from '../utils/aeroShellGeometry';

interface Blueprint3DPreviewProps {
  config: BlueprintConfig;
}

type BlueprintCam = 'iso' | 'side' | 'top' | 'front';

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

export function Blueprint3DPreview({ config }: Blueprint3DPreviewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [explodePct, setExplodePct] = useState<number>(35);
  const [showShell, setShowShell] = useState(true);
  const [showMdf, setShowMdf] = useState(true);
  const [showHardware, setShowHardware] = useState(true);
  const [xrayShell, setXrayShell] = useState(false);
  const [camPreset, setCamPreset] = useState<BlueprintCam>('iso');

  const ctrlRef = useRef<{
    rebuildScene?: (cfg: BlueprintConfig, xray: boolean) => void;
    updateExplodeAndLayers?: (
      explode: number,
      shellOn: boolean,
      mdfOn: boolean,
      hwOn: boolean,
    ) => void;
    setCamera?: (preset: BlueprintCam) => void;
  }>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const w = Math.max(320, container.clientWidth);
    const h = 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 14, 34);

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 80);
    camera.position.set(4.8, 3.6, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.95);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffbeb, 2.2);
    key.position.set(6, 10, 7);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    // Piso e trilho 150 mm de referência
    const grid = new THREE.GridHelper(18, 18, 0x334155, 0x1e293b);
    grid.position.y = -0.02;
    scene.add(grid);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
    for (const side of [-0.75, 0.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(8, 0.08, 0.06), railMat);
      rail.position.set(0, -0.04, side);
      scene.add(rail);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 1.1, 0);
    controls.update();

    const assemblyRoot = new THREE.Group();
    scene.add(assemblyRoot);

    let mdfRig: ReturnType<typeof buildMdfChassisExplodable> | null = null;
    let aeroShell: THREE.Group | null = null;

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;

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
          frameId = window.setTimeout(cb, 50);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const disposeGroup = (grp: THREE.Object3D | null) => {
      if (!grp) return;
      assemblyRoot.remove(grp);
      grp.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    };

    const applyLayers = (explode: number, shellOn: boolean, mdfOn: boolean, hwOn: boolean) => {
      const f = explode / 100;
      if (aeroShell) {
        aeroShell.visible = shellOn;
        aeroShell.position.y = f * 1.95;
      }
      if (mdfRig) {
        mdfRig.basePlateGroup.visible = mdfOn;
        mdfRig.sideRailsGroup.visible = mdfOn;
        mdfRig.bulkheadsAndCradleGroup.visible = mdfOn;
        mdfRig.electronicsDeckGroup.visible = mdfOn && hwOn;
        mdfRig.drivetrainGroup.visible = hwOn;

        mdfRig.basePlateGroup.position.y = f * 0.25;
        mdfRig.sideRailsGroup.position.y = f * 0.52;
        mdfRig.bulkheadsAndCradleGroup.position.y = f * 0.78;
        mdfRig.electronicsDeckGroup.position.y = f * 1.15;
        mdfRig.drivetrainGroup.position.y = 0;
      }
      requestRender();
    };

    const rebuild = (cfg: BlueprintConfig, xray: boolean) => {
      disposeGroup(mdfRig?.root ?? null);
      disposeGroup(aeroShell);
      mdfRig = buildMdfChassisExplodable(cfg);
      aeroShell = buildAeroBulletShellGroup(cfg, { xray });
      assemblyRoot.add(mdfRig.root, aeroShell);
      applyLayers(explodePct, showShell, showMdf, showHardware);
    };

    ctrlRef.current.rebuildScene = rebuild;
    ctrlRef.current.updateExplodeAndLayers = applyLayers;
    ctrlRef.current.setCamera = (preset: BlueprintCam) => {
      if (preset === 'iso') {
        camera.position.set(4.8, 3.6, 5.4);
        controls.target.set(0, 1.1, 0);
      } else if (preset === 'side') {
        camera.position.set(0, 1.4, 6.8);
        controls.target.set(0, 1.1, 0);
      } else if (preset === 'top') {
        camera.position.set(0, 6.8, 0.01);
        controls.target.set(0, 0.9, 0);
      } else {
        camera.position.set(5.4, 1.25, 0);
        controls.target.set(0, 1.0, 0);
      }
      requestRender();
    };

    controls.addEventListener('change', requestRender);

    const handleResize = () => {
      if (!container) return;
      const nw = Math.max(320, container.clientWidth);
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    rebuild(config, xrayShell);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', requestRender);
      disposeGroup(mdfRig?.root ?? null);
      disposeGroup(aeroShell);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    ctrlRef.current.rebuildScene?.(config, xrayShell);
  }, [config, xrayShell]);

  useEffect(() => {
    ctrlRef.current.updateExplodeAndLayers?.(explodePct, showShell, showMdf, showHardware);
  }, [explodePct, showShell, showMdf, showHardware]);

  return (
    <div className="border border-slate-200 rounded-md overflow-hidden bg-slate-900">
      <div className="px-4 py-2.5 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-2 text-xs font-mono">
          <Box className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-slate-100">
            Conjunto 3D Explodido: Base MDF ({config.mdfThicknessMm} mm) + Carenagem Avião/Trem-Bala
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'iso', label: 'Isométrica 3/4' },
              { id: 'side', label: 'Perfil Aero' },
              { id: 'top', label: 'Planta Superior' },
              { id: 'front', label: 'Frontal 150 mm' },
            ] as const
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCamPreset(c.id);
                ctrlRef.current.setCamera?.(c.id);
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-sm transition-colors ${
                camPreset === c.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={mountRef} data-testid="blueprint-3d-mount" className="w-full h-[440px] bg-slate-900" />

      <div className="bg-white border-t border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <label htmlFor="explode-slider" className="font-semibold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-blue-700" />
            <span>Vista Explodida:</span>
          </label>
          <input
            id="explode-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={explodePct}
            onChange={(e) => setExplodePct(Number(e.target.value))}
            className="w-36 accent-blue-700"
          />
          <span className="font-mono tabular-nums text-slate-700 w-10">{explodePct}%</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowShell((v) => !v)}
            className={`px-2.5 py-1.5 rounded-md font-medium border ${
              showShell
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-slate-50 text-slate-600 border-slate-300'
            }`}
          >
            Carcaça 3D Aero
          </button>
          <button
            type="button"
            onClick={() => setShowMdf((v) => !v)}
            className={`px-2.5 py-1.5 rounded-md font-medium border ${
              showMdf
                ? 'bg-amber-700 text-white border-amber-700'
                : 'bg-slate-50 text-slate-600 border-slate-300'
            }`}
          >
            Base MDF Encaixes
          </button>
          <button
            type="button"
            onClick={() => setShowHardware((v) => !v)}
            className={`px-2.5 py-1.5 rounded-md font-medium border ${
              showHardware
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-600 border-slate-300'
            }`}
          >
            Motor + Rodados 150mm
          </button>
          <button
            type="button"
            onClick={() => setXrayShell((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-medium border ${
              xrayShell
                ? 'bg-blue-50 text-blue-800 border-blue-400'
                : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Raio-X Carenagem</span>
          </button>
        </div>
      </div>
    </div>
  );
}
