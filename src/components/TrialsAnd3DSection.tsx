import { useState } from 'react';
import { CheckCircle2, XCircle, ExternalLink, RotateCcw, Activity } from 'lucide-react';
import {
  CompetitionInputs,
  DEFAULT_COMPETITION_INPUTS,
  TrialId,
  computeLiveTrialTelemetry,
  simulateAllTrials,
} from '../utils/competitionSim';
import { Locomotive2DCanvas } from './Locomotive2DCanvas';
import { Locomotive3DViewport } from './Locomotive3DViewport';
import { RegulationBarChart } from './RegulationBarChart';

interface TrialsAnd3DSectionProps {
  inputs: CompetitionInputs;
  onChangeInputs: (next: CompetitionInputs) => void;
}

const TRIAL_TABS: Array<{ id: TrialId; code: string; label: string }> = [
  { id: 'helpers', code: '4.2', label: 'Tração Helpers (0–20 kg)' },
  { id: 'elevation', code: '4.3', label: 'Rampa de Elevação (5°–25°)' },
  { id: 'acceleration', code: '4.4', label: 'Aceleração (2500 mm)' },
  { id: 'tug-of-war', code: '4.5', label: 'Cabo de Guerra (1,2 m)' },
];

type ViewMode = '3d' | '2d' | 'split';

