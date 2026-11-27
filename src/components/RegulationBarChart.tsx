import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  CompetitionInputs,
  CompetitionSummary,
  RegulationComparisonDatum,
  buildRegulationBarComparison,
} from '../utils/competitionSim';

interface RegulationBarChartProps {
  summary: CompetitionSummary;
  inputs: CompetitionInputs;
}

type ChartMetricMode = 'minimum-ratio' | 'points';

interface TooltipPayloadEntry {
  payload?: RegulationComparisonDatum;
}

function CustomChartTooltip({
  active,
  payload,
  mode,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  mode: ChartMetricMode;
}) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }
  const d = payload[0].payload;

  return (
    <div className="bg-slate-950 text-white border border-slate-700 rounded-md p-3 shadow-lg text-xs space-y-1.5 max-w-xs">
      <p className="font-bold text-slate-100 border-b border-slate-800 pb-1">{d.trial}</p>
      {mode === 'minimum-ratio' ? (
        <>
          <div className="flex justify-between gap-4 font-mono">
            <span className="text-blue-300">Locomotiva T-12:</span>
            <span className="font-bold text-white">{d.locoDisplay} ({d.locoPct}%)</span>
          </div>
          <div className="flex justify-between gap-4 font-mono">
            <span className="text-slate-400">Mínimo Regulamento:</span>
            <span className="text-amber-300">{d.minDisplay} (100%)</span>
          </div>
        </>
      ) : (
        <>
          <div className="flex justify-between gap-4 font-mono">
            <span className="text-blue-300">Pontuação T-12:</span>
            <span className="font-bold text-white">{d.scorePts.toFixed(1)} pts</span>
          </div>
          <div className="flex justify-between gap-4 font-mono">
            <span className="text-slate-400">Meta Mínima Pódio:</span>
            <span className="text-amber-300">{d.minScorePts.toFixed(1)} pts</span>
          </div>
        </>
      )}
      <p className={`text-[11px] font-mono pt-1 ${d.passedMinimum ? 'text-emerald-400' : 'text-rose-400'}`}>
        {d.passedMinimum ? '● Supera o mínimo exigido' : '▲ Abaixo do mínimo exigido'}
      </p>
    </div>
  );
}

export function RegulationBarChart({ summary, inputs }: RegulationBarChartProps) {
  const [mode, setMode] = useState<ChartMetricMode>('minimum-ratio');
  const data = buildRegulationBarComparison(summary, inputs);
  const scoreData = data.slice(0, 5); // 5 provas oficiais pontuadas (4.1 a 4.5)
  const passedAllCount = data.filter((d) => d.passedMinimum).length;

  return (
    <section
      data-testid="regulation-recharts-chart"
      className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-blue-700">
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
            <span>Gráfico Comparativo Recharts · Desempenho vs. Limite Mínimo 2026</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Desempenho Simulado da T-12 Frente aos Limites Mínimos do Regulamento
          </h2>
          <p className="text-xs text-slate-600 max-w-3xl">
            Barras azuis mostram o desempenho atual da T-12 frente à linha de corte mínima (100% = limite obrigatório da 1ª etapa do regulamento). Ajuste massa ou atrito nos controles para ver as barras responderem ao vivo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold px-2.5 py-1 rounded-sm border ${
              passedAllCount === data.length
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {passedAllCount === data.length ? (
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {passedAllCount}/{data.length} acima do mínimo
            </span>
          </span>

          <div
            role="group"
            aria-label="Escala do gráfico comparativo"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setMode('minimum-ratio')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'minimum-ratio'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Índice vs. Mínimo (%)
            </button>
            <button
              type="button"
              onClick={() => setMode('points')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'points'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pontos por Prova (0–10)
            </button>
          </div>
        </div>
      </div>

      {/* Área do Gráfico Recharts */}
      <div className="w-full h-80 bg-slate-50 border border-slate-200 rounded-md p-3 sm:p-4">
        <ResponsiveContainer width="100%" height="100%">
          {mode === 'minimum-ratio' ? (
            <BarChart
              data={data}
              margin={{ top: 18, right: 20, left: 4, bottom: 8 }}
              barGap={6}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="trial"
                tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                unit="%"
                domain={[0, (dataMax: number) => Math.max(150, Math.ceil(dataMax / 50) * 50)]}
                tick={{ fill: '#475569', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomChartTooltip mode="minimum-ratio" />} cursor={{ fill: '#e2e8f0', opacity: 0.4 }} />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <ReferenceLine
                y={100}
                stroke="#d97706"
                strokeWidth={2}
                strokeDasharray="5 4"
              />
              <Bar
                dataKey="minPct"
                name="Limite Mínimo Exigido (100%)"
                fill="#94a3b8"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
              <Bar
                dataKey="locoPct"
                name="Desempenho Locomotiva T-12 (%)"
                fill="#1d4ed8"
                radius={[4, 4, 0, 0]}
                maxBarSize={42}
              >
                {data.map((entry) => (
                  <Cell
                    key={entry.trial}
                    fill={entry.passedMinimum ? '#1d4ed8' : '#dc2626'}
                  />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <BarChart
              data={scoreData}
              margin={{ top: 18, right: 20, left: 4, bottom: 8 }}
              barGap={6}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="trial"
                tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 5, 6, 8, 10]}
                tick={{ fill: '#475569', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomChartTooltip mode="points" />} cursor={{ fill: '#e2e8f0', opacity: 0.4 }} />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <ReferenceLine
                y={5}
                stroke="#d97706"
                strokeWidth={2}
                strokeDasharray="5 4"
              />
              <Bar
                dataKey="minScorePts"
                name="Meta Mínima (5,0 pts)"
                fill="#94a3b8"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
              <Bar
                dataKey="scorePts"
                name="Pontuação Simulada T-12 (pts)"
                fill="#1d4ed8"
                radius={[4, 4, 0, 0]}
                maxBarSize={42}
              >
                {scoreData.map((entry) => (
                  <Cell
                    key={entry.trial}
                    fill={entry.scorePts >= entry.minScorePts ? '#1d4ed8' : '#dc2626'}
                  />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 px-1">
        <span className="inline-flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-amber-600 inline-block" aria-hidden="true" />
          <span className="text-amber-800 font-semibold">
            {mode === 'minimum-ratio'
              ? 'Linha tracejada laranja: Mínimo Oficial do Regulamento (100%)'
              : 'Linha tracejada laranja: Meta Mínima Competitiva (5,0 pts por prova)'}
          </span>
        </span>
        <span>Passe o cursor sobre as barras para ver os valores físicos reais</span>
      </div>

      {/* Resumo Numérico Real sob as Barras */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {data.map((d) => (
          <div
            key={d.trial}
            className="bg-slate-50 border border-slate-200 rounded-md p-2.5 text-xs space-y-1"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-semibold text-slate-900 truncate">{d.trial}</span>
              <span
                className={`font-mono font-bold text-[11px] ${
                  d.passedMinimum ? 'text-blue-700' : 'text-rose-700'
                }`}
              >
                {d.locoPct}%
              </span>
            </div>
            <p className="font-mono tabular-nums font-bold text-slate-900 text-[11px] truncate">
              {d.locoDisplay}
            </p>
            <p className="text-[10.5px] text-slate-500 truncate">
              Mín: {d.minDisplay}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
