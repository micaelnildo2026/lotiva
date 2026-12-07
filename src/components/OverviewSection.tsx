import { AlertTriangle, FileDown, FileText, RotateCcw } from 'lucide-react';
import {
  DrivetrainParams,
  DEFAULT_DRIVETRAIN_PARAMS,
  calculateChainAndTransferMetrics,
  calculateDrivetrainPerformance,
  buildPwmSweepSeries,
} from '../utils/locomotiveMath';
import { ResilientImage } from './ResilientImage';
import { RegulationReportBlocks } from './RegulationReportBlocks';
import { SectionTab } from './TopNav';
import { CompetitionInputs } from '../utils/competitionSim';

interface OverviewSectionProps {
  params: DrivetrainParams;
  onChangeParams: (next: DrivetrainParams) => void;
  compInputs: CompetitionInputs;
  onChangeCompInputs: (next: CompetitionInputs) => void;
  onNavigate: (tab: SectionTab) => void;
  onExportCompletePdf?: () => void;
  onOpenGoogleDocs?: () => void;
}

const MOTOR_BATTERY_SPECS = [
  {
    subsystem: 'Motor (Parafusadeira ALOBRAX)',
    parameter: 'Torque Nominal',
    value: '60 – 100 N·m',
    note: 'Saída da caixa de redução planetária integrada (anel travado em furação).',
  },
  {
    subsystem: 'Motor (Parafusadeira ALOBRAX)',
    parameter: 'Velocidade de Rotação',
    value: '1 – 1500 r/min',
    note: 'Controlada proporcionalmente via PWM a 20 kHz pelo módulo BTS7960.',
  },
  {
    subsystem: 'Motor (Parafusadeira ALOBRAX)',
    parameter: 'Taxa de Impacto (Martelete)',
    value: '0 – 3000 RPM',
    note: 'Desabilitar mecanicamente durante tração ferroviária para proteger pinhão e driver.',
  },
  {
    subsystem: 'Motor (Parafusadeira ALOBRAX)',
    parameter: 'Mandril / Acoplamento',
    value: '10 mm (3/8")',
    note: 'Acopla eixo ou pinhão #25 alinhado à coroa do eixo motriz.',
  },
  {
    subsystem: 'Bateria ALOBRAX 12VF',
    parameter: 'Tensão Nominal / Máxima',
    value: '12,0 V (12VF Max)',
    note: 'Pack Li-Ion 3S (faixa operacional típica de 10,8 V a 12,6 V).',
  },
  {
    subsystem: 'Bateria ALOBRAX 12VF',
    parameter: 'Capacidade & Energia',
    value: '2,0 Ah · 24,0 Wh',
    note: 'Alimenta o barramento de força do BTS7960 e o conversor Buck 5V do ESP32.',
  },
  {
    subsystem: 'Driver Ponte H BTS7960',
    parameter: 'Corrente Máxima / Lógica',
    value: '43 A · 6–27 V',
    note: 'Acionamento bidirecional (RPWM/LPWM) com buffer isolador 74HC244.',
  },
  {
    subsystem: 'Controlador & Rádio',
    parameter: 'DOIT ESP32 DevKit V1 + PS4',
    value: '30 pinos · BT Clássico',
    note: 'Módulo ESP32-WROOM-32 pareado via MAC ao controle DualShock 4.',
  },
];