export function TrialsAnd3DSection({ inputs, onChangeInputs }: TrialsAnd3DSectionProps) {
  const [activeTrial, setActiveTrial] = useState<TrialId>('helpers');
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [selectedHelpersIdx, setSelectedHelpersIdx] = useState<number>(3); // 8 kg padrão
  const [selectedElevIdx, setSelectedElevIdx] = useState<number>(2); // 15° padrão
  const [simClockS, setSimClockS] = useState<number>(0);

  const summary = simulateAllTrials(inputs);
  const telemetry = computeLiveTrialTelemetry(
    activeTrial,
    summary,
    inputs,
    selectedHelpersIdx,
    selectedElevIdx,
    simClockS,
  );

  return (
    <div className="space-y-8">
      {/* Cabeçalho e KPIs de Desempenho no Regulamento */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1">
            <p className="text-xs font-mono text-blue-700 font-semibold">
              Regulamento Cavalos de Ferro 2026 · UFSC Joinville · Bitola 150 mm
            </p>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
              Simulador Oficial de Provas, Pontuação e Animação 2D/3D
            </h1>
            <p className="text-sm text-slate-600 max-w-3xl">
              Verifique conformidade na inspeção técnica (bitola 150 mm, engate 105–110 mm, peso ≤ 8000 g), simule o
              desempenho físico e pontuação nas 5 provas e importe seu modelo 3D com animações.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/assets/aistudio/Regulamento-Cavalos-de-Ferro-2026_03d893c8.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <span>Abrir Regulamento PDF</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => onChangeInputs(DEFAULT_COMPETITION_INPUTS)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Padrão Oficial</span>
            </button>
          </div>
        </div>

        {/* Placar Total & Pontos Ficha 2 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-slate-900 text-white rounded-md p-4">
            <p className="text-xs text-slate-300">Pontuação Total</p>
            <p
              data-testid="total-competition-score"
              className="text-2xl font-bold font-mono tabular-nums text-white mt-1"
            >
              {summary.totalScore.toFixed(1)} <span className="text-xs font-normal text-slate-400">/ 50 pts</span>
            </p>
            <p className="text-[11px] font-mono text-emerald-400 mt-1">
              {summary.inspection.passed ? 'Inspeção Aprovada' : 'Pendência na Inspeção'}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <p className="text-xs text-slate-500">4.1 Projeto</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.projectScore.toFixed(1)} <span className="text-xs font-normal text-slate-500">pts</span>
            </p>
            <p className="text-[11px] font-mono text-slate-500 mt-1">
              Penalidade: -{summary.inspection.projectPenaltyPts.toFixed(1)}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <p className="text-xs text-slate-500">4.2 Helpers</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.helpers.points} <span className="text-xs font-normal text-slate-500">pts</span>
            </p>
            <p className="text-[11px] font-mono text-slate-500 mt-1">
              Máx: {summary.helpers.maxLoadPassedKg >= 0 ? `+${summary.helpers.maxLoadPassedKg} kg` : 'Falhou'} ({summary.helpers.projectedRank}º)
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <p className="text-xs text-slate-500">4.3 Elevação</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.elevation.points} <span className="text-xs font-normal text-slate-500">pts</span>
            </p>
            <p className="text-[11px] font-mono text-slate-500 mt-1">
              Rampa: {summary.elevation.maxAnglePassedDeg}° ({summary.elevation.projectedRank}º)
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <p className="text-xs text-slate-500">4.4 Aceleração</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.acceleration.points} <span className="text-xs font-normal text-slate-500">pts</span>
            </p>
            <p className="text-[11px] font-mono text-slate-500 mt-1">
              2,5 m em {summary.acceleration.bestTimeS.toFixed(2)} s ({summary.acceleration.projectedRank}º)
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <p className="text-xs text-slate-500">4.5 Cabo de Guerra</p>
            <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.tugOfWar.points} <span className="text-xs font-normal text-slate-500">pts</span>
            </p>
            <p className="text-[11px] font-mono text-slate-500 mt-1">
              {summary.tugOfWar.projectedStage} ({summary.tugOfWar.netPullForceN >= 0 ? '+' : ''}
              {summary.tugOfWar.netPullForceN} N)
            </p>
          </div>
        </div>
      </section>

      {/* Palco Principal: Animação 2D e 3D + Importação 3D */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Visualização Dinâmica 2D e 3D nas Provas da Competição
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Alterne entre as provas do regulamento e escolha o modo 3D PBR (com importador de modelos/animações), 2D ou simultâneo.
            </p>
          </div>

          <div
            role="group"
            aria-label="Modo de visualização"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {(
              [
                { id: '3d', label: 'Animação 3D + Importar' },
                { id: '2d', label: 'Animação 2D' },
                { id: 'split', label: '2D + 3D Simultâneo' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === m.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Seletor de Prova e Sub-estágio */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {TRIAL_TABS.map((t) => {
              const active = activeTrial === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTrial(t.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-mono mr-1.5">{t.code}{' '}</span>
                  {t.label}
                </button>
              );
            })}
          </div>

          {activeTrial === 'helpers' && (
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="helpers-stage-select" className="font-medium text-slate-700">
                Carga do Vagão:
              </label>
              <select
                id="helpers-stage-select"
                value={selectedHelpersIdx}
                onChange={(e) => setSelectedHelpersIdx(Number(e.target.value))}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-mono"
              >
                {summary.helpers.stages.map((st, idx) => (
                  <option key={st.loadKg} value={idx}>
                    +{st.loadKg} kg ({st.passed ? 'Aprovado' : st.limitingFactor})
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeTrial === 'elevation' && (
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="elev-stage-select" className="font-medium text-slate-700">
                Inclinação da Rampa:
              </label>
              <select
                id="elev-stage-select"
                value={selectedElevIdx}
                onChange={(e) => setSelectedElevIdx(Number(e.target.value))}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-mono"
              >
                {summary.elevation.stages.map((st, idx) => (
                  <option key={st.angleDeg} value={idx}>
                    {st.angleDeg}° ({st.passed ? 'Sobe 2,0 m' : st.limitingFactor})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Viewports */}
        <div className={viewMode === 'split' ? 'grid grid-cols-1 xl:grid-cols-2 gap-6 items-start' : 'space-y-6'}>
          {(viewMode === '3d' || viewMode === 'split') && (
            <Locomotive3DViewport
              trial={activeTrial}
              summary={summary}
              inputs={inputs}
              selectedHelpersIdx={selectedHelpersIdx}
              selectedElevIdx={selectedElevIdx}
              onTimeUpdate={setSimClockS}
            />
          )}
          {(viewMode === '2d' || viewMode === 'split') && (
            <Locomotive2DCanvas
              trial={activeTrial}
              summary={summary}
              inputs={inputs}
              selectedHelpersIdx={selectedHelpersIdx}
              selectedElevIdx={selectedElevIdx}
              onTimeUpdate={viewMode === '2d' ? setSimClockS : undefined}
            />
          )}
        </div>

        {/* Telemetria Dinâmica ao Vivo — Atualiza ao Decorrer da Prova e Conforme a Configuração */}
        <div
          data-testid="live-trial-telemetry-panel"
          className="bg-slate-950 text-white border border-slate-800 rounded-md p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-mono font-semibold text-blue-300">
              <Activity className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Telemetria ao Vivo na Pista</span>
              <span className="text-slate-500">·</span>
              <span
                data-testid="live-phase-label"
                className={telemetry.slipping ? 'text-rose-400' : 'text-emerald-400'}
              >
                {telemetry.phaseLabel}
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              Config ativa: {telemetry.locoMassKg.toFixed(2)} kg · μ={inputs.wheelFrictionMu.toFixed(2)} · Relação {telemetry.gearRatio.toFixed(2)}:1 · PWM máx {inputs.drivetrain.pwmDutyPercent}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-slate-900 border border-slate-800 rounded-sm p-3">
              <p className="text-[11px] text-slate-400">Velocidade Instantânea</p>
              <p
                data-testid="live-speed-kmh"
                className="text-lg font-bold font-mono tabular-nums text-amber-300 mt-0.5"
              >
                {telemetry.speedKmh.toFixed(2)} <span className="text-xs font-normal text-slate-400">km/h</span>
              </p>
              <p className="text-[11px] font-mono tabular-nums text-slate-300">
                {telemetry.speedMs.toFixed(2)} m/s
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-sm p-3">
              <p className="text-[11px] text-slate-400">Percurso & Cronômetro</p>
              <p
                data-testid="live-distance-m"
                className="text-lg font-bold font-mono tabular-nums text-white mt-0.5"
              >
                {telemetry.distanceM.toFixed(2)} <span className="text-xs font-normal text-slate-400">/ {telemetry.targetDistanceM.toFixed(2)} m</span>
              </p>
              <p className="text-[11px] font-mono tabular-nums text-slate-300">
                t = {telemetry.cycleTimeS.toFixed(2)} s ({telemetry.progressPct}%)
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-sm p-3">
              <p className="text-[11px] text-slate-400">Rotação (Roda / Motor)</p>
              <p
                data-testid="live-wheel-rpm"
                className="text-lg font-bold font-mono tabular-nums text-cyan-300 mt-0.5"
              >
                {telemetry.wheelRpm} <span className="text-xs font-normal text-slate-400">rpm</span>
              </p>
              <p className="text-[11px] font-mono tabular-nums text-slate-300">
                Motor: {telemetry.motorRpm} rpm ({telemetry.gearRatio.toFixed(2)}:1)
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-sm p-3">
              <p className="text-[11px] text-slate-400">Corrente & Ciclo PWM</p>
              <p
                data-testid="live-current-a"
                className="text-lg font-bold font-mono tabular-nums text-emerald-300 mt-0.5"
              >
                {telemetry.currentA.toFixed(1)} <span className="text-xs font-normal text-slate-400">/ 43 A</span>
              </p>
              <p className="text-[11px] font-mono tabular-nums text-slate-300">
                PWM ativo: {telemetry.pwmPct}%
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-sm p-3 col-span-2 sm:col-span-1">
              <p className="text-[11px] text-slate-400">Força Trativa vs. Prova</p>
              <p
                data-testid="live-tractive-n"
                className="text-lg font-bold font-mono tabular-nums text-blue-300 mt-0.5"
              >
                {telemetry.tractiveForceN.toFixed(1)} <span className="text-xs font-normal text-slate-400">N</span>
              </p>
              <p className="text-[11px] font-mono tabular-nums text-slate-300">
                Exigida: {telemetry.requiredForceN.toFixed(1)} N (μ·m·g {telemetry.adhesionLimitN.toFixed(1)} N)
              </p>
            </div>
          </div>

          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                telemetry.slipping ? 'bg-rose-500' : telemetry.finished ? 'bg-emerald-500' : 'bg-amber-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, telemetry.progressPct))}%` }}
            />
          </div>
        </div>
      </section>

      {/* Gráfico de Barras Comparativo (Recharts) — Desempenho vs. Limites Mínimos do Regulamento */}
      <RegulationBarChart summary={summary} inputs={inputs} />

      {/* Painel de Ajuste Físico + Inspeção Inicial (150 mm) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Parâmetros Físicos da Locomotiva & Pista
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Ajuste massa com lastro, coeficiente de atrito das rodas, engate e relação pinhão/coroa.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <label htmlFor="comp-mass">Massa Total da Locomotiva (máx. 8000 g)</label>
                <span className="font-mono tabular-nums text-slate-900">
                  {inputs.inspection.massGrams} g ({(inputs.inspection.massGrams / 1000).toFixed(2)} kg)
                </span>
              </div>
              <input
                id="comp-mass"
                type="range"
                min={3200}
                max={8500}
                step={100}
                value={inputs.inspection.massGrams}
                onChange={(e) => {
                  const g = Number(e.target.value);
                  onChangeInputs({
                    ...inputs,
                    inspection: { ...inputs.inspection, massGrams: g },
                    drivetrain: { ...inputs.drivetrain, totalMassKg: g / 1000 },
                  });
                }}
                className="w-full accent-blue-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <label htmlFor="comp-mu">Atrito Roda-Trilho (μ · banda de borracha / aço)</label>
                <span className="font-mono tabular-nums text-slate-900">μ = {inputs.wheelFrictionMu.toFixed(2)}</span>
              </div>
              <input
                id="comp-mu"
                type="range"
                min={0.18}
                max={0.58}
                step={0.02}
                value={inputs.wheelFrictionMu}
                onChange={(e) =>
                  onChangeInputs({ ...inputs, wheelFrictionMu: Number(e.target.value) })
                }
                className="w-full accent-blue-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <label htmlFor="comp-pwm">Limite de Potência / Gatilho PS4 (PWM %)</label>
                <span className="font-mono tabular-nums text-slate-900">{inputs.drivetrain.pwmDutyPercent}%</span>
              </div>
              <input
                id="comp-pwm"
                type="range"
                min={30}
                max={100}
                step={5}
                value={inputs.drivetrain.pwmDutyPercent}
                onChange={(e) =>
                  onChangeInputs({
                    ...inputs,
                    drivetrain: { ...inputs.drivetrain, pwmDutyPercent: Number(e.target.value) },
                  })
                }
                className="w-full accent-amber-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="comp-pinion" className="block text-xs font-medium text-slate-700 mb-1">
                  Motor {inputs.drivetrain.motorGearDiameterMm ?? 50} mm (Dentes)
                </label>
                <input
                  id="comp-pinion"
                  type="number"
                  min={8}
                  max={28}
                  value={inputs.drivetrain.motorPinionTeeth}
                  onChange={(e) =>
                    onChangeInputs({
                      ...inputs,
                      drivetrain: { ...inputs.drivetrain, motorPinionTeeth: Number(e.target.value) || 13 },
                    })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="comp-sprocket" className="block text-xs font-medium text-slate-700 mb-1">
                  Coroa Eixo {inputs.drivetrain.axleGearDiameterMm ?? 75} mm (Dentes)
                </label>
                <input
                  id="comp-sprocket"
                  type="number"
                  min={12}
                  max={60}
                  value={inputs.drivetrain.axleSprocketTeeth}
                  onChange={(e) =>
                    onChangeInputs({
                      ...inputs,
                      drivetrain: { ...inputs.drivetrain, axleSprocketTeeth: Number(e.target.value) || 18 },
                    })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="comp-transfer-rear" className="block text-xs font-medium text-slate-700 mb-1">
                  4×4 Traseira {inputs.drivetrain.transferRearDiameterMm ?? 40} mm (T)
                </label>
                <input
                  id="comp-transfer-rear"
                  type="number"
                  min={8}
                  max={30}
                  value={inputs.drivetrain.transferRearTeeth ?? 10}
                  onChange={(e) =>
                    onChangeInputs({
                      ...inputs,
                      drivetrain: { ...inputs.drivetrain, transferRearTeeth: Number(e.target.value) || 10 },
                    })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="comp-transfer-front" className="block text-xs font-medium text-slate-700 mb-1">
                  4×4 Dianteira {inputs.drivetrain.transferFrontDiameterMm ?? 40} mm (T)
                </label>
                <input
                  id="comp-transfer-front"
                  type="number"
                  min={8}
                  max={30}
                  value={inputs.drivetrain.transferFrontTeeth ?? 11}
                  onChange={(e) =>
                    onChangeInputs({
                      ...inputs,
                      drivetrain: { ...inputs.drivetrain, transferFrontTeeth: Number(e.target.value) || 11 },
                    })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="comp-gauge" className="block text-xs font-medium text-slate-700 mb-1">
                  Bitola entre Rodas (mm)
                </label>
                <input
                  id="comp-gauge"
                  type="number"
                  value={inputs.inspection.trackGaugeMm}
                  onChange={(e) => {
                    const v = Number(e.target.value) || 150;
                    onChangeInputs({
                      ...inputs,
                      inspection: { ...inputs.inspection, trackGaugeMm: v },
                      drivetrain: { ...inputs.drivetrain, trackGaugeMm: v },
                    });
                  }}
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="comp-coupler" className="block text-xs font-medium text-slate-700 mb-1">
                  Altura do Engate (mm)
                </label>
                <input
                  id="comp-coupler"
                  type="number"
                  value={inputs.inspection.couplerHeightMm}
                  onChange={(e) =>
                    onChangeInputs({
                      ...inputs,
                      inspection: { ...inputs.inspection, couplerHeightMm: Number(e.target.value) || 108 },
                    })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label htmlFor="comp-opp-mass" className="block text-xs font-medium text-slate-700 mb-1">
                Massa Adversária no Cabo de Guerra (kg)
              </label>
              <input
                id="comp-opp-mass"
                type="number"
                min={2}
                max={8}
                step={0.5}
                value={inputs.opponentMassKg}
                onChange={(e) =>
                  onChangeInputs({
                    ...inputs,
                    opponentMassKg: Number(e.target.value) || 5.5,
                  })
                }
                className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-md">
              <div>
                <span className="text-slate-500 block">Força Motor no Trilho</span>
                <span className="font-mono font-bold text-slate-900">{summary.motorMaxForceN} N</span>
              </div>
              <div>
                <span className="text-slate-500 block">Limite de Aderência (μ·m·g)</span>
                <span className="font-mono font-bold text-blue-700">{summary.adhesionMaxN} N</span>
              </div>
            </div>
          </div>
        </section>

        {/* Checklist Oficial de Inspeção (Seção 3 do Regulamento) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Conformidade na Inspeção Técnica (Item 3 do Regulamento)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Validação automática antes da autorização para os trilhos oficiais da competição.
              </p>
            </div>
            <span
              className={`text-xs font-bold font-mono ${
                summary.inspection.passed ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {summary.inspection.passed ? '● APROVADO' : '✖ REPROVADO'}
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Requisito Oficial</th>
                  <th className="py-2.5 px-3 font-semibold">Medido T-12</th>
                  <th className="py-2.5 px-3 font-semibold">Regulamento</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summary.inspection.checks.map((chk) => (
                  <tr key={chk.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-medium text-slate-900">{chk.label}</td>
                    <td className="py-2.5 px-3 font-mono tabular-nums font-semibold text-slate-900">
                      {chk.measured}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">{chk.limit}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          chk.passed ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {chk.passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {chk.passed ? 'OK' : chk.penaltyNote}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Tabelas Detalhadas das Provas 4.2 e 4.3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Prova 4.2 — Tração “Helpers” (Percurso 2,0 m · Engate Traseiro)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Vagão acoplado ao engate traseiro da locomotiva (altura 108 mm), tracionando de vazio até +20 kg.
            </p>
          </div>
          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3">Carga</th>
                  <th className="py-2 px-3">Força Req.</th>
                  <th className="py-2 px-3">Corrente</th>
                  <th className="py-2 px-3">Tempo 2 m</th>
                  <th className="py-2 px-3">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summary.helpers.stages.map((st, idx) => (
                  <tr
                    key={st.loadKg}
                    onClick={() => {
                      setActiveTrial('helpers');
                      setSelectedHelpersIdx(idx);
                    }}
                    className={`cursor-pointer transition-colors ${
                      selectedHelpersIdx === idx && activeTrial === 'helpers'
                        ? 'bg-blue-50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-3 font-mono font-semibold text-slate-900">
                      {st.loadKg === 0 ? 'Vagão vazio' : `+${st.loadKg} kg`}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                      {st.requiredForceN} N
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-700">{st.currentA} A</td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                      {st.passed ? `${st.estimatedTimeS.toFixed(2)} s` : '—'}
                    </td>
                    <td className="py-2 px-3 font-semibold">
                      <span className={st.passed ? 'text-emerald-700' : 'text-rose-700'}>
                        {st.passed ? '● Aprovado' : `✖ ${st.limitingFactor}`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Prova 4.3 — Rampa de Elevação (Subida 2,0 m)
          </h2>
          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3">Ângulo θ</th>
                  <th className="py-2 px-3">Força Rampa</th>
                  <th className="py-2 px-3">Corrente</th>
                  <th className="py-2 px-3">Tempo 2 m</th>
                  <th className="py-2 px-3">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {summary.elevation.stages.map((st, idx) => (
                  <tr
                    key={st.angleDeg}
                    onClick={() => {
                      setActiveTrial('elevation');
                      setSelectedElevIdx(idx);
                    }}
                    className={`cursor-pointer transition-colors ${
                      selectedElevIdx === idx && activeTrial === 'elevation'
                        ? 'bg-blue-50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-3 font-mono font-semibold text-slate-900">
                      {st.angleDeg}°
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                      {st.requiredForceN} N
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-700">{st.currentA} A</td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                      {st.passed ? `${st.estimatedTimeS.toFixed(2)} s` : '—'}
                    </td>
                    <td className="py-2 px-3 font-semibold">
                      <span className={st.passed ? 'text-emerald-700' : 'text-rose-700'}>
                        {st.passed ? '● Superado' : `✖ ${st.limitingFactor}`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
