import { useState } from 'react';
import { Cog, Layers } from 'lucide-react';
import cutaway3dImg from '../assets/images/locomotiva_3d_cutaway_limpo_1795629119771.jpg';
import drivetrainCloseImg from '../assets/images/mecanismo_transmissao_corrente_3d_1795629099586.jpg';
import { ResilientImage } from './ResilientImage';

interface MechanismPart {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  spec: string;
  role: string;
  badgeColor: string;
  cutawayPin: { top: string; left: string };
  closeupPin: { top: string; left: string };
}

const MECHANISM_PARTS: MechanismPart[] = [
  {
    id: 'motor',
    code: '01',
    name: 'Motor ALOBRAX 12V (Caixa Planetária)',
    subtitle: 'Conjunto motriz de parafusadeira sem impacto',
    spec: '60–100 N·m · 1–1500 r/min · Mandril 10 mm',
    role: 'Montado horizontalmente no berço central da carcaça 3D, entrega alto torque contínuo controlado via PWM 20 kHz pelo BTS7960.',
    badgeColor: 'bg-orange-600',
    cutawayPin: { top: '42%', left: '48%' },
    closeupPin: { top: '27%', left: '43%' },
  },
  {
    id: 'gears',
    code: '02',
    name: 'Engrenagens (13T Ø5cm → 18T Ø7,5cm + 4×4 10T/11T)',
    subtitle: 'Redução primária 1,38 : 1 · Transferência 4×4 10T → 11T',
    spec: 'Motor 13T (Ø 5 cm) · Eixo 18T (Ø 7,5 cm) · 4×4 10T/11T (Ø 4 cm)',
    role: 'No Estágio 1, o pinhão 13T (Ø 5 cm) aciona a coroa 18T (Ø 7,5 cm) no eixo traseiro (i₁ = 1,38:1). No Estágio 2, as engrenagens 10T (traseira) e 11T (dianteira), ambas Ø 4 cm, transferem a tração para a frente.',
    badgeColor: 'bg-blue-700',
    cutawayPin: { top: '44%', left: '64%' },
    closeupPin: { top: '61%', left: '54%' },
  },
  {
    id: 'chain',
    code: '03',
    name: 'Correntes de Rolos #25 (Corrente 1 e Corrente 2)',
    subtitle: 'Transmissão positiva em 2 estágios sem patinação',
    spec: 'Corrente 1: 407,8–413,8 mm · Corrente 2: 545,7 mm',
    role: 'A Corrente 1 (L₁ = 413,8 mm no berço 108 mm / 407,8 mm plana em 105 mm) liga o motor ao eixo traseiro; a Corrente 2 (L₂ = 545,7 mm no entre-eixos de 210 mm) leva tração 4×4 ao eixo dianteiro.',
    badgeColor: 'bg-amber-700',
    cutawayPin: { top: '58%', left: '55%' },
    closeupPin: { top: '47%', left: '68%' },
  },
  {
    id: 'axles',
    code: '04',
    name: 'Eixos Usinados em Aço 1045 & Rolamentos',
    subtitle: 'Mancais com rolamentos 6001ZZ',
    spec: 'Corpo Ø 17,6 mm · Pontas Ø 13 mm · Entre-eixos 210 mm',
    role: 'Suportam os esforços radiais da corrente e o peso de até 8,0 kg da locomotiva com atrito mínimo de rolamento.',
    badgeColor: 'bg-emerald-700',
    cutawayPin: { top: '65%', left: '34%' },
    closeupPin: { top: '43%', left: '28%' },
  },
  {
    id: 'wheels',
    code: '05',
    name: 'Rodas Ferroviárias Perfil R10 (Bitola 150 mm)',
    subtitle: 'Duplo flange para centragem no trilho',
    spec: 'Flange Ø 73,4 mm · Pista Ø 69,91 mm · Bitola 150 mm',
    role: 'Garantem contato contínuo com o trilho oficial da UFSC Joinville; a banda de atrito eleva μ para vencer rampas e o Cabo de Guerra.',
    badgeColor: 'bg-cyan-700',
    cutawayPin: { top: '67%', left: '43%' },
    closeupPin: { top: '33%', left: '18%' },
  },
  {
    id: 'shell3d',
    code: '06',
    name: 'Carcaça Impressa em 3D (PETG / ABS)',
    subtitle: 'Fuselagem aerodinâmica com berço integrado',
    spec: '354 × 216 × 184,1 mm · 4 perímetros · 25% Gyroid',
    role: 'Fabricada em impressão 3D FDM a partir dos arquivos CAD anexados, encapsula fiação e mecanismo sem peças soltas (Item 3.g).',
    badgeColor: 'bg-violet-700',
    cutawayPin: { top: '16%', left: '54%' },
    closeupPin: { top: '20%', left: '15%' },
  },
];

const REFERENCE_ATTACHED_VIEWS = [
  {
    src: '/assets/aistudio/Screenshot_20261124-175122_07c08843.png',
    label: 'CAD · Vista Inferior Motor & Coroa',
  },
  {
    src: '/assets/aistudio/Screenshot_20261124-174842_44b52676.png',
    label: 'CAD · Arranjo Eixos & Pinhão',
  },
  {
    src: '/assets/aistudio/Screenshot_20261124-174941_5e61ae17.png',
    label: 'CAD · Base & Sulco R10',
  },
  {
    src: '/assets/aistudio/Screenshot_20261124-174727_e3089b74.png',
    label: 'CAD · Carcaça Externa 3D',
  },
  {
    src: '/assets/aistudio/Screenshot_20261124-174743_ebaa58b6.png',
    label: 'CAD · Recortes Internos',
  },
];