export function OverviewSection({
  params,
  onChangeParams,
  compInputs,
  onChangeCompInputs,
  onNavigate,
  onExportCompletePdf,
  onOpenGoogleDocs,
}: OverviewSectionProps) {
  const perf = calculateDrivetrainPerformance(params);
  const chainMetrics = calculateChainAndTransferMetrics(params);
  const sweep = buildPwmSweepSeries(params);

  const maxSpeedChart = Math.max(10, ...sweep.map((p) => p.speedKmh));
  const maxCurrentChart = 45;

  const chartW = 540;
  const chartH = 220;
  const padL = 44;
  const padR = 44;
  const padT = 20;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const speedPoints = sweep
    .map((pt, i) => {
      const x = padL + (i / (sweep.length - 1)) * plotW;
      const y = padT + plotH - (pt.speedKmh / maxSpeedChart) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const currentPoints = sweep
    .map((pt, i) => {
      const x = padL + (i / (sweep.length - 1)) * plotW;
      const y = padT + plotH - (Math.min(pt.currentA, maxCurrentChart) / maxCurrentChart) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const activeX = padL + (params.pwmDutyPercent / 100) * plotW;
  const activeSpeedY = padT + plotH - (perf.linearSpeedKmh / maxSpeedChart) * plotH;
  const activeCurrentY =
    padT + plotH - (Math.min(perf.estimatedCurrentA, maxCurrentChart) / maxCurrentChart) * plotH;

  const statusText =
    perf.currentWarningLevel === 'critical'
      ? '▲ Corrente próxima ao limite do driver'
      : perf.currentWarningLevel === 'attention'
        ? '▲ Carga térmica moderada'
        : '● Operação nominal segura';

  const statusTone =
    perf.currentWarningLevel === 'critical'
      ? 'text-rose-700'
      : perf.currentWarningLevel === 'attention'
        ? 'text-amber-700'
        : 'text-emerald-700';

  return (
    <div className="space-y-10">
      {/* 1. Sumário Executivo do Projeto */}
      <section
        id="sumario-executivo"
        className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Relatório Técnico Oficial · Cavalos de Ferro 2026 (UFSC Joinville)</span>
                <span aria-hidden="true">·</span>
                <span>Bitola 150 mm · Engate Traseiro 108 mm</span>
                <span aria-hidden="true">·</span>
                <span>Modelo real: 250 × 200 × 180 mm (C×L×A)</span>
              </div>
              <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                1. Sumário Executivo do Projeto: Locomotiva T-12 (12V / ESP32 / BTS7960)
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                Este relatório técnico documenta o projeto, os testes e as justificativas construtivas da locomotiva
                para o Desafio Cavalos de Ferro 2026 (Hall do Bloco U — UFSC Joinville). A unidade combina base estrutural
                em MDF com encaixes, carenagem aerodinâmica em impressão 3D, conjunto motopropulsor ALOBRAX (60–100 N·m,
                1–1500 r/min, bateria Li-Ion embarcada 12V 2,0 Ah), driver BTS7960 de 43 A e controle Bluetooth via DOIT
                ESP32 (30 pinos) pareado a um DualShock 4.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('trials')}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Simular Provas 2D / 3D
              </button>
              <button
                type="button"
                onClick={() => onNavigate('banner')}
                className="px-4 py-2 text-sm font-medium text-slate-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Banner Técnico 60×90 cm
              </button>
              <button
                type="button"
                onClick={() => onNavigate('construction')}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Planta MDF + Carenagem 3D
              </button>
              {onOpenGoogleDocs && (
                <button
                  type="button"
                  onClick={onOpenGoogleDocs}
                  data-testid="overview-google-docs-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-blue-900 bg-blue-50 border border-blue-300 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <FileText className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <span>Relatório Google Docs (.DOCX)</span>
                </button>
              )}
              {onExportCompletePdf && (
                <button
                  type="button"
                  onClick={onExportCompletePdf}
                  data-testid="overview-export-pdf-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <FileDown className="w-4 h-4" aria-hidden="true" />
                  <span>Exportar Tudo em PDF</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-4 flex flex-col justify-between">
            <div className="aspect-4/3 w-full overflow-hidden rounded-sm bg-white border border-slate-200">
              <ResilientImage
                src="/assets/aistudio/Screenshot_20261123-131921_be2744b3.png"
                alt="Vista isométrica CAD da montagem completa da locomotiva"
                className="w-full h-full object-contain p-2"
              />
            </div>
            <p className="text-xs text-slate-500 mt-3">
              Fig. 01 — Conjunto CAD & modelo real: dimensões finais 250 × 200 × 180 mm (C×L×A), motor central e rodados com coroas.
            </p>
          </div>
        </div>

        {/* Faixa de KPIs de Hardware */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-200">
          <div>
            <p className="text-xs font-medium text-slate-500">Motor ALOBRAX 12V</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
              60–100 <span className="text-xs font-normal text-slate-500">N·m</span>
            </p>
            <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
              1–1500 rpm · Impacto 0–3000
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Bateria Íon-Lítio</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
              12,0 <span className="text-xs font-normal text-slate-500">V · 2,0 Ah</span>
            </p>
            <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
              24,0 Wh nominais
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Driver Ponte H BTS7960</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
              43,0 <span className="text-xs font-normal text-slate-500">A máx.</span>
            </p>
            <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
              PWM 20 kHz · Isolado
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Unidade de Controle</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
              ESP32 <span className="text-xs font-normal text-slate-500">30 pinos</span>
            </p>
            <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
              DOIT WROOM-32 + DualShock 4
            </p>
          </div>
        </div>
      </section>

      {/* 2. Diagrama de Blocos do Hardware (ESP32, BTS7960, Bateria) */}
      <section
        id="diagrama-blocos"
        className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
              2. Diagrama de Blocos do Hardware (ESP32, BTS7960, Bateria)
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Fluxo de energia de alta corrente (12 V / até 43 A), regulação lógica dedicada (5 V) e sinais de comando Bluetooth/PWM.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('electronics')}
            className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            Ver Pinagem Completa & Simulador PS4
          </button>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-md p-4 overflow-x-auto">
          <svg
            viewBox="0 0 940 290"
            className="w-full min-w-[700px] h-72"
            role="img"
            aria-label="Diagrama de blocos de hardware conectando Bateria 12V 2.0Ah, Conversor Buck 5V, ESP32 30 pinos, Controle PS4, BTS7960 43A e Motor ALOBRAX"
          >
            {/* LINHA SUPERIOR: ALTA CORRENTE 12V */}
            {/* Bloco 1: Bateria */}
            <rect x="20" y="24" width="195" height="96" rx="6" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
            <text x="117" y="50" textAnchor="middle" className="fill-slate-900 text-xs font-bold">
              Bateria 12V 2,0Ah
            </text>
            <text x="117" y="70" textAnchor="middle" className="fill-slate-600 text-[11px] font-mono">
              Li-Ion 3S (24 Wh)
            </text>
            <text x="117" y="92" textAnchor="middle" className="fill-amber-700 text-[10px] font-mono">
              Chave 30A + Fusível 35A
            </text>

            {/* Bloco 2: BTS7960 */}
            <rect x="360" y="24" width="240" height="114" rx="6" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
            <text x="480" y="48" textAnchor="middle" className="fill-slate-900 text-xs font-bold">
              Driver Ponte H BTS7960
            </text>
            <text x="480" y="66" textAnchor="middle" className="fill-slate-600 text-[11px] font-mono">
              Capacidade 43 A · 20 kHz
            </text>
            <text x="480" y="88" textAnchor="middle" className="fill-rose-700 text-[10px] font-mono">
              Força: B+ / B- (12V) → M+ / M-
            </text>
            <text x="480" y="108" textAnchor="middle" className="fill-blue-700 text-[10px] font-mono">
              Lógica: RPWM / LPWM / R_EN / L_EN
            </text>

            {/* Bloco 3: Motor ALOBRAX */}
            <rect x="705" y="24" width="215" height="114" rx="6" fill="#fffbeb" stroke="#b45309" strokeWidth="1.8" />
            <text x="812" y="48" textAnchor="middle" className="fill-amber-950 text-xs font-bold">
              Motor Parafusadeira
            </text>
            <text x="812" y="68" textAnchor="middle" className="fill-amber-800 text-[10.5px] font-mono">
              60–100 N·m · 1–1500 rpm
            </text>
            <text x="812" y="88" textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">
              Redução Planetária + Pinhão
            </text>
            <text x="812" y="108" textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">
              Corrente #25 → Coroas e Rodas
            </text>

            {/* LINHA INFERIOR: LÓGICA 5V/3.3V E BLUETOOTH */}
            {/* Bloco 4: Buck 5V */}
            <rect x="20" y="172" width="195" height="92" rx="6" fill="#ffffff" stroke="#475569" strokeWidth="1.5" />
            <text x="117" y="198" textAnchor="middle" className="fill-slate-900 text-xs font-bold">
              Conversor Buck 5V
            </text>
            <text x="117" y="218" textAnchor="middle" className="fill-slate-600 text-[11px] font-mono">
              12V → 5,00V / 3A
            </text>
            <text x="117" y="238" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
              Cap. 470 µF Anti-Brownout
            </text>

            {/* Bloco 5: ESP32 */}
            <rect x="360" y="172" width="240" height="96" rx="6" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.8" />
            <text x="480" y="196" textAnchor="middle" className="fill-blue-950 text-xs font-bold">
              ESP32 DOIT 30 Pinos
            </text>
            <text x="480" y="214" textAnchor="middle" className="fill-blue-800 text-[11px] font-mono">
              ESP32-WROOM-32
            </text>
            <text x="480" y="234" textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">
              GPIO 25 (RPWM) · GPIO 26 (LPWM)
            </text>
            <text x="480" y="250" textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">
              GPIO 27 (R_EN) · GPIO 14 (L_EN)
            </text>

            {/* Bloco 6: Controle PS4 */}
            <rect x="705" y="178" width="215" height="84" rx="6" fill="#f8fafc" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 3" />
            <text x="812" y="206" textAnchor="middle" className="fill-slate-900 text-xs font-bold">
              Controle PlayStation 4
            </text>
            <text x="812" y="226" textAnchor="middle" className="fill-slate-600 text-[11px] font-mono">
              DualShock 4 (Bluetooth)
            </text>
            <text x="812" y="244" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
              R2 / L2 / Quadrado / Círculo
            </text>

            {/* CONEXÕES SEM CRUZAMENTO */}
            {/* 12V Bateria -> BTS7960 */}
            <path d="M 215 72 L 360 72" fill="none" stroke="#dc2626" strokeWidth="3" />
            <text x="287" y="62" textAnchor="middle" className="fill-rose-700 text-[10px] font-mono font-semibold">
              12V (12 AWG)
            </text>

            {/* BTS7960 -> Motor */}
            <path d="M 600 72 L 705 72" fill="none" stroke="#dc2626" strokeWidth="3" />
            <text x="652" y="62" textAnchor="middle" className="fill-rose-700 text-[10px] font-mono font-semibold">
              M+ / M-
            </text>

            {/* Bateria -> Buck 5V */}
            <path d="M 117 120 L 117 172" fill="none" stroke="#dc2626" strokeWidth="2.2" />
            <text x="150" y="150" textAnchor="start" className="fill-rose-700 text-[10px] font-mono">
              12V Deriv.
            </text>

            {/* Buck 5V -> ESP32 */}
            <path d="M 215 218 L 360 218" fill="none" stroke="#d97706" strokeWidth="2.4" />
            <text x="287" y="208" textAnchor="middle" className="fill-amber-800 text-[10px] font-mono font-semibold">
              5,0V Estabilizado
            </text>

            {/* ESP32 -> BTS7960 PWM */}
            <path d="M 480 172 L 480 138" fill="none" stroke="#1d4ed8" strokeWidth="2.4" />
            <text x="492" y="158" textAnchor="start" className="fill-blue-800 text-[10px] font-mono font-semibold">
              Sinais PWM / EN
            </text>

            {/* PS4 <-> ESP32 Bluetooth */}
            <path d="M 705 220 L 600 220" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeDasharray="5 4" />
            <text x="652" y="210" textAnchor="middle" className="fill-blue-700 text-[10px] font-mono font-semibold">
              BT BR/EDR
            </text>
          </svg>
        </div>
      </section>

      {/* 3. Tabela de Especificações Técnicas do Motor e da Bateria */}
      <section
        id="tabela-especificacoes"
        className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-5"
      >
        <div>
          <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
            3. Tabela de Especificações Técnicas do Motor e da Bateria
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Parâmetros nominais extraídos da etiqueta do equipamento ALOBRAX e especificações elétricas dos módulos de controle e potência.
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Subsistema</th>
                <th className="py-3 px-4 font-semibold">Parâmetro</th>
                <th className="py-3 px-4 font-semibold">Especificação</th>
                <th className="py-3 px-4 font-semibold">Observação de Engenharia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {MOTOR_BATTERY_SPECS.map((row) => (
                <tr key={row.subsystem + row.parameter} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {row.subsystem}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {row.parameter}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-blue-800 whitespace-nowrap">
                    {row.value}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Nota Técnica Crítica sobre Modo Impacto */}
        <div
          aria-label="Alerta de Engenharia sobre Modo Impacto"
          className="bg-amber-50 border border-amber-200 rounded-md p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Restrição Operacional: Travamento do Modo Impacto (0–3000 RPM)
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              O anel seletor da parafusadeira ALOBRAX deve permanecer travado na posição de{' '}
              <strong className="font-semibold text-slate-900">perfuração direta sem impacto</strong>. O acionamento
              do martelete gera choques mecânicos axiais na corrente e picos transitórios acima de 43 A no driver BTS7960.
            </p>
          </div>
        </div>
      </section>

      {/* 4, 5 e 6: Cálculos Visuais, Testes/Simulações por Prova e Justificativa de Materiais */}
      <RegulationReportBlocks
        params={params}
        compInputs={compInputs}
        onChangeCompInputs={onChangeCompInputs}
        onNavigate={onNavigate}
      />

      {/* 7. Metodologia de Montagem Mecânica e Elétrica */}
      <section
        id="metodologia-montagem"
        className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
              7. Metodologia de Montagem Mecânica e Elétrica
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Sequência padronizada de fabricação, integração dos subsistemas no chassi CAD e comissionamento seguro.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('construction')}
            className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            Abrir Checklist Detalhado & BOM
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-50 border border-slate-200 rounded-md p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              7.1 Metodologia de Montagem Mecânica
            </h3>
            <ol className="list-decimal list-inside space-y-2.5 text-sm text-slate-700 leading-relaxed">
              <li>
                <strong className="text-slate-900">Estrutura (Modelo Real em PETG Preto):</strong> Imprimir a carenagem
                monobloco compacta (250 × 200 × 180 mm — Comprimento 250 mm, Largura 200 mm, Altura 180 mm, reduzida do CAD inicial em{' '}
                D-locomotiva.pdf) com aberturas de ventilação e alojamento dos mancais e eletrônica embarcada.
              </li>
              <li>
                <strong className="text-slate-900">Rodados e Eixos (D-roda-eixo.pdf):</strong> Montar as coroas
                dentadas nos assentos de Ø 17,6 mm e prensar as 4 rodas de pista Ø 60,0 mm (flange Ø 63,5 mm, sulco R10)
                ajustadas rigorosamente para bitola oficial de <strong className="text-slate-900">150 mm</strong>{' '}
                entre centros das rodas, apoiando as pontas Ø 13 mm nos mancais com rolamentos.
              </li>
              <li>
                <strong className="text-slate-900">Adaptação Motriz:</strong> Abrir a carcaça da parafusadeira ALOBRAX
                mantendo intacto o conjunto motor DC + caixa planetária, removendo o gatilho original e travando o anel
                de torque em perfuração direta.
              </li>
              <li>
                <strong className="text-slate-900">Transmissão por Corrente:</strong> Alinhar coplanarmente o pinhão no
                eixo do motor com a coroa traseira utilizando corrente de rolos #25 (folga de 3–5 mm) e corrente
                secundária caso opere em tração 4×4.
              </li>
            </ol>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              7.2 Metodologia de Montagem Elétrica
            </h3>
            <ol className="list-decimal list-inside space-y-2.5 text-sm text-slate-700 leading-relaxed">
              <li>
                <strong className="text-slate-900">Barramento de Potência 12V:</strong> Interligar a bateria 12V 2,0 Ah
                com cabos de silicone 12 AWG passando por chave geral 30 A e fusível automotivo de 35 A até os bornes
                B+ e B- do BTS7960, conectando o motor aos bornes M+ e M-.
              </li>
              <li>
                <strong className="text-slate-900">Regulação Lógica Anti-Brownout:</strong> Derivar 12 V pós-fusível
                para um conversor Buck DC-DC ajustado em 5,00 V com capacitor eletrolítico de 470 µF alimentando o pino
                VIN do ESP32 DOIT (30 pinos) e o pino VCC do BTS7960.
              </li>
              <li>
                <strong className="text-slate-900">Cabeamento de Sinais:</strong> Conectar GPIO 25 → RPWM, GPIO 26 →
                LPWM, GPIO 27 → R_EN e GPIO 14 → L_EN com malha de terra comum em estrela no borne B-.
              </li>
              <li>
                <strong className="text-slate-900">Firmware & Pareamento PS4:</strong> Gravar o MAC Bluetooth no
                DualShock 4 via SixaxisPairTool, carregar o sketch ESP32 (PWM 20 kHz + rampa slew-rate + failsafe 300 ms)
                e validar primeiro com os rodados elevados em bancada.
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* Simulador de Desempenho Dinâmico & Curva PWM */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Simulador de Tração, Corrente e Autonomia
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Ajuste a relação de transmissão, carga e ciclo PWM para avaliar velocidade, força trativa e carga no BTS7960.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className={`text-xs font-medium ${statusTone}`}>{statusText}</span>
            <button
              type="button"
              onClick={() => onChangeParams(DEFAULT_DRIVETRAIN_PARAMS)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restaurar Padrão</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-5 bg-slate-50 border border-slate-200 rounded-md p-5">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="sim-pwm">Ciclo de Trabalho PWM</label>
                <span className="font-mono tabular-nums text-slate-900">{params.pwmDutyPercent}%</span>
              </div>
              <input
                id="sim-pwm"
                type="range"
                min={0}
                max={100}
                step={5}
                value={params.pwmDutyPercent}
                onChange={(e) =>
                  onChangeParams({ ...params, pwmDutyPercent: Number(e.target.value) })
                }
                className="w-full accent-blue-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sim-pinion" className="block text-xs font-medium text-slate-700 mb-1">
                  Motor {params.motorGearDiameterMm ?? 50} mm (Dentes)
                </label>
                <input
                  id="sim-pinion"
                  type="number"
                  min={8}
                  max={28}
                  value={params.motorPinionTeeth}
                  onChange={(e) =>
                    onChangeParams({ ...params, motorPinionTeeth: Number(e.target.value) || 13 })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="sim-sprocket" className="block text-xs font-medium text-slate-700 mb-1">
                  Coroa Eixo {params.axleGearDiameterMm ?? 75} mm (Dentes)
                </label>
                <input
                  id="sim-sprocket"
                  type="number"
                  min={12}
                  max={60}
                  value={params.axleSprocketTeeth}
                  onChange={(e) =>
                    onChangeParams({ ...params, axleSprocketTeeth: Number(e.target.value) || 18 })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sim-transfer-rear" className="block text-xs font-medium text-slate-700 mb-1">
                  4×4 Traseira {params.transferRearDiameterMm ?? 40} mm (T)
                </label>
                <input
                  id="sim-transfer-rear"
                  type="number"
                  min={8}
                  max={30}
                  value={params.transferRearTeeth ?? 10}
                  onChange={(e) =>
                    onChangeParams({ ...params, transferRearTeeth: Number(e.target.value) || 10 })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="sim-transfer-front" className="block text-xs font-medium text-slate-700 mb-1">
                  4×4 Dianteira {params.transferFrontDiameterMm ?? 40} mm (T)
                </label>
                <input
                  id="sim-transfer-front"
                  type="number"
                  min={8}
                  max={30}
                  value={params.transferFrontTeeth ?? 11}
                  onChange={(e) =>
                    onChangeParams({ ...params, transferFrontTeeth: Number(e.target.value) || 11 })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="sim-mass">Massa Total (Locomotiva + Carga)</label>
                <span className="font-mono tabular-nums text-slate-900">{params.totalMassKg.toFixed(1)} kg</span>
              </div>
              <input
                id="sim-mass"
                type="range"
                min={3}
                max={40}
                step={0.5}
                value={params.totalMassKg}
                onChange={(e) =>
                  onChangeParams({ ...params, totalMassKg: Number(e.target.value) })
                }
                className="w-full accent-blue-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="sim-torque">Torque Base Selecionado (Motor)</label>
                <span className="font-mono tabular-nums text-slate-900">{params.motorTorqueNm} N·m</span>
              </div>
              <input
                id="sim-torque"
                type="range"
                min={60}
                max={100}
                step={5}
                value={params.motorTorqueNm}
                onChange={(e) =>
                  onChangeParams({ ...params, motorTorqueNm: Number(e.target.value) })
                }
                className="w-full accent-amber-600"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="flex justify-between">
                <span>Bitola oficial (centro a centro)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {params.trackGaugeMm} mm
                </span>
              </div>
              <div className="flex justify-between">
                <span>Diâmetro das 4 rodas (pista)</span>
                <span data-testid="metric-wheel-dia-mm" className="font-mono tabular-nums font-medium text-slate-900">
                  {params.wheelDiameterMm.toFixed(2)} mm
                </span>
              </div>
              <div className="flex justify-between">
                <span>Redução primária (dentes / Ø)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {perf.gearRatio.toFixed(2)}:1 ({chainMetrics.gearRatioStage1Diameter.toFixed(2)}:1 Ø)
                </span>
              </div>
              <div className="flex justify-between">
                <span>Corrente 1 (Motor → Eixo Tras.)</span>
                <span data-testid="metric-chain1-mm" className="font-mono tabular-nums font-medium text-blue-800">
                  {chainMetrics.chain1LengthFlatMm.toFixed(1)}–{chainMetrics.chain1LengthCradleMm.toFixed(1)} mm
                </span>
              </div>
              <div className="flex justify-between">
                <span>Corrente 2 (4×4 Tras. → Diant.)</span>
                <span data-testid="metric-chain2-mm" className="font-mono tabular-nums font-medium text-blue-800">
                  {chainMetrics.chain2LengthMm.toFixed(1)} mm ({params.transferRearTeeth ?? 10}T→{params.transferFrontTeeth ?? 11}T)
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                <p className="text-xs text-slate-500">Velocidade Linear</p>
                <p
                  data-testid="metric-speed-kmh"
                  className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1"
                >
                  {perf.linearSpeedKmh.toFixed(2)} <span className="text-xs font-normal text-slate-500">km/h</span>
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                  {perf.linearSpeedMs.toFixed(2)} m/s · {perf.wheelRpm.toFixed(0)} rpm
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                <p className="text-xs text-slate-500">Torque no Eixo Motriz</p>
                <p
                  data-testid="metric-wheel-torque"
                  className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1"
                >
                  {perf.wheelTorqueNm.toFixed(1)} <span className="text-xs font-normal text-slate-500">N·m</span>
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                  Força máx: {perf.tractiveForceN.toFixed(0)} N
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-md p-4 col-span-2 sm:col-span-1">
                <p className="text-xs text-slate-500">Corrente & Autonomia</p>
                <p
                  data-testid="metric-current-a"
                  className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1"
                >
                  {perf.estimatedCurrentA.toFixed(1)} <span className="text-xs font-normal text-slate-500">A</span>
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                  {perf.bts7960UtilizationPct.toFixed(1)}% BTS7960 · ~{perf.estimatedAutonomyMin.toFixed(0)} min
                </p>
              </div>
            </div>

            <div className="border border-slate-200 rounded-md p-4 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-slate-700">
                  Curva de Resposta PWM (0–100%): Velocidade (km/h) e Corrente (A)
                </span>
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-blue-700 inline-block" />
                    Velocidade (km/h)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-amber-600 inline-block border-b border-dashed border-amber-600" />
                    Corrente (A)
                  </span>
                </div>
              </div>

              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-56 overflow-visible"
                role="img"
                aria-label="Gráfico de velocidade e corrente por ciclo PWM"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = padT + plotH * (1 - frac);
                  const speedTick = (maxSpeedChart * frac).toFixed(1);
                  const currTick = (maxCurrentChart * frac).toFixed(0);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={padL + plotW}
                        y2={y}
                        stroke="#e2e8f0"
                        strokeWidth={1}
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-blue-700 text-[10px] font-mono"
                      >
                        {speedTick}
                      </text>
                      <text
                        x={padL + plotW + 8}
                        y={y + 4}
                        textAnchor="start"
                        className="fill-amber-700 text-[10px] font-mono"
                      >
                        {currTick}A
                      </text>
                    </g>
                  );
                })}

                {[0, 20, 40, 60, 80, 100].map((pct) => {
                  const x = padL + (pct / 100) * plotW;
                  return (
                    <text
                      key={pct}
                      x={x}
                      y={chartH - 10}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px] font-mono"
                    >
                      {pct}%
                    </text>
                  );
                })}

                <line
                  x1={activeX}
                  y1={padT}
                  x2={activeX}
                  y2={padT + plotH}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />

                <polyline
                  fill="none"
                  stroke="#1d4ed8"
                  strokeWidth={2.2}
                  points={speedPoints}
                />
                <polyline
                  fill="none"
                  stroke="#d97706"
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  points={currentPoints}
                />

                <circle cx={activeX} cy={activeSpeedY} r={4.5} fill="#1d4ed8" />
                <circle cx={activeX} cy={activeCurrentY} r={4.5} fill="#d97706" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Evidências Fotográficas: Evolução da Carcaça 3D (Inicial -> Reduzida PETG Preto), Protótipo Real e Unidade Motriz */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Evolução da Carcaça 3D, Protótipo Real ("Expresso do Sono"), Motor e Bateria
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            A carcaça inicial foi projetada como modelo maior em 3D e, por questão de custo, foi reduzida para impressão 3D em PETG Preto (R$ 77,60), montada com 4 rodas de Ø 60 mm e unidade motriz ALOBRAX 12V.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <figure className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
            <div className="aspect-4/3 overflow-hidden rounded-sm bg-white border border-slate-200">
              <ResilientImage
                src="/assets/aistudio/Screenshot_20261125-171100_df2a1150.png"
                alt="Carcaça inicial em CAD 3D modelo maior com janelas laterais e nariz aerodinâmico"
                className="w-full h-full object-contain p-2"
              />
            </div>
            <figcaption className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-900 font-semibold">Fig. 02 — Carcaça Inicial (Modelo Maior 3D):</strong>{' '}
              Fuselagem CAD original de maior porte com janelas laterais duplas antes da redução dimensional.
            </figcaption>
          </figure>

          <figure className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
            <div className="aspect-4/3 overflow-hidden rounded-sm bg-slate-900">
              <ResilientImage
                src="/assets/aistudio/IMG-20261125-WA0041_2__b642669b.jpg"
                alt="Fatiamento do modelo reduzido da carcaça com suportes em árvore verdes para impressão 3D"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-900 font-semibold">Fig. 03 — Redução por Questão de Custo:</strong>{' '}
              Modelo diminuído e fatiado com suportes em árvore na vertical para economizar filamento PETG Preto.
            </figcaption>
          </figure>

          <figure className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
            <div className="aspect-4/3 overflow-hidden rounded-sm bg-slate-900">
              <ResilientImage
                src="/assets/aistudio/IMG-20261201-WA0007_2__44ce4740.jpg"
                alt="Carcaça reduzida impressa em 3D PETG Preto na Creality Hi com placa Expresso do Sono"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-900 font-semibold">Fig. 04 — Impressão 3D em PETG Preto:</strong>{' '}
              Carcaça reduzida finalizada na mesa Creality Hi ("EXPRESSO DO SONO", 250 × 200 × 180 mm, custo R$ 77,60).
            </figcaption>
          </figure>

          <figure className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
            <div className="aspect-4/3 overflow-hidden rounded-sm bg-slate-900">
              <ResilientImage
                src="/assets/aistudio/IMG_20261206_015956184_657a4bb8.jpg"
                alt="Protótipo real montado com carcaça preta 3D Expresso do Sono, motor, coroas e 4 rodas de 60 mm"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-900 font-semibold">Fig. 05 — Protótipo Real Montado:</strong>{' '}
              Carcaça compacta em PETG Preto ("Expresso do Sono", Comprimento 250 × Largura 200 × Altura 180 mm), motor interno com engrenagens e 4 rodas de Ø 60 mm.
            </figcaption>
          </figure>

          <figure className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
            <div className="aspect-4/3 overflow-hidden rounded-sm bg-slate-900">
              <ResilientImage
                src="/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg"
                alt="Placa técnica da parafusadeira ALOBRAX com torque 60-100 N.m"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-900 font-semibold">Fig. 06 — Etiqueta técnica ALOBRAX:</strong>{' '}
              Torque 60–100 N·m · Velocidade 1–1500 r/min · Impacto 0–3000 RPM.
            </figcaption>
          </figure>

          <figure className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
            <div className="aspect-4/3 overflow-hidden rounded-sm bg-slate-900">
              <ResilientImage
                src="/assets/aistudio/IMG_20261125_122524076_4196c67b.jpg"
                alt="Embalagem do kit ALOBRAX 12VF 2.0Ah com bateria de íon-lítio"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-900 font-semibold">Fig. 07 — Conjunto de alimentação 12VF 2,0 Ah:</strong>{' '}
              Mandril 10 mm, anel de 25 estágios + furação direta e pacote de bateria removível 12V.
            </figcaption>
          </figure>
        </div>
      </section>
    </div>
  );
}
