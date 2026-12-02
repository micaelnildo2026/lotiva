import { useState } from 'react';
import { Download, Scissors, Box, CheckCircle2 } from 'lucide-react';
import {
  BlueprintConfig,
  DEFAULT_BLUEPRINT_CONFIG,
  buildAerodynamicShellProfile,
  computeAeroMetrics,
  generateMdfLaserSvg,
  getMdfPartsList,
} from '../utils/locomotiveBlueprint';
import { exportAeroShellToStl } from '../utils/aeroShellGeometry';
import { Blueprint3DPreview } from './Blueprint3DPreview';
import { BlueprintIllustration } from './BlueprintIllustration';
import { RealisticMechanismShowcase } from './RealisticMechanismShowcase';

interface BlueprintSectionProps {
  config?: BlueprintConfig;
  onChangeConfig?: (next: BlueprintConfig) => void;
}

export function BlueprintSection({
  config: controlledConfig,
  onChangeConfig,
}: BlueprintSectionProps) {
  const [localConfig, setLocalConfig] = useState<BlueprintConfig>(DEFAULT_BLUEPRINT_CONFIG);
  const config = controlledConfig ?? localConfig;
  const setConfig = (next: BlueprintConfig) => {
    if (onChangeConfig) {
      onChangeConfig(next);
    } else {
      setLocalConfig(next);
    }
  };
  const [exportingStl, setExportingStl] = useState(false);

  const metrics = computeAeroMetrics(config);
  const mdfParts = getMdfPartsList(config);
  const stations = buildAerodynamicShellProfile(config);

  const handleDownloadMdfSvg = () => {
    const svg = generateMdfLaserSvg(config);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planta_corte_laser_mdf_${config.mdfThicknessMm}mm_t12.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadStl = () => {
    setExportingStl(true);
    try {
      const stl = exportAeroShellToStl(config);
      const blob = new Blob([stl], { type: 'model/stl;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `carcaca_aerodinamica_t12_${config.aeroProfile}.stl`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingStl(false);
    }
  };

  // Gera polígono SVG da vista lateral aerodinâmica a partir das estações matemáticas reais
  const mapXRightNose = (xMm: number) => 225 + xMm * 1.05;
  const sideY = (yAboveBaseMm: number) => 176 - (32 + yAboveBaseMm) * 0.85;

  const sideTopPts = stations.map((s) => `${mapXRightNose(s.xMm).toFixed(1)},${sideY(s.roofHeightMm).toFixed(1)}`);
  const sideBotPts = [...stations]
    .reverse()
    .map((s) => `${mapXRightNose(s.xMm).toFixed(1)},${sideY(s.bellyCutMm).toFixed(1)}`);
  const sideShellPath = `M ${sideTopPts.join(' L ')} L ${sideBotPts.join(' L ')} Z`;

  // Gera polígono SVG da planta superior (largura 216 mm)
  const topUpperPts = stations.map(
    (s) => `${mapXRightNose(s.xMm).toFixed(1)},${(110 - s.halfWidthMm * 0.72).toFixed(1)}`,
  );
  const topLowerPts = [...stations]
    .reverse()
    .map((s) => `${mapXRightNose(s.xMm).toFixed(1)},${(110 + s.halfWidthMm * 0.72).toFixed(1)}`);
  const topShellPath = `M ${topUpperPts.join(' L ')} L ${topLowerPts.join(' L ')} Z`;

  return (
    <section
      id="planta-construcao"
      className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-8"
    >
      {/* Cabeçalho e Ações de Exportação CAD */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <p className="text-xs font-mono font-semibold text-blue-700">
            Arquitetura Híbrida · Base MDF Corte a Laser + Carenagem 3D Avião / Trem-Bala
          </p>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
            Planta de Construção Executiva (MDF com Encaixes + Impressão 3D)
          </h1>
          <p className="text-sm text-slate-600 max-w-3xl">
            Projeto estrutural pronto para fabricação: chassi rígido em MDF {config.mdfThicknessMm} mm com encaixes
            finger-joint (bitola {config.trackGaugeMm} mm, engate traseiro {config.couplerHeightMm} mm) acoplado por 4 parafusos
            M4 à carenagem aerodinâmica estilo avião de caça e trem-bala Shinkansen.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadMdfSvg}
            data-testid="download-mdf-svg"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-amber-950 bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Scissors className="w-4 h-4" aria-hidden="true" />
            <span>Baixar Planta Corte Laser MDF (.SVG 1:1)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadStl}
            disabled={exportingStl}
            data-testid="download-aero-stl"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{exportingStl ? 'Gerando STL...' : 'Baixar Carcaça Aero (.STL 1:1 mm)'}</span>
          </button>
        </div>
      </div>

      {/* Ilustração Funcional & Interativa da Planta Usando as Imagens da Plataforma */}
      <BlueprintIllustration config={config} />

      {/* Desenho Realista de Impressão 3D da Locomotiva e Mecanismo */}
      <RealisticMechanismShowcase />

      {/* Controles Paramétricos e Métricas Aerodinâmicas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            Parâmetros de Fabricação (MDF + Fatiamento 3D)
          </h2>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="bp-mdf-thick" className="block font-medium text-slate-700 mb-1">
                Espessura da Chapa MDF
              </label>
              <select
                id="bp-mdf-thick"
                value={config.mdfThicknessMm}
                onChange={(e) =>
                  setConfig({ ...config, mdfThicknessMm: Number(e.target.value) as 3 | 4 | 6 })
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md font-mono"
              >
                <option value={3}>3,0 mm (leve)</option>
                <option value={4}>4,0 mm (médio)</option>
                <option value={6}>6,0 mm (estrutural)</option>
              </select>
            </div>

            <div>
              <label htmlFor="bp-profile" className="block font-medium text-slate-700 mb-1">
                Perfil Aerodinâmico 3D
              </label>
              <select
                id="bp-profile"
                value={config.aeroProfile}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    aeroProfile: e.target.value as BlueprintConfig['aeroProfile'],
                  })
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md"
              >
                <option value="shinkansen-jet">Shinkansen + Canopy Jato</option>
                <option value="supersonic-wedge">Cunha Supersônica Baixa</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="bp-kerf" className="block font-medium text-slate-700 mb-1">
                Compensação Kerf Laser (mm)
              </label>
              <input
                id="bp-kerf"
                type="number"
                step={0.05}
                min={0}
                max={0.35}
                value={config.laserKerfMm}
                onChange={(e) =>
                  setConfig({ ...config, laserKerfMm: Number(e.target.value) || 0.15 })
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md font-mono"
              />
            </div>

            <div>
              <label htmlFor="bp-wall" className="block font-medium text-slate-700 mb-1">
                Parede Carcaça 3D (mm)
              </label>
              <input
                id="bp-wall"
                type="number"
                step={0.4}
                min={2.0}
                max={5.0}
                value={config.shellWallMm}
                onChange={(e) =>
                  setConfig({ ...config, shellWallMm: Number(e.target.value) || 3.2 })
                }
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md font-mono"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block">Envelope Final (C×L×A)</span>
              <span className="font-mono font-bold text-slate-900">
                {metrics.totalLengthMm} × {metrics.totalWidthMm} × {metrics.totalHeightAboveRailMm} mm
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Arrasto Estimado (Cd)</span>
              <span className="font-mono font-bold text-blue-700">
                Cd ≈ {metrics.estimatedCd.toFixed(2)} (Área {metrics.frontalAreaCm2} cm²)
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Massa MDF + Filamento 3D</span>
              <span className="font-mono font-bold text-slate-900">
                {metrics.estimatedMdfMassGrams} g + {metrics.estimated3dPrintGrams} g
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {metrics.passesRegulationEnvelope ? 'Conforme Regulamento 2026' : 'Verificar Cotas'}
              </span>
            </div>
          </div>
        </div>

        {/* Vista 3D Explodida do Conjunto MDF + Carenagem */}
        <div className="lg:col-span-7">
          <Blueprint3DPreview config={config} />
        </div>
      </div>

      {/* Pranchas Ortográficas 2D: Elevação Aerodinâmica, Planta Superior & Corte Frontal 150 mm */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            Vistas Ortográficas Cotadas (Base MDF + Carcaça Avião / Trem-Bala)
          </h2>
          <span className="text-xs font-mono text-slate-500">
            Cotas em mm · Bitola 150 mm · Engate 108 mm · Pista R10 Ø 69,91 mm
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 1. Perfil Aerodinâmico Lateral */}
          <figure className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
            <figcaption className="text-xs font-semibold text-slate-800">
              A. Elevação Lateral — Perfil Shinkansen / Jato (354 mm)
            </figcaption>
            <svg
              viewBox="0 0 440 210"
              className="w-full h-48 bg-white border border-slate-200 rounded-sm"
              role="img"
              aria-label="Perfil lateral aerodinâmico da locomotiva com base de MDF e carenagem impressão 3D"
            >
              {/* Linha do trilho */}
              <line x1="20" y1="176" x2="420" y2="176" stroke="#334155" strokeWidth="2" />
              {/* Carcaça 3D aerodinâmica */}
              <path d={sideShellPath} fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.8" />
              {/* Canopy aeronave */}
              <path
                d="M 215 68 Q 285 40 338 82 L 215 86 Z"
                fill="#1e293b"
                fillOpacity="0.82"
              />
              {/* Base MDF 340 mm (fundo a 22 mm acima do trilho, altura da longarina 64 mm) */}
              <rect
                x={225 - 170 * 1.05}
                y={176 - 86 * 0.85}
                width={340 * 1.05}
                height={64 * 0.85}
                fill="#d4a373"
                fillOpacity="0.45"
                stroke="#92400e"
                strokeWidth="1.4"
              />
              {/* Motor ALOBRAX central */}
              <rect x="195" y="114" width="60" height="24" rx="4" fill="#ea580c" fillOpacity="0.7" stroke="#9a3412" />
              {/* Rodas R10 */}
              <circle cx={225 - 105 * 1.05} cy={176 - 34.95 * 0.85} r={36.7 * 0.85} fill="#cbd5e1" fillOpacity="0.7" stroke="#0f172a" strokeWidth="1.5" />
              <circle cx={225 + 105 * 1.05} cy={176 - 34.95 * 0.85} r={36.7 * 0.85} fill="#cbd5e1" fillOpacity="0.7" stroke="#0f172a" strokeWidth="1.5" />
              {/* Engate 108 mm */}
              <line x1="28" y1={176 - 108 * 0.85} x2="46" y2={176 - 108 * 0.85} stroke="#0f172a" strokeWidth="3" />
              <text x="225" y="198" textAnchor="middle" className="fill-blue-800 text-[10px] font-mono font-semibold">
                354 mm (Base MDF 340 mm · Entre-eixos 210 mm)
              </text>
              <text x="382" y="42" textAnchor="end" className="fill-slate-700 text-[10px] font-mono">
                H={metrics.totalHeightAboveRailMm} mm
              </text>
            </svg>
          </figure>

          {/* 2. Planta Baixa Superior */}
          <figure className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
            <figcaption className="text-xs font-semibold text-slate-800">
              B. Planta Superior — Encaixe MDF × Fuselagem (216 mm)
            </figcaption>
            <svg
              viewBox="0 0 440 210"
              className="w-full h-48 bg-white border border-slate-200 rounded-sm"
              role="img"
              aria-label="Planta superior mostrando fuselagem 216 mm, base MDF 132 mm e rodas na bitola 150 mm"
            >
              {/* Eixo de simetria */}
              <line x1="20" y1="110" x2="420" y2="110" stroke="#94a3b8" strokeDasharray="5 3" strokeWidth="1" />
              {/* Contorno externo da carcaça 3D (216 mm máx) */}
              <path d={topShellPath} fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.8" />
              {/* Chassi interno de MDF (340 x 132 mm) */}
              <rect
                x={225 - 170 * 1.05}
                y={110 - 66 * 0.72}
                width={340 * 1.05}
                height={132 * 0.72}
                fill="#d4a373"
                fillOpacity="0.45"
                stroke="#92400e"
                strokeDasharray="4 2"
                strokeWidth="1.4"
              />
              {/* 4 Rodas na bitola 150 mm (±75 mm) */}
              {[
                [225 - 105 * 1.05, 110 - 75 * 0.72],
                [225 - 105 * 1.05, 110 + 75 * 0.72],
                [225 + 105 * 1.05, 110 - 75 * 0.72],
                [225 + 105 * 1.05, 110 + 75 * 0.72],
              ].map(([wx, wy], i) => (
                <rect
                  key={i}
                  x={wx - 22}
                  y={wy - 6}
                  width="44"
                  height="12"
                  rx="2"
                  fill="#334155"
                />
              ))}
              {/* 4 parafusos M4 de união MDF <-> Carenagem 3D */}
              {[
                [225 - 115, 110 - 38],
                [225 - 115, 110 + 38],
                [225 + 115, 110 - 38],
                [225 + 115, 110 + 38],
              ].map(([px, py], i) => (
                <circle key={i} cx={px} cy={py} r="3.5" fill="#dc2626" />
              ))}
              <text x="225" y="198" textAnchor="middle" className="fill-blue-800 text-[10px] font-mono font-semibold">
                Largura Carenagem: {metrics.totalWidthMm} mm | Base MDF: 132 mm | ● 4× M4
              </text>
            </svg>
          </figure>

          {/* 3. Corte Frontal Transversal (Bitola 150 mm) */}
          <figure className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
            <figcaption className="text-xs font-semibold text-slate-800">
              C. Corte Frontal — Bitola 150 mm & Folga de Rodas
            </figcaption>
            <svg
              viewBox="0 0 320 210"
              className="w-full h-48 bg-white border border-slate-200 rounded-sm"
              role="img"
              aria-label="Corte transversal frontal com bitola de 150 mm e chassi MDF entre as rodas"
            >
              {/* Topo dos trilhos */}
              <line x1="30" y1="172" x2="290" y2="172" stroke="#334155" strokeWidth="2" />
              <rect x="82" y="172" width="6" height="10" fill="#475569" />
              <rect x="232" y="172" width="6" height="10" fill="#475569" />

              {/* Carenagem aerodinâmica abobadada (216 mm = 216 px em escala 1:1? aqui 1mm = 1px em X!) */}
              <path
                d="M 52 146 L 52 108 Q 54 44 160 32 Q 266 44 268 108 L 268 146 L 250 146 L 250 96 L 70 96 L 70 146 Z"
                fill="#eff6ff"
                stroke="#1d4ed8"
                strokeWidth="1.8"
              />
              {/* Canopy frontal */}
              <path d="M 118 46 Q 160 22 202 46 Z" fill="#1e293b" fillOpacity="0.85" />

              {/* Rodas na bitola EXATA de 150 mm (centros em x=85 e x=235 -> Δx=150!) */}
              <rect x="78" y="100" width="14" height="72" rx="2" fill="#475569" stroke="#0f172a" />
              <rect x="228" y="100" width="14" height="72" rx="2" fill="#475569" stroke="#0f172a" />

              {/* Eixo passando pelos mancais das longarinas MDF */}
              <rect x="68" y="132" width="184" height="10" fill="#cbd5e1" stroke="#0f172a" />

              {/* Base MDF 132 mm (x=94 a x=226) + Longarinas */}
              <rect x="94" y="146" width="132" height="7" fill="#d4a373" stroke="#92400e" strokeWidth="1.4" />
              <rect x="96" y="92" width="7" height="54" fill="#d4a373" stroke="#92400e" strokeWidth="1.2" />
              <rect x="217" y="92" width="7" height="54" fill="#d4a373" stroke="#92400e" strokeWidth="1.2" />
              <rect x="103" y="84" width="114" height="7" fill="#d4a373" stroke="#92400e" strokeWidth="1.2" />

              {/* Cota 150 mm bitola */}
              <line x1="85" y1="198" x2="235" y2="198" stroke="#1d4ed8" strokeWidth="1.4" />
              <line x1="85" y1="176" x2="85" y2="202" stroke="#94a3b8" />
              <line x1="235" y1="176" x2="235" y2="202" stroke="#94a3b8" />
              <text x="160" y="191" textAnchor="middle" className="fill-blue-800 text-[10px] font-mono font-bold">
                150 mm (Bitola Oficial)
              </text>
            </svg>
          </figure>
        </div>
      </div>

      {/* Prancha Visual do Corte a Laser MDF + Tabela de Peças e Impressão 3D */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Scissors className="w-4 h-4 text-amber-700" />
            <span>Prancha Planificada de Corte a Laser (MDF {config.mdfThicknessMm} mm)</span>
          </h2>
          <div className="border border-slate-200 rounded-md overflow-hidden bg-white p-2">
            <div
              className="w-full"
              dangerouslySetInnerHTML={{
                __html: generateMdfLaserSvg(config).replace(
                  /width="560mm" height="460mm"/,
                  'class="w-full h-auto"',
                ),
              }}
            />
          </div>
          <p className="text-xs text-slate-600">
            Linhas vermelhas indicam corte passante em cortadora laser CO₂ (ou CNC fresa ≤ 2 mm); linhas azuis indicam
            gravação de referência de montagem. O vão entre furos dos mancais das longarinas garante alinhamento paralelo.
          </p>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Box className="w-4 h-4 text-blue-700" />
            <span>Lista de Peças MDF & Parâmetros de Impressão 3D</span>
          </h2>

          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3 font-semibold">Peça MDF</th>
                  <th className="py-2 px-3 font-semibold">Qtd</th>
                  <th className="py-2 px-3 font-semibold">Medidas</th>
                  <th className="py-2 px-3 font-semibold">Encaixes / Furos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {mdfParts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-medium text-slate-900">{p.name}</td>
                    <td className="py-2 px-3 font-mono font-bold text-blue-700">{p.qty}×</td>
                    <td className="py-2 px-3 font-mono tabular-nums whitespace-nowrap text-slate-700">
                      {p.widthMm}×{p.heightMm}×{p.thicknessMm} mm
                    </td>
                    <td className="py-2 px-3 text-slate-600">{p.joints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2 text-xs">
            <h3 className="font-bold text-slate-900">
              Recomendações de Fatiamento 3D (Carenagem Avião / Trem-Bala)
            </h3>
            <ul className="space-y-1.5 text-slate-700">
              <li>
                • <strong className="text-slate-900">Material:</strong> PETG ou ABS (evita deformação térmica próximo
                ao driver BTS7960 43 A e motor ALOBRAX).
              </li>
              <li>
                • <strong className="text-slate-900">Paredes e Preenchimento:</strong> 4 perímetros (~{config.shellWallMm} mm)
                com 25% Gyroid; dividir transversalmente no meio caso a mesa seja menor que 354 mm e unir com cola epóxi + pinos guia.
              </li>
              <li>
                • <strong className="text-slate-900">Fixação no Chassi MDF:</strong> 4 insertos roscados M4 na base interna
                da carcaça alinhados aos 4 furos Ø 4,2 mm da placa base de MDF para remoção rápida em inspeção.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
