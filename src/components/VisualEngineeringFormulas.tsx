import { CompetitionInputs, simulateAllTrials } from '../utils/competitionSim';
import {
  DrivetrainParams,
  calculateChainAndTransferMetrics,
  calculateDrivetrainPerformance,
} from '../utils/locomotiveMath';

interface VisualEngineeringFormulasProps {
  params: DrivetrainParams;
  compInputs: CompetitionInputs;
}

type TokenTone = 'blue' | 'amber' | 'emerald' | 'violet' | 'rose' | 'cyan' | 'slate';

const TONE_BOX: Record<TokenTone, string> = {
  blue: 'bg-blue-50 text-blue-900 border-blue-300',
  amber: 'bg-amber-50 text-amber-900 border-amber-300',
  emerald: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  violet: 'bg-violet-50 text-violet-900 border-violet-300',
  rose: 'bg-rose-50 text-rose-900 border-rose-300',
  cyan: 'bg-cyan-50 text-cyan-900 border-cyan-300',
  slate: 'bg-slate-100 text-slate-900 border-slate-300',
};

const TONE_HEADER: Record<TokenTone, string> = {
  blue: 'bg-blue-50 border-blue-200 text-blue-950',
  cyan: 'bg-cyan-50 border-cyan-200 text-cyan-950',
  amber: 'bg-amber-50 border-amber-200 text-amber-950',
  emerald: 'bg-emerald-50 border-emerald-200 text-emerald-950',
  violet: 'bg-violet-50 border-violet-200 text-violet-950',
  rose: 'bg-rose-50 border-rose-200 text-rose-950',
  slate: 'bg-slate-50 border-slate-200 text-slate-950',
};

interface VarBoxProps {
  symbol: string;
  sub?: string;
  tone: TokenTone;
  large?: boolean;
}

function VarBox({ symbol, sub, tone, large }: VarBoxProps) {
  return (
    <span
      className={`inline-flex items-baseline justify-center font-mono font-bold border rounded-sm leading-none ${
        TONE_BOX[tone]
      } ${large ? 'px-2 py-1 text-sm' : 'px-1.5 py-0.5 text-xs'}`}
    >
      <span>{symbol}</span>
      {sub ? <sub className="text-[0.68em] ml-0.5 font-semibold">{sub}</sub> : null}
    </span>
  );
}

function ValBox({ value, tone }: { value: string; tone: TokenTone }) {
  return (
    <span
      className={`inline-flex items-center justify-center font-mono tabular-nums font-semibold border rounded-sm px-1.5 py-0.5 text-xs leading-none ${TONE_BOX[tone]}`}
    >
      {value}
    </span>
  );
}

function Fraction({
  num,
  den,
}: {
  num: React.ReactNode;
  den: React.ReactNode;
}) {
  return (
    <span className="inline-flex flex-col items-center justify-center mx-1 align-middle">
      <span className="px-1.5 pb-1 border-b-2 border-slate-700 flex items-center gap-1 whitespace-nowrap">
        {num}
      </span>
      <span className="px-1.5 pt-1 flex items-center gap-1 whitespace-nowrap">
        {den}
      </span>
    </span>
  );
}

interface LegendRow {
  symbol: string;
  sub?: string;
  tone: TokenTone;
  meaning: string;
  liveValue: string;
}