export function RealisticMechanismShowcase() {
  const [activeView, setActiveView] = useState<'cutaway' | 'closeup'>('cutaway');
  const [selectedPartId, setSelectedPartId] = useState<string>('motor');

  const activePart =
    MECHANISM_PARTS.find((p) => p.id === selectedPartId) ?? MECHANISM_PARTS[0];

  const mainImageSrc = activeView === 'cutaway' ? cutaway3dImg : drivetrainCloseImg;
  const mainImageAlt =
    activeView === 'cutaway'
      ? 'Render realista em corte da locomotiva impressa em 3D mostrando motor laranja, pinhão, corrente, engrenagens, eixos e rodas sobre trilhos'
      : 'Close-up realista do mecanismo interno de impressão 3D com motor, pinhão, corrente #25, coroas, eixos com rolamentos e rodas R10';

  return (
    <section
      data-testid="realistic-3d-mechanism-showcase"
      className="bg-slate-950 text-white border border-slate-800 rounded-lg overflow-hidden"
    >
      {/* Cabeçalho */}
      <div className="px-6 py-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-300 font-semibold">
            <Cog className="w-4 h-4" aria-hidden="true" />
            <span>Desenho Realista de Impressão 3D & Mecanismo de Funcionamento</span>
          </div>
          <h2 className="text-lg lg:text-xl font-bold text-white">
            Locomotiva Impressa em 3D: Motor, Eixo, Engrenagens, Corrente e Rodas
          </h2>
        </div>

        <div
          role="group"
          aria-label="Selecionar vista realista 3D"
          className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-700 rounded-lg"
        >
          <button
            type="button"
            onClick={() => setActiveView('cutaway')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'cutaway'
                ? 'bg-blue-700 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Corte 3D Completo
          </button>
          <button
            type="button"
            onClick={() => setActiveView('closeup')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'closeup'
                ? 'bg-blue-700 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Close-up Transmissão
          </button>
        </div>
      </div>

      {/* Corpo Principal: Render Realista + Pontos Clicáveis + Detalhe Técnico */}
      <div className="p-5 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          <div className="relative rounded-md overflow-hidden border border-slate-700 bg-slate-900 aspect-16/9">
            <ResilientImage
              src={mainImageSrc}
              alt={mainImageAlt}
              className="w-full h-full object-cover"
            />

            {MECHANISM_PARTS.map((part) => {
              const coords = activeView === 'cutaway' ? part.cutawayPin : part.closeupPin;
              const isSelected = part.id === activePart.id;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => setSelectedPartId(part.id)}
                  aria-label={`Inspecionar ${part.name}`}
                  style={{ top: coords.top, left: coords.left }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full font-mono text-xs font-bold text-white border-2 transition-transform shadow-lg ${part.badgeColor} ${
                    isSelected
                      ? 'border-yellow-300 scale-115 ring-2 ring-yellow-300/80'
                      : 'border-white/90 hover:scale-110'
                  }`}
                >
                  {part.code}
                </button>
              );
            })}

            <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-slate-950/85 border border-slate-700/80 rounded-sm px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-200">
              <span>CAMADAS FDM 3D (PETG/ABS) · CHASSI BITOLA 150 MM</span>
              <span className="text-amber-300">CLIQUES NOS MARCADORES 01–06 PARA DETALHES</span>
            </div>
          </div>

          {/* Referências CAD anexadas que originaram o render */}
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-400" aria-hidden="true" />
              <span>Modelagem CAD de referência anexada pelo projeto:</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {REFERENCE_ATTACHED_VIEWS.map((ref) => (
                <div
                  key={ref.src}
                  className="bg-slate-900 border border-slate-800 rounded-sm overflow-hidden"
                >
                  <div className="aspect-4/3 bg-white">
                    <ResilientImage
                      src={ref.src}
                      alt={ref.label}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <p className="px-2 py-1 text-[10px] font-mono text-slate-300 truncate">
                    {ref.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Coluna Direita: Lista de Componentes do Mecanismo & Inspeção */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-slate-900 border border-slate-700 rounded-md p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 text-xs font-mono font-bold text-white rounded-sm ${activePart.badgeColor}`}
              >
                {activePart.code}
              </span>
              <h3 className="text-sm font-bold text-white leading-tight">
                {activePart.name}
              </h3>
            </div>
            <p className="text-xs font-mono text-amber-300">{activePart.spec}</p>
            <p className="text-xs text-slate-300 leading-relaxed">{activePart.role}</p>
          </div>

          <div className="space-y-2">
            {MECHANISM_PARTS.map((part) => {
              const selected = part.id === activePart.id;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => setSelectedPartId(part.id)}
                  className={`w-full text-left p-2.5 rounded-md border transition-colors flex items-start gap-2.5 ${
                    selected
                      ? 'bg-slate-900 border-blue-400 ring-1 ring-blue-400'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-mono font-bold text-white rounded-sm shrink-0 mt-0.5 ${part.badgeColor}`}
                  >
                    {part.code}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{part.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{part.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