function SymbolLegendTable({ rows }: { rows: LegendRow[] }) {
  return (
    <div className="border-t border-slate-200 pt-3">
      <p className="text-[11px] font-bold text-slate-700 mb-2">
        O que significa cada letra nesta conta:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
        {rows.map((row) => (
          <div
            key={row.symbol + (row.sub ?? '') + row.meaning}
            className="flex items-start justify-between gap-2 py-1 border-b border-slate-100 text-[11px]"
          >
            <div className="flex items-start gap-2 min-w-0">
              <span className="shrink-0 mt-0.5">
                <VarBox symbol={row.symbol} sub={row.sub} tone={row.tone} />
              </span>
              <span className="text-slate-700 leading-snug">{row.meaning}</span>
            </div>
            <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
              {row.liveValue}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VisualEngineeringFormulas({
  params,
  compInputs,
}: VisualEngineeringFormulasProps) {
  const perf = calculateDrivetrainPerformance(params);
  const chain = calculateChainAndTransferMetrics(params);
  const summary = simulateAllTrials(compInputs);

  const d1 = params.motorGearDiameterMm ?? 50;
  const d2 = params.axleGearDiameterMm ?? 75;
  const ztRear = params.transferRearTeeth ?? 10;
  const d3 = params.transferRearDiameterMm ?? 40;
  const ztFront = params.transferFrontTeeth ?? 11;
  const d4 = params.transferFrontDiameterMm ?? 40;

  const locoMassKg = compInputs.inspection.massGrams / 1000;
  const g = 9.81;
  const wheelDiaM = params.wheelDiameterMm / 1000;
  const wheelRadiusMm = params.wheelDiameterMm / 2;
  const wheelRadiusM = wheelRadiusMm / 1000;
  const maxSlopeDeg = Number(((Math.atan(compInputs.wheelFrictionMu) * 180) / Math.PI).toFixed(1));
  const ramp15ForceN =
    locoMassKg * g * (Math.sin((15 * Math.PI) / 180) + 0.02 * Math.cos((15 * Math.PI) / 180));
  const usefulBatteryAh = params.batteryCapacityAh * 0.85;
  const btsRatioPct = Math.min(100, (perf.estimatedCurrentA / 43) * 100);
  const adhesionRatioPct = Math.min(100, (summary.adhesionMaxN / 60) * 100);
  const slopeAngleVisualDeg = Math.min(28, Math.max(5, maxSlopeDeg));
  const slopeRad = (slopeAngleVisualDeg * Math.PI) / 180;

  // Coordenadas dinâmicas do diagrama da rampa
  const rampBaseX = 28;
  const rampBaseY = 82;
  const rampLen = 178;
  const rampTopX = rampBaseX + rampLen * Math.cos(slopeRad);
  const rampTopY = rampBaseY - rampLen * Math.sin(slopeRad);

  return (
    <section
      id="calculos-visuais"
      className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1 max-w-3xl">
          <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
            4. Cálculos e Fórmulas Visuais de Engenharia (Atualizados ao Vivo)
          </h2>
          <p className="text-sm text-slate-600">
            Cada grandeza física recebe uma cor fixa ligando o desenho mecânico, a equação em fração real, a substituição numérica ao vivo e a legenda de cada letra.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-700 bg-slate-50 border border-slate-200 px-3 py-2 rounded-md">
          {params.motorPinionTeeth}T (Ø{d1}mm) : {params.axleSprocketTeeth}T (Ø{d2}mm) · 4×4 {ztRear}T:{ztFront}T (Ø{d3}mm) · PWM {params.pwmDutyPercent}% · Massa {compInputs.inspection.massGrams} g · μ={compInputs.wheelFrictionMu.toFixed(2)}
        </div>
      </div>

      {/* Mapa Geral Rápido das Cores por Família Física */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 bg-slate-50 border border-slate-200 rounded-md p-3.5 text-xs">
        <div className="flex items-center gap-2">
          <VarBox symbol="Z" sub="c" tone="blue" />
          <span className="text-slate-700 leading-tight">Transmissão & Rotação</span>
        </div>
        <div className="flex items-center gap-2">
          <VarBox symbol="v" tone="cyan" />
          <span className="text-slate-700 leading-tight">Cinemática no Trilho</span>
        </div>
        <div className="flex items-center gap-2">
          <VarBox symbol="τ" sub="e" tone="amber" />
          <span className="text-slate-700 leading-tight">Torque & Eficiência</span>
        </div>
        <div className="flex items-center gap-2">
          <VarBox symbol="F" sub="atr" tone="emerald" />
          <span className="text-slate-700 leading-tight">Força & Atrito μ</span>
        </div>
        <div className="flex items-center gap-2">
          <VarBox symbol="θ" tone="violet" />
          <span className="text-slate-700 leading-tight">Inclinação de Rampa</span>
        </div>
        <div className="flex items-center gap-2">
          <VarBox symbol="I" tone="rose" />
          <span className="text-slate-700 leading-tight">Corrente & Bateria</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* BLOCO 01: RELAÇÃO DE TRANSMISSÃO E ROTAÇÃO */}
        <article className="border border-slate-200 rounded-md overflow-hidden bg-white flex flex-col">
          <div className={`px-4 py-2.5 border-b flex items-center justify-between ${TONE_HEADER.blue}`}>
            <h3 className="text-sm font-bold">01. Relação de Transmissão & Rotação na Roda</h3>
            <span className="text-xs font-mono tabular-nums font-bold">
              {perf.gearRatio.toFixed(2)}:1 → {perf.wheelRpm.toFixed(0)} rpm
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
            {/* Diagrama Visual SVG: Pinhão -> Corrente -> Coroa */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 bg-slate-50 border border-slate-200 rounded-sm p-2">
                <svg viewBox="0 0 240 100" className="w-full h-24" role="img" aria-label="Diagrama da relação pinhão e coroa com corrente #25">
                  {/* Corrente 1 ligando motor à coroa traseira */}
                  <line x1="58" y1="30" x2="176" y2="20" stroke="#475569" strokeWidth="2.5" strokeDasharray="4 2" />
                  <line x1="58" y1="70" x2="176" y2="80" stroke="#475569" strokeWidth="2.5" strokeDasharray="4 2" />
                  {/* Pinhão Motor (50 mm / 13T) */}
                  <circle cx="58" cy="50" r="20" fill="#fef3c7" stroke="#d97706" strokeWidth="2.2" />
                  <circle cx="58" cy="50" r="5" fill="#d97706" />
                  <text x="58" y="90" textAnchor="middle" className="fill-amber-900 text-[9.5px] font-mono font-bold">
                    Zp={params.motorPinionTeeth}T (Ø{d1})
                  </text>
                  {/* Coroa Eixo (75 mm / 18T) */}
                  <circle cx="176" cy="50" r="30" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="2.4" />
                  <circle cx="176" cy="50" r="8" fill="#1d4ed8" />
                  <text x="176" y="94" textAnchor="middle" className="fill-blue-900 text-[9.5px] font-mono font-bold">
                    Zc={params.axleSprocketTeeth}T (Ø{d2})
                  </text>
                  {/* Seta de redução */}
                  <text x="115" y="54" textAnchor="middle" className="fill-slate-700 text-[10px] font-mono font-bold">
                    i₁ = {perf.gearRatio.toFixed(2)}×
                  </text>
                </svg>
              </div>

              {/* Equações em Fração Real + Substituição */}
              <div className="sm:col-span-7 space-y-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <VarBox symbol="i" tone="violet" large />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <Fraction
                      num={<VarBox symbol="Z" sub="c" tone="blue" />}
                      den={<VarBox symbol="Z" sub="p" tone="amber" />}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-mono">→</span>
                    <Fraction
                      num={<ValBox value={`${params.axleSprocketTeeth}`} tone="blue" />}
                      den={<ValBox value={`${params.motorPinionTeeth}`} tone="amber" />}
                    />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <ValBox value={`${perf.gearRatio.toFixed(2)}:1`} tone="violet" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <VarBox symbol="n" sub="r" tone="cyan" large />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <Fraction
                      num={
                        <>
                          <VarBox symbol="N" sub="m" tone="amber" />
                          <span className="font-mono text-slate-600">×</span>
                          <VarBox symbol="D" tone="emerald" />
                        </>
                      }
                      den={<VarBox symbol="i" tone="violet" />}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-mono">→</span>
                    <Fraction
                      num={
                        <>
                          <ValBox value={`${params.motorMaxRpm}`} tone="amber" />
                          <span className="font-mono text-slate-600">×</span>
                          <ValBox value={`${(params.pwmDutyPercent / 100).toFixed(2)}`} tone="emerald" />
                        </>
                      }
                      den={<ValBox value={perf.gearRatio.toFixed(2)} tone="violet" />}
                    />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <ValBox value={`${perf.wheelRpm.toFixed(0)} rpm`} tone="cyan" />
                  </div>
                </div>
              </div>
            </div>

            <SymbolLegendTable
              rows={[
                { symbol: 'i', tone: 'violet', meaning: 'Relação cinemática por dentes (Ø dá 75/50 = 1,50)', liveValue: `${perf.gearRatio.toFixed(2)} : 1` },
                { symbol: 'Z', sub: 'c', tone: 'blue', meaning: `Coroa receptora no eixo traseiro (Ø ${d2} mm)`, liveValue: `${params.axleSprocketTeeth} dentes` },
                { symbol: 'Z', sub: 'p', tone: 'amber', meaning: `Engrenagem motora na parafusadeira (Ø ${d1} mm)`, liveValue: `${params.motorPinionTeeth} dentes` },
                { symbol: 'N', sub: 'm', tone: 'amber', meaning: 'Rotação nominal máx. do motor ALOBRAX', liveValue: `${params.motorMaxRpm} rpm` },
                { symbol: 'D', tone: 'emerald', meaning: 'Fator do ciclo PWM (gatilho R2)', liveValue: `${params.pwmDutyPercent}% (${(params.pwmDutyPercent / 100).toFixed(2)})` },
                { symbol: 'n', sub: 'r', tone: 'cyan', meaning: 'Rotação nas rodas traseiras (diant. ' + perf.frontWheelRpm.toFixed(0) + ' rpm)', liveValue: `${perf.wheelRpm.toFixed(0)} rpm` },
              ]}
            />
          </div>
        </article>

        {/* BLOCO 02: VELOCIDADE LINEAR NO TRILHO */}
        <article className="border border-slate-200 rounded-md overflow-hidden bg-white flex flex-col">
          <div className={`px-4 py-2.5 border-b flex items-center justify-between ${TONE_HEADER.cyan}`}>
            <h3 className="text-sm font-bold">02. Velocidade Linear no Trilho</h3>
            <span className="text-xs font-mono tabular-nums font-bold">
              {perf.linearSpeedMs.toFixed(2)} m/s · {perf.linearSpeedKmh.toFixed(2)} km/h
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Diagrama Visual Roda Rolando no Trilho */}
              <div className="sm:col-span-5 bg-slate-50 border border-slate-200 rounded-sm p-2">
                <svg viewBox="0 0 250 104" className="w-full h-24" role="img" aria-label="Diagrama do diâmetro da roda e velocidade linear no trilho">
                  {/* Trilho */}
                  <line x1="12" y1="84" x2="238" y2="84" stroke="#334155" strokeWidth="3" />
                  {/* Roda */}
                  <circle cx="52" cy="57" r="25" fill="#cffafe" stroke="#0e7490" strokeWidth="2.4" />
                  <circle cx="52" cy="57" r="5" fill="#0e7490" />
                  {/* Cota de diâmetro Dr */}
                  <line x1="52" y1="32" x2="52" y2="82" stroke="#1d4ed8" strokeWidth="1.6" strokeDasharray="3 2" />
                  <text x="52" y="21" textAnchor="middle" className="fill-blue-900 text-[9.5px] font-mono font-bold">
                    Dr = {params.wheelDiameterMm.toFixed(1)} mm
                  </text>
                  {/* Seta de velocidade v */}
                  <line x1="92" y1="48" x2="210" y2="48" stroke="#0e7490" strokeWidth="3" />
                  <polygon points="210,42 224,48 210,54" fill="#0e7490" />
                  <text x="156" y="37" textAnchor="middle" className="fill-cyan-900 text-[10px] font-mono font-bold">
                    v = {perf.linearSpeedMs.toFixed(2)} m/s
                  </text>
                  <text x="92" y="68" textAnchor="start" className="fill-slate-600 text-[9.5px] font-mono">
                    1 volta = π·Dr = {(Math.PI * params.wheelDiameterMm).toFixed(0)} mm
                  </text>
                </svg>
              </div>

              <div className="sm:col-span-7 space-y-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <VarBox symbol="v" tone="cyan" large />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <Fraction
                      num={<VarBox symbol="n" sub="r" tone="blue" />}
                      den={<VarBox symbol="60" tone="slate" />}
                    />
                    <span className="font-mono text-slate-600">×</span>
                    <VarBox symbol="π" tone="slate" />
                    <span className="font-mono text-slate-600">×</span>
                    <VarBox symbol="D" sub="r" tone="amber" />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-mono">→</span>
                    <Fraction
                      num={<ValBox value={perf.wheelRpm.toFixed(0)} tone="blue" />}
                      den={<ValBox value="60" tone="slate" />}
                    />
                    <span className="font-mono text-slate-600">×</span>
                    <ValBox value="3,14" tone="slate" />
                    <span className="font-mono text-slate-600">×</span>
                    <ValBox value={wheelDiaM.toFixed(3)} tone="amber" />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <ValBox value={`${perf.linearSpeedMs.toFixed(2)} m/s`} tone="cyan" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <VarBox symbol="V" tone="emerald" large />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <VarBox symbol="v" tone="cyan" />
                    <span className="font-mono text-slate-600">×</span>
                    <VarBox symbol="3,6" tone="slate" />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-mono">→</span>
                    <ValBox value={perf.linearSpeedMs.toFixed(2)} tone="cyan" />
                    <span className="font-mono text-slate-600">×</span>
                    <ValBox value="3,6" tone="slate" />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <ValBox value={`${perf.linearSpeedKmh.toFixed(2)} km/h`} tone="emerald" />
                  </div>
                </div>
              </div>
            </div>

            <SymbolLegendTable
              rows={[
                { symbol: 'v', tone: 'cyan', meaning: 'Velocidade linear em metros/seg', liveValue: `${perf.linearSpeedMs.toFixed(2)} m/s` },
                { symbol: 'n', sub: 'r', tone: 'blue', meaning: 'Rotação da roda por minuto', liveValue: `${perf.wheelRpm.toFixed(0)} rpm` },
                { symbol: '60', tone: 'slate', meaning: 'Segundos em 1 minuto (rpm → rps)', liveValue: '60 s/min' },
                { symbol: 'π', tone: 'slate', meaning: 'Constante circular (pi)', liveValue: '3,1416' },
                { symbol: 'D', sub: 'r', tone: 'amber', meaning: 'Diâmetro de pista da roda em metros', liveValue: `${wheelDiaM.toFixed(4)} m` },
                { symbol: 'V', tone: 'emerald', meaning: 'Velocidade convertida (× 3,6)', liveValue: `${perf.linearSpeedKmh.toFixed(2)} km/h` },
              ]}
            />
          </div>
        </article>

        {/* BLOCO 03: TORQUE MULTIPLICADO NO EIXO MOTRIZ */}
        <article className="border border-slate-200 rounded-md overflow-hidden bg-white flex flex-col">
          <div className={`px-4 py-2.5 border-b flex items-center justify-between ${TONE_HEADER.amber}`}>
            <h3 className="text-sm font-bold">03. Torque Multiplicado no Eixo Motriz</h3>
            <span className="text-xs font-mono tabular-nums font-bold">
              {perf.wheelTorqueNm.toFixed(1)} N·m no eixo
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Diagrama Visual: Fluxo de Multiplicação e Perda na Corrente */}
              <div className="sm:col-span-5 bg-slate-50 border border-slate-200 rounded-sm p-3 space-y-2">
                <div className="space-y-1 text-[10px] font-mono">
                  <div className="flex justify-between text-amber-900 font-semibold">
                    <span>Entrada Motor (τm)</span>
                    <span>{params.motorTorqueNm.toFixed(0)} N·m</span>
                  </div>
                  <div className="h-2.5 bg-slate-200 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${Math.min(100, (params.motorTorqueNm / Math.max(1, perf.wheelTorqueNm)) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-1 text-[10px] font-mono">
                  <div className="flex justify-between gap-2 text-blue-900 font-semibold">
                    <span>Saída Eixo (τe)</span>
                    <span className="shrink-0">{perf.wheelTorqueNm.toFixed(1)} N·m</span>
                  </div>
                  <div className="h-3 bg-slate-200 rounded-sm overflow-hidden flex">
                    <div
                      className="h-full bg-blue-700"
                      style={{ width: `${(params.drivetrainEfficiency * 100).toFixed(0)}%` }}
                    />
                    <div
                      className="h-full bg-rose-300"
                      style={{ width: `${(100 - params.drivetrainEfficiency * 100).toFixed(0)}%` }}
                      title="Perda por atrito na corrente e rolamentos"
                    />
                  </div>
                  <p className="text-[9.5px] text-slate-500">
                    ×{perf.gearRatio.toFixed(1)} · {(params.drivetrainEfficiency * 100).toFixed(0)}% útil · {(100 - params.drivetrainEfficiency * 100).toFixed(0)}% perda
                  </p>
                </div>
              </div>

              <div className="sm:col-span-7 space-y-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-sm p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <VarBox symbol="τ" sub="e" tone="blue" large />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <VarBox symbol="τ" sub="m" tone="amber" />
                    <span className="font-mono text-slate-600">×</span>
                    <VarBox symbol="i" tone="violet" />
                    <span className="font-mono text-slate-600">×</span>
                    <VarBox symbol="η" tone="emerald" />
                  </div>
                  <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200 w-full justify-end">
                    <ValBox value={`${params.motorTorqueNm}`} tone="amber" />
                    <span className="font-mono text-slate-600">×</span>
                    <ValBox value={perf.gearRatio.toFixed(2)} tone="violet" />
                    <span className="font-mono text-slate-600">×</span>
                    <ValBox value={params.drivetrainEfficiency.toFixed(2)} tone="emerald" />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <ValBox value={`${perf.wheelTorqueNm.toFixed(1)} N·m`} tone="blue" />
                  </div>
                </div>
              </div>
            </div>

            <SymbolLegendTable
              rows={[
                { symbol: 'τ', sub: 'e', tone: 'blue', meaning: 'Torque útil final entregue no eixo das rodas', liveValue: `${perf.wheelTorqueNm.toFixed(1)} N·m` },
                { symbol: 'τ', sub: 'm', tone: 'amber', meaning: 'Torque nominal no mandril da parafusadeira', liveValue: `${params.motorTorqueNm} N·m` },
                { symbol: 'i', tone: 'violet', meaning: 'Fator multiplicador da coroa/pinhão', liveValue: `${perf.gearRatio.toFixed(2)}×` },
                { symbol: 'η', tone: 'emerald', meaning: 'Eficiência mecânica (corrente #25 + mancais)', liveValue: `${(params.drivetrainEfficiency * 100).toFixed(0)}% (0,82)` },
              ]}
            />
          </div>
        </article>

        {/* BLOCO 04: FORÇA DO MOTOR VS LIMITE DE ADERÊNCIA */}
        <article className="border border-slate-200 rounded-md overflow-hidden bg-white flex flex-col">
          <div className={`px-4 py-2.5 border-b flex items-center justify-between gap-2 ${TONE_HEADER.emerald}`}>
            <h3 className="text-sm font-bold">04. Força do Motor vs. Aderência</h3>
            <span className="text-xs font-mono tabular-nums font-bold whitespace-nowrap shrink-0">
              Útil {summary.adhesionMaxN} N · Fm {perf.tractiveForceN.toFixed(0)} N
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Diagrama Visual Roda + Vetores Peso / Aderência */}
              <div className="sm:col-span-5 bg-slate-50 border border-slate-200 rounded-sm p-2">
                <svg viewBox="0 0 260 110" className="w-full h-24" role="img" aria-label="Diagrama de forças na roda: peso normal m·g versus força de atrito útil">
                  <line x1="12" y1="88" x2="248" y2="88" stroke="#334155" strokeWidth="3" />
                  <circle cx="58" cy="57" r="28" fill="#d1fae5" stroke="#047857" strokeWidth="2.2" />
                  <circle cx="58" cy="57" r="5" fill="#047857" />
                  {/* Raio rr */}
                  <line x1="58" y1="57" x2="58" y2="85" stroke="#d97706" strokeWidth="2" />
                  <text x="41" y="73" className="fill-amber-900 text-[9px] font-mono font-bold">rr</text>
                  {/* Força Normal m·g */}
                  <line x1="58" y1="10" x2="58" y2="39" stroke="#1d4ed8" strokeWidth="2.4" />
                  <polygon points="53,35 58,43 63,35" fill="#1d4ed8" />
                  <text x="69" y="21" className="fill-blue-900 text-[9.5px] font-mono font-bold">
                    Peso m·g = {(locoMassKg * g).toFixed(1)} N
                  </text>
                  {/* Força de Atrito Fatr */}
                  <line x1="66" y1="88" x2="176" y2="88" stroke="#059669" strokeWidth="3.5" />
                  <polygon points="174,83 186,88 174,93" fill="#059669" />
                  <text x="128" y="78" textAnchor="middle" className="fill-emerald-900 text-[9.5px] font-mono font-bold">
                    Fatr = {summary.adhesionMaxN} N
                  </text>
                  {/* Barra comparativa */}
                  <rect x="108" y="34" width="136" height="8" rx="2" fill="#e2e8f0" />
                  <rect x="108" y="34" width={`${Math.max(8, adhesionRatioPct * 1.36).toFixed(0)}`} height="8" rx="2" fill="#059669" />
                  <text x="108" y="54" className="fill-slate-600 text-[8.8px] font-mono">
                    Atrito comanda (Fm={perf.tractiveForceN.toFixed(0)} N)
                  </text>
                </svg>
              </div>

              <div className="sm:col-span-7 space-y-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <VarBox symbol="F" sub="m" tone="amber" large />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <Fraction
                      num={<VarBox symbol="τ" sub="e" tone="blue" />}
                      den={<VarBox symbol="r" sub="r" tone="violet" />}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-mono">→</span>
                    <Fraction
                      num={<ValBox value={perf.wheelTorqueNm.toFixed(1)} tone="blue" />}
                      den={<ValBox value={wheelRadiusM.toFixed(4)} tone="violet" />}
                    />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <ValBox value={`${perf.tractiveForceN.toFixed(0)} N`} tone="amber" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <VarBox symbol="F" sub="atr" tone="emerald" large />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <VarBox symbol="μ" tone="rose" />
                    <span className="font-mono text-slate-600">×</span>
                    <VarBox symbol="m" tone="blue" />
                    <span className="font-mono text-slate-600">×</span>
                    <VarBox symbol="g" tone="slate" />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-mono">→</span>
                    <ValBox value={compInputs.wheelFrictionMu.toFixed(2)} tone="rose" />
                    <span className="font-mono text-slate-600">×</span>
                    <ValBox value={locoMassKg.toFixed(2)} tone="blue" />
                    <span className="font-mono text-slate-600">×</span>
                    <ValBox value="9,81" tone="slate" />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <ValBox value={`${summary.adhesionMaxN} N`} tone="emerald" />
                  </div>
                </div>
              </div>
            </div>

            <SymbolLegendTable
              rows={[
                { symbol: 'F', sub: 'm', tone: 'amber', meaning: 'Força bruta teórica gerada pelo motor na roda', liveValue: `${perf.tractiveForceN.toFixed(0)} N` },
                { symbol: 'r', sub: 'r', tone: 'violet', meaning: 'Raio da roda (metade de Dr, em metros)', liveValue: `${wheelRadiusM.toFixed(4)} m` },
                { symbol: 'F', sub: 'atr', tone: 'emerald', meaning: 'Tração útil real antes da roda patinar', liveValue: `${summary.adhesionMaxN} N` },
                { symbol: 'μ', tone: 'rose', meaning: 'Coeficiente de atrito entre roda e trilho', liveValue: `${compInputs.wheelFrictionMu.toFixed(2)}` },
                { symbol: 'm', tone: 'blue', meaning: 'Massa da locomotiva (teto de 8,0 kg)', liveValue: `${locoMassKg.toFixed(2)} kg` },
                { symbol: 'g', tone: 'slate', meaning: 'Aceleração da gravidade terrestre', liveValue: '9,81 m/s²' },
              ]}
            />
          </div>
        </article>

        {/* BLOCO 05: SUBIDA DE RAMPA (PROVA 4.3) */}
        <article className="border border-slate-200 rounded-md overflow-hidden bg-white flex flex-col">
          <div className={`px-4 py-2.5 border-b flex items-center justify-between gap-2 ${TONE_HEADER.violet}`}>
            <h3 className="text-sm font-bold">05. Força na Rampa & Ângulo Máx. (4.3)</h3>
            <span className="text-xs font-mono tabular-nums font-bold whitespace-nowrap shrink-0">
              F(15°)={ramp15ForceN.toFixed(1)} N · θmáx={maxSlopeDeg}°
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Diagrama Dinâmico do Plano Inclinado */}
              <div className="sm:col-span-5 bg-slate-50 border border-slate-200 rounded-sm p-2">
                <svg viewBox="0 0 240 100" className="w-full h-24" role="img" aria-label="Diagrama dinâmico da rampa mostrando ângulo limite θmáx">
                  {/* Base horizontal */}
                  <line x1={rampBaseX} y1={rampBaseY} x2="215" y2={rampBaseY} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 2" />
                  {/* Rampa inclinada */}
                  <line x1={rampBaseX} y1={rampBaseY} x2={rampTopX.toFixed(1)} y2={rampTopY.toFixed(1)} stroke="#6d28d9" strokeWidth="3.5" />
                  {/* Arco do ângulo */}
                  <path
                    d={`M ${rampBaseX + 38} ${rampBaseY} A 38 38 0 0 0 ${(rampBaseX + 38 * Math.cos(slopeRad)).toFixed(1)} ${(rampBaseY - 38 * Math.sin(slopeRad)).toFixed(1)}`}
                    fill="none"
                    stroke="#7c3aed"
                    strokeWidth="2"
                  />
                  <text x={rampBaseX + 46} y={rampBaseY - 7} className="fill-violet-900 text-[10px] font-mono font-bold">
                    θmáx={maxSlopeDeg}°
                  </text>
                  {/* Bloco locomotiva na rampa */}
                  <g transform={`translate(${((rampBaseX + rampTopX) / 2).toFixed(1)}, ${((rampBaseY + rampTopY) / 2 - 8).toFixed(1)}) rotate(${-slopeAngleVisualDeg})`}>
                    <rect x="-20" y="-11" width="40" height="14" rx="2" fill="#ede9fe" stroke="#5b21b6" strokeWidth="1.8" />
                    <line x1="20" y1="-4" x2="44" y2="-4" stroke="#059669" strokeWidth="2.4" />
                    <polygon points="43,-8 51,-4 43,0" fill="#059669" />
                    <text x="34" y="-10" textAnchor="middle" className="fill-emerald-900 text-[8.5px] font-mono font-bold">Fr</text>
                  </g>
                </svg>
              </div>

              <div className="sm:col-span-7 space-y-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1 whitespace-nowrap">
                    <VarBox symbol="F" sub="r" tone="violet" />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <VarBox symbol="m" tone="blue" />
                    <span className="font-mono text-slate-600">·</span>
                    <VarBox symbol="g" tone="slate" />
                    <span className="font-mono text-slate-600">·(sen</span>
                    <VarBox symbol="θ" tone="amber" />
                    <span className="font-mono text-slate-600">+</span>
                    <VarBox symbol="f" sub="r" tone="slate" />
                    <span className="font-mono text-slate-600">·cos</span>
                    <VarBox symbol="θ" tone="amber" />
                    <span className="font-mono text-slate-600">)</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-200">
                    <span className="text-[11px] font-mono text-slate-500">Para θ = 15°:</span>
                    <ValBox value={locoMassKg.toFixed(2)} tone="blue" />
                    <span className="font-mono text-slate-600">×</span>
                    <ValBox value="9,81" tone="slate" />
                    <span className="font-mono text-slate-600">× (0,259 + 0,019) =</span>
                    <ValBox value={`${ramp15ForceN.toFixed(1)} N`} tone="violet" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <VarBox symbol="θ" sub="máx" tone="violet" large />
                    <span className="font-mono font-bold text-slate-700">≈ arctan(</span>
                    <VarBox symbol="μ" tone="rose" />
                    <span className="font-mono font-bold text-slate-700">)</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-mono">→ arctan(</span>
                    <ValBox value={compInputs.wheelFrictionMu.toFixed(2)} tone="rose" />
                    <span className="font-mono text-slate-700">) =</span>
                    <ValBox value={`${maxSlopeDeg}°`} tone="violet" />
                  </div>
                </div>
              </div>
            </div>

            <SymbolLegendTable
              rows={[
                { symbol: 'F', sub: 'r', tone: 'violet', meaning: 'Força total para subir a rampa sem desacelerar', liveValue: `${ramp15ForceN.toFixed(1)} N (15°)` },
                { symbol: 'θ', tone: 'amber', meaning: 'Ângulo de inclinação da pista (5° a 25°)', liveValue: '15° (ref.)' },
                { symbol: 'f', sub: 'r', tone: 'slate', meaning: 'Coeficiente de resistência ao rolamento', liveValue: '0,02' },
                { symbol: 'θ', sub: 'máx', tone: 'violet', meaning: 'Ângulo máximo antes de perder aderência', liveValue: `${maxSlopeDeg}°` },
                { symbol: 'μ', tone: 'rose', meaning: 'Atrito roda-trilho (banda de borracha eleva μ)', liveValue: `${compInputs.wheelFrictionMu.toFixed(2)}` },
                { symbol: 'm · g', tone: 'blue', meaning: 'Peso total da locomotiva em Newtons', liveValue: `${(locoMassKg * g).toFixed(1)} N` },
              ]}
            />
          </div>
        </article>

        {/* BLOCO 06: CORRENTE ELÉTRICA NO BTS7960 & AUTONOMIA DA BATERIA */}
        <article className="border border-slate-200 rounded-md overflow-hidden bg-white flex flex-col">
          <div className={`px-4 py-2.5 border-b flex items-center justify-between ${TONE_HEADER.rose}`}>
            <h3 className="text-sm font-bold">06. Corrente no Driver BTS7960 & Autonomia</h3>
            <span className="text-xs font-mono tabular-nums font-bold">
              {perf.estimatedCurrentA.toFixed(1)} A ({perf.bts7960UtilizationPct.toFixed(1)}%) · ~{perf.estimatedAutonomyMin.toFixed(0)} min
            </span>
          </div>

          <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Medidor Visual de Corrente vs Limite 43A + Bateria */}
              <div className="sm:col-span-5 bg-slate-50 border border-slate-200 rounded-sm p-3 space-y-2.5">
                <div className="space-y-1 text-[10px] font-mono">
                  <div className="flex justify-between gap-2 font-semibold text-slate-800">
                    <span>Driver BTS7960 (43 A)</span>
                    <span className="text-rose-700 shrink-0">{perf.estimatedCurrentA.toFixed(1)} A</span>
                  </div>
                  <div className="h-3 bg-slate-200 rounded-sm overflow-hidden">
                    <div
                      className={`h-full ${
                        perf.currentWarningLevel === 'critical'
                          ? 'bg-rose-600'
                          : perf.currentWarningLevel === 'attention'
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.max(4, btsRatioPct).toFixed(0)}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-1 text-[10px] font-mono">
                  <div className="flex justify-between gap-2 font-semibold text-slate-800">
                    <span>Bateria Útil (85%)</span>
                    <span className="text-blue-800 shrink-0">{usefulBatteryAh.toFixed(2)} Ah</span>
                  </div>
                  <div className="h-3 bg-slate-200 rounded-sm overflow-hidden flex">
                    <div className="h-full bg-blue-600" style={{ width: '85%' }} />
                    <div className="h-full bg-slate-400" style={{ width: '15%' }} />
                  </div>
                  <p className="text-[9.5px] text-slate-500">
                    De {params.batteryCapacityAh.toFixed(1)} Ah totais (15% reserva Li-Ion)
                  </p>
                </div>
              </div>

              <div className="sm:col-span-7 space-y-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <VarBox symbol="I" tone="rose" large />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <Fraction
                      num={<VarBox symbol="P" sub="e" tone="amber" />}
                      den={<VarBox symbol="V" sub="b" tone="blue" />}
                    />
                    <span className="font-mono text-slate-600">≤ 43 A</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-mono">→</span>
                    <Fraction
                      num={<ValBox value={`${perf.electricalPowerW.toFixed(1)} W`} tone="amber" />}
                      den={<ValBox value={`${params.batteryVoltageV.toFixed(1)} V`} tone="blue" />}
                    />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <ValBox value={`${perf.estimatedCurrentA.toFixed(1)} A`} tone="rose" />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <VarBox symbol="t" sub="aut" tone="emerald" large />
                    <span className="font-mono font-bold text-slate-700">=</span>
                    <Fraction
                      num={
                        <>
                          <VarBox symbol="0,85" tone="slate" />
                          <span className="font-mono text-slate-600">×</span>
                          <VarBox symbol="C" tone="cyan" />
                        </>
                      }
                      den={<VarBox symbol="I" tone="rose" />}
                    />
                    <span className="font-mono text-slate-600">×</span>
                    <VarBox symbol="60" tone="slate" />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 font-mono">→</span>
                    <Fraction
                      num={<ValBox value={`${usefulBatteryAh.toFixed(2)} Ah`} tone="cyan" />}
                      den={<ValBox value={`${perf.estimatedCurrentA.toFixed(1)} A`} tone="rose" />}
                    />
                    <span className="font-mono text-slate-600">× 60 =</span>
                    <ValBox value={`~${perf.estimatedAutonomyMin.toFixed(0)} min`} tone="emerald" />
                  </div>
                </div>
              </div>
            </div>

            <SymbolLegendTable
              rows={[
                { symbol: 'I', tone: 'rose', meaning: 'Corrente elétrica drenada no BTS7960', liveValue: `${perf.estimatedCurrentA.toFixed(1)} A` },
                { symbol: 'P', sub: 'e', tone: 'amber', meaning: 'Potência elétrica consumida no momento', liveValue: `${perf.electricalPowerW.toFixed(1)} W` },
                { symbol: 'V', sub: 'b', tone: 'blue', meaning: 'Tensão nominal do pack Li-Ion embarcado', liveValue: `${params.batteryVoltageV.toFixed(1)} V` },
                { symbol: 't', sub: 'aut', tone: 'emerald', meaning: 'Tempo contínuo estimado de bateria', liveValue: `~${perf.estimatedAutonomyMin.toFixed(0)} min` },
                { symbol: '0,85', tone: 'slate', meaning: 'Fração utilizável sem descarregar demais (85%)', liveValue: '85% útil' },
                { symbol: 'C', tone: 'cyan', meaning: 'Capacidade nominal da bateria ALOBRAX', liveValue: `${params.batteryCapacityAh.toFixed(1)} Ah` },
              ]}
            />
          </div>
        </article>
      </div>

      {/* BLOCO 07: COMPRIMENTO DAS CORRENTES 1 e 2 + TRANSFERÊNCIA 4×4 (LARGURA TOTAL) */}
      <article className="border border-slate-200 rounded-md overflow-hidden bg-white">
        <div className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${TONE_HEADER.slate}`}>
          <h3 className="text-sm font-bold">
            07. Comprimento da Corrente 1 ({chain.chain1LengthCradleMm.toFixed(1)} mm), Corrente 2 ({chain.chain2LengthMm.toFixed(1)} mm) & Transferência 4×4 ({ztRear}T→{ztFront}T)
          </h3>
          <span className="text-xs font-mono tabular-nums font-bold text-blue-800">
            L₁ = {chain.chain1LengthFlatMm.toFixed(1)}–{chain.chain1LengthCradleMm.toFixed(1)} mm · L₂ = {chain.chain2LengthMm.toFixed(1)} mm
          </span>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* Diagrama Esquemático das 2 Correntes */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-sm p-2.5">
              <svg viewBox="0 0 380 136" className="w-full h-32" role="img" aria-label="Diagrama geométrico das duas correntes: Corrente 1 do motor ao eixo traseiro e Corrente 2 do eixo traseiro ao eixo dianteiro">
                {/* Corrente 2 (Eixo traseiro Ø40 -> Eixo dianteiro Ø40, C2 = 210 mm) */}
                <line x1="76" y1="68" x2="306" y2="68" stroke="#047857" strokeWidth="2.5" strokeDasharray="5 3" />
                <line x1="76" y1="104" x2="306" y2="104" stroke="#047857" strokeWidth="2.5" strokeDasharray="5 3" />
                {/* Corrente 1 (Eixo traseiro Ø75 -> Motor Ø50, C1 = 108 mm) */}
                <line x1="76" y1="59" x2="196" y2="30" stroke="#1d4ed8" strokeWidth="2.5" strokeDasharray="4 2" />
                <line x1="76" y1="113" x2="196" y2="62" stroke="#1d4ed8" strokeWidth="2.5" strokeDasharray="4 2" />

                {/* Eixo traseiro: Coroa 18T (Ø75mm) + Transf 10T (Ø40mm) */}
                <circle cx="76" cy="86" r="27" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="2" />
                <circle cx="76" cy="86" r="18" fill="#d1fae5" stroke="#047857" strokeWidth="2" />
                <text x="76" y="16" textAnchor="middle" className="fill-blue-900 text-[8.5px] font-mono font-bold">
                  Tras: {params.axleSprocketTeeth}T(Ø{d2}) / {ztRear}T(Ø{d3})
                </text>

                {/* Motor: 13T (Ø50mm) */}
                <circle cx="196" cy="46" r="16" fill="#fef3c7" stroke="#d97706" strokeWidth="2.2" />
                <text x="220" y="20" textAnchor="start" className="fill-amber-900 text-[8.5px] font-mono font-bold">
                  Motor: {params.motorPinionTeeth}T (Ø{d1})
                </text>

                {/* Eixo dianteiro: 11T (Ø40mm) */}
                <circle cx="306" cy="86" r="18" fill="#d1fae5" stroke="#047857" strokeWidth="2.2" />
                <text x="306" y="58" textAnchor="middle" className="fill-emerald-900 text-[8.5px] font-mono font-bold">
                  Diant: {ztFront}T (Ø{d4})
                </text>

                <text x="130" y="34" textAnchor="middle" className="fill-blue-800 text-[8.5px] font-mono font-bold">
                  L₁={chain.chain1LengthCradleMm.toFixed(1)}mm
                </text>
                <text x="191" y="128" textAnchor="middle" className="fill-emerald-800 text-[9px] font-mono font-bold">
                  C₂={chain.chain2CenterMm}mm → L₂={chain.chain2LengthMm.toFixed(1)}mm
                </text>
              </svg>
            </div>

            {/* Fórmulas de Comprimento + Transferência 4x4 */}
            <div className="lg:col-span-7 space-y-2.5 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <VarBox symbol="L" sub="1" tone="blue" large />
                  <span className="font-mono font-bold text-slate-700">= 2·</span>
                  <VarBox symbol="C" sub="1" tone="violet" />
                  <span className="font-mono text-slate-600">+</span>
                  <Fraction
                    num={
                      <>
                        <VarBox symbol="π" tone="slate" />
                        <span className="font-mono text-slate-600">(</span>
                        <VarBox symbol="D" sub="1" tone="amber" />
                        <span className="font-mono text-slate-600">+</span>
                        <VarBox symbol="D" sub="2" tone="blue" />
                        <span className="font-mono text-slate-600">)</span>
                      </>
                    }
                    den={<ValBox value="2" tone="slate" />}
                  />
                  <span className="font-mono text-slate-600">+</span>
                  <Fraction
                    num={
                      <>
                        <span className="font-mono text-slate-600">(</span>
                        <VarBox symbol="D" sub="2" tone="blue" />
                        <span className="font-mono text-slate-600">−</span>
                        <VarBox symbol="D" sub="1" tone="amber" />
                        <span className="font-mono text-slate-600">)²</span>
                      </>
                    }
                    den={
                      <>
                        <span className="font-mono text-slate-600">4·</span>
                        <VarBox symbol="C" sub="1" tone="violet" />
                      </>
                    }
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400 font-mono">→</span>
                  <ValBox value={`${chain.chain1LengthCradleMm.toFixed(1)} mm`} tone="blue" />
                  <span className="text-[11px] font-mono text-slate-500">
                    ({chain.chain1LengthFlatMm.toFixed(1)} mm em C₁=105)
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-sm p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <VarBox symbol="L" sub="2" tone="emerald" large />
                  <span className="font-mono font-bold text-slate-700">= 2·</span>
                  <VarBox symbol="C" sub="2" tone="violet" />
                  <span className="font-mono text-slate-600">+</span>
                  <Fraction
                    num={
                      <>
                        <VarBox symbol="π" tone="slate" />
                        <span className="font-mono text-slate-600">(</span>
                        <VarBox symbol="D" sub="3" tone="emerald" />
                        <span className="font-mono text-slate-600">+</span>
                        <VarBox symbol="D" sub="4" tone="emerald" />
                        <span className="font-mono text-slate-600">)</span>
                      </>
                    }
                    den={<ValBox value="2" tone="slate" />}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400 font-mono">→</span>
                  <ValBox value={`2×${chain.chain2CenterMm} + π×${(d3 + d4) / 2}`} tone="slate" />
                  <span className="font-mono font-bold text-slate-700">=</span>
                  <ValBox value={`${chain.chain2LengthMm.toFixed(1)} mm`} tone="emerald" />
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-sm px-3 py-2 text-[11px] text-amber-950 leading-relaxed">
                <strong className="font-semibold">Atenção Cinemática 4×4 ({ztRear}T → {ztFront}T):</strong>{' '}
                O eixo dianteiro gira a{' '}
                <strong className="font-mono">
                  n_diant = n_tras × ({ztRear}/{ztFront}) = {perf.frontWheelRpm.toFixed(0)} rpm
                </strong>{' '}
                ({chain.axleSpeedMismatchPct.toFixed(1)}% diferente do eixo traseiro de {perf.wheelRpm.toFixed(0)} rpm) com rodas idênticas de Ø {params.wheelDiameterMm.toFixed(2)} mm — caso cause travamento nos trilhos, recomenda-se igualar os dentes ({ztRear}T:{ztRear}T ou {ztFront}T:{ztFront}T).
              </div>
            </div>
          </div>

          <SymbolLegendTable
            rows={[
              { symbol: 'L', sub: '1', tone: 'blue', meaning: 'Comprimento total da Corrente 1 (Motor → Eixo traseiro)', liveValue: `${chain.chain1LengthCradleMm.toFixed(1)} mm (C₁=108) / ${chain.chain1LengthFlatMm.toFixed(1)} mm (C₁=105)` },
              { symbol: 'L', sub: '2', tone: 'emerald', meaning: 'Comprimento total da Corrente 2 (Transferência 4×4)', liveValue: `${chain.chain2LengthMm.toFixed(1)} mm` },
              { symbol: 'D', sub: '1,2', tone: 'amber', meaning: 'Diâmetros das engrenagens da Corrente 1', liveValue: `D₁=${d1} mm (${params.motorPinionTeeth}T) · D₂=${d2} mm (${params.axleSprocketTeeth}T)` },
              { symbol: 'D', sub: '3,4', tone: 'emerald', meaning: 'Diâmetros das engrenagens da Corrente 2 (4×4)', liveValue: `D₃=${d3} mm (${ztRear}T) · D₄=${d4} mm (${ztFront}T)` },
              { symbol: 'C', sub: '1', tone: 'violet', meaning: 'Distância entre centros Motor ↔ Eixo traseiro', liveValue: `105 mm (plano) / ${chain.chain1CenterMm} mm (berço)` },
              { symbol: 'C', sub: '2', tone: 'violet', meaning: 'Distância entre-eixos Traseiro ↔ Dianteiro', liveValue: `${chain.chain2CenterMm} mm` },
            ]}
          />
        </div>
      </article>
    </section>
  );
}
