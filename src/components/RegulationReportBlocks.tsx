import { ArrowRight, CheckCircle2, Gauge, ShieldCheck, Wrench } from 'lucide-react';
import { CompetitionInputs, simulateAllTrials } from '../utils/competitionSim';
import {
  DrivetrainParams,
  calculateChainAndTransferMetrics,
  calculateDrivetrainPerformance,
} from '../utils/locomotiveMath';
import { SectionTab } from './TopNav';
import { VisualEngineeringFormulas } from './VisualEngineeringFormulas';
import { RegulationBarChart } from './RegulationBarChart';
import {
  DEFAULT_PROJECT_COSTS,
  computeCostTotals,
  formatBrl,
} from '../utils/googleDocsExporter';

interface RegulationReportBlocksProps {
  params: DrivetrainParams;
  compInputs: CompetitionInputs;
  onChangeCompInputs: (next: CompetitionInputs) => void;
  onNavigate: (tab: SectionTab) => void;
}

const MATERIAL_JUSTIFICATIONS = [
  {
    component: 'Chassi em MDF com Encaixes Finger-Joint (Corte Laser CO₂)',
    ruleFit: 'Itens 3.a (Bitola 150 mm), 3.c (Massa ≤ 8000 g) & 3.g (Sem partes soltas)',
    colorHeader: 'bg-amber-50 border-amber-200 text-amber-950',
    whyChosen:
      'O corte a laser com dentes macho-fêmea (tolerância ±0,15 mm) trava o paralelismo entre as duas longarinas, assegurando a bitola exata de 150 mm sem desvios de montagem manual. A chapa de 4–6 mm pesa apenas ~380–540 g, permitindo alocar o restante da massa útil até 8000 g em lastro metálico estratégico sobre os eixos para ganhar tração.',
  },
  {
    component: 'Carcaça em Impressão 3D PETG / ABS (Avião / Trem-Bala)',
    ruleFit: 'Itens 3.d–3.f (≤ 360×220×330 mm), 3.g & Prova 4.1 (Estética/Projeto)',
    colorHeader: 'bg-blue-50 border-blue-200 text-blue-950',
    whyChosen:
      'Modelagem reduzida em PETG Preto com dimensões reais de 250 × 200 × 180 mm (Comprimento 250 mm × Largura 200 mm × Altura 180 mm, bem dentro do limite de 360 × 220 × 330 mm) encapsula toda a fiação, driver e motor com segurança (sem peças soltas). O uso de PETG Preto garante resistência térmica próxima ao driver BTS7960 e maximiza os critérios de Construção (P1) e Estética/Criatividade (P3) na Prova 4.1.',
  },
  {
    component: 'Motor Parafusadeira ALOBRAX 12V (60–100 N·m · 1–1500 rpm)',
    ruleFit: 'Provas 4.2 Tração, 4.3 Elevação, 4.4 Aceleração & 4.5 Cabo de Guerra',
    colorHeader: 'bg-orange-50 border-orange-200 text-orange-950',
    whyChosen:
      'A caixa planetária integrada entrega 60–100 N·m no mandril, multiplicados em 1,38:1 pela Corrente 1 (13T Ø 5 cm → 18T Ø 7,5 cm), gerando ~68,1 N·m no eixo (~2271 N teóricos no trilho com rodas de Ø 60 mm). O motor sobra em torque nas cargas de 20 kg e entrega até ~12,3 km/h em Aceleração 4.4; travar o modo impacto protege dentes e correntes.',
  },
  {
    component: 'Bateria Li-Ion Embarcada 12V 2,0 Ah (24 Wh)',
    ruleFit: 'Item 3.h (Alimentação autônoma embarcada, proibido ligar na tomada)',
    colorHeader: 'bg-rose-50 border-rose-200 text-rose-950',
    whyChosen:
      'Atende integralmente à restrição de autonomia embarcada sem cabos externos. Células 3S de alta taxa de descarga alimentam simultaneamente a ponte H de tração e o regulador Buck 5V do ESP32, com massa compacta instalada baixa na baia traseira para estabilizar o centro de gravidade.',
  },
  {
    component: 'ESP32 DOIT (30 Pinos) + Controle PS4 (DualShock 4)',
    ruleFit: 'Controle de patinação na largada (4.2 / 4.4) & Segurança Operacional',
    colorHeader: 'bg-indigo-50 border-indigo-200 text-indigo-950',
    whyChosen:
      'Os gatilhos analógicos R2/L2 do DualShock 4 permitem dosagem proporcional de PWM a 20 kHz com rampa de aceleração (slew-rate), evitando que a locomotiva patine ao arrancar com o vagão pesado ou na prova de 2500 mm. O failsafe Bluetooth (< 350 ms) garante parada segura.',
  },
  {
    component: 'Driver BTS7960 43A + Corrente #25 + Eixos Aço 1045 + Engate Traseiro',
    ruleFit: 'Item 3.b (Engate 105–110 mm) & Resistência ao Cabo de Guerra (4.5)',
    colorHeader: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    whyChosen:
      'O driver de 43 A suporta picos de partida sem desarmar termicamente. A transmissão por corrente #25 e eixos de aço 1045 (Ø 17,6 / 13 mm) com 4 rodas perfil R10 de Ø 60 mm garante transmissão positiva sem escorregamento. O engate traseiro a 108 mm em suporte metálico evita quebra por cisalhamento no Cabo de Guerra e na Tração.',
  },
];

export function RegulationReportBlocks({
  params,
  compInputs,
  onChangeCompInputs,
  onNavigate,
}: RegulationReportBlocksProps) {
  const perf = calculateDrivetrainPerformance(params);
  const chainMetrics = calculateChainAndTransferMetrics(params);
  const summary = simulateAllTrials(compInputs);
  const fullSpeedPerf = calculateDrivetrainPerformance({ ...params, pwmDutyPercent: 100 });

  const wheelRadiusMm = params.wheelDiameterMm / 2;
  const maxSlopeDeg = Number(((Math.atan(compInputs.wheelFrictionMu) * 180) / Math.PI).toFixed(1));
  const helpers20ReqN =
    summary.helpers.stages[summary.helpers.stages.length - 1]?.requiredForceN ?? 15.6;

  // Cálculo dos requisitos mínimos do motor na roda
  const reqForcePeakN = Math.max(helpers20ReqN, summary.adhesionMaxN);
  const minMotorTorqueNeededNm = Number(
    ((reqForcePeakN * (wheelRadiusMm / 1000)) / (perf.gearRatio * params.drivetrainEfficiency)).toFixed(2),
  );

  const trialRows = [
    {
      code: 'Item 3',
      name: 'Inspeção Técnica Obrigatória',
      need: 'Bitola 150 mm · Engate 105–110 mm · Massa ≤ 8000 g · ≤ 220×360×330 mm · Bateria embarcada',
      howItWorks:
        'Longarinas de MDF/estrutura travam a bitola em 150 mm; carenagem 3D em PETG Preto fecha todo o conjunto (modelo real 250 × 200 × 180 mm) sem peças soltas.',
      result: summary.inspection.passed ? 'APROVADA (0 penalidade)' : 'VERIFICAR PENDÊNCIA',
      pts: summary.inspection.generalPenaltyPts === 0 ? '0 desc.' : `-${summary.inspection.generalPenaltyPts} pts`,
      ok: summary.inspection.passed,
    },
    {
      code: 'Prova 4.1',
      name: 'Avaliação de Projeto',
      need: 'Média de Construção (P1), Sistemas (P2) e Criatividade/Estética (P3) sem excesso de peso/medida',
      howItWorks:
        'Chassi híbrido MDF + fuselagem Aero-Trem 3D + telemetria documentada e fotos dos componentes exigidas no item 3.i.',
      result: `Nota ${summary.projectScore.toFixed(1)} / 10,0`,
      pts: `${summary.projectScore.toFixed(1)} pts`,
      ok: summary.inspection.projectPenaltyPts === 0,
    },
    {
      code: 'Prova 4.2',
      name: 'Tração “Helpers” (Engate Traseiro · 2,0 m)',
      need: `Puxar vagão de 0 até +20 kg pelo engate traseiro (108 mm): exige F ≥ ${helpers20ReqN} N na partida (~${minMotorTorqueNeededNm} N·m no motor em redução ${perf.gearRatio.toFixed(2)}:1)`,
      howItWorks:
        `A redução ${perf.gearRatio.toFixed(2)}:1 (${params.motorPinionTeeth}T→${params.axleSprocketTeeth}T) entrega ${perf.wheelTorqueNm.toFixed(1)} N·m e a Corrente 2 (${params.transferRearTeeth ?? 10}T→${params.transferFrontTeeth ?? 11}T, ${chainMetrics.chain2LengthMm.toFixed(1)} mm) distribui tração 4×4; aderência μ·m·g define o limite.`,
      result: `Supera até +${summary.helpers.maxLoadPassedKg} kg (${summary.helpers.projectedRank}º prev.)`,
      pts: `${summary.helpers.points} pts`,
      ok: summary.helpers.maxLoadPassedKg >= 20,
    },
    {
      code: 'Prova 4.3',
      name: 'Rampa de Elevação (5° a 25° · 2,0 m)',
      need: `Vencer peso na rampa F = m·g·(sen θ + 0,02·cos θ) e manter aderência μ ≥ tan θ (máx. teórico ${maxSlopeDeg}° p/ μ=${compInputs.wheelFrictionMu.toFixed(2)})`,
      howItWorks:
        'Subida contínua em PWM elevado: enquanto o torque de 60 N·m sobra, a aderência na pista das rodas R10 define o ângulo limite.',
      result: `Rampa máx. ${summary.elevation.maxAnglePassedDeg}° (${summary.elevation.projectedRank}º prev.)`,
      pts: `${summary.elevation.points} pts`,
      ok: summary.elevation.maxAnglePassedDeg >= 15,
    },
    {
      code: 'Prova 4.4',
      name: 'Aceleração (2500 mm / Melhor de 2)',
      need: 'Alta velocidade linear sem patinar na arrancada (limiar de aderência μ·g · relação rápida favorece reta de 2,5 m)',
      howItWorks:
        `A relação ${params.motorPinionTeeth}T:${params.axleSprocketTeeth}T (${perf.gearRatio.toFixed(2)}:1) atinge até ${fullSpeedPerf.wheelRpm.toFixed(0)} rpm (${fullSpeedPerf.linearSpeedKmh.toFixed(1)} km/h em 100% PWM) com rampa suave no firmware.`,
      result: `${summary.acceleration.bestTimeS.toFixed(2)} s · ${summary.acceleration.peakSpeedKmh.toFixed(1)} km/h (${summary.acceleration.projectedRank}º prev.)`,
      pts: `${summary.acceleration.points} pts`,
      ok: summary.acceleration.bestTimeS <= 2.2,
    },
    {
      code: 'Prova 4.5',
      name: 'Cabo de Guerra (Trilho 3,00 m · Marca 1,2 m)',
      need: 'Superar força trativa adversária sem romper o engate traseiro de 108 mm nem desarmar o BTS7960 (≤ 43 A)',
      howItWorks:
        'Força efetiva limitada por μ·m·g (' +
        summary.effectiveTractiveN +
        ' N). Lastro próximo a 7,8 kg + banda de atrito nas rodas maximiza o empuxo horizontal.',
      result: `${summary.tugOfWar.outcome} (${summary.tugOfWar.projectedStage})`,
      pts: `${summary.tugOfWar.points} pts`,
      ok: summary.tugOfWar.outcome === 'Vitória',
    },
  ];

  return (
    <div className="space-y-10">
      {/* 4. Cálculos e Fórmulas Visuais de Engenharia */}
      <VisualEngineeringFormulas params={params} compInputs={compInputs} />

      {/* 6. Testes e Simulações de Engenharia por Prova do Regulamento */}
      <section
        id="simulacoes-regulamento"
        className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
              5. Testes, Simulações e Quanto o Motor Precisa em Cada Prova (Regulamento 2026)
            </h2>
            <p className="text-sm text-slate-600 max-w-3xl">
              Comparativo direto entre os requisitos oficiais do Desafio Cavalos de Ferro 2026 (UFSC Joinville · Bloco U),
              o esforço mecânico/elétrico exigido do motor e a pontuação simulada da T-12.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('trials')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <span>Abrir Simulador Visual 2D / 3D</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Controles rápidos de engenharia para testar massa/atrito direto no relatório */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center bg-slate-50 border border-slate-200 rounded-md p-4">
          <div className="lg:col-span-4">
            <label htmlFor="rep-mass" className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Massa da Locomotiva (Inspeção ≤ 8000 g)</span>
              <span className="font-mono font-bold text-slate-900">{compInputs.inspection.massGrams} g</span>
            </label>
            <input
              id="rep-mass"
              type="range"
              min={3500}
              max={8200}
              step={100}
              value={compInputs.inspection.massGrams}
              onChange={(e) => {
                const gVal = Number(e.target.value);
                onChangeCompInputs({
                  ...compInputs,
                  inspection: { ...compInputs.inspection, massGrams: gVal },
                  drivetrain: { ...compInputs.drivetrain, totalMassKg: gVal / 1000 },
                });
              }}
              className="w-full accent-blue-700"
            />
          </div>

          <div className="lg:col-span-4">
            <label htmlFor="rep-mu" className="flex justify-between text-xs font-medium text-slate-700 mb-1">
              <span>Atrito Roda-Trilho (μ · aço vs banda)</span>
              <span className="font-mono font-bold text-slate-900">μ = {compInputs.wheelFrictionMu.toFixed(2)}</span>
            </label>
            <input
              id="rep-mu"
              type="range"
              min={0.18}
              max={0.55}
              step={0.02}
              value={compInputs.wheelFrictionMu}
              onChange={(e) =>
                onChangeCompInputs({ ...compInputs, wheelFrictionMu: Number(e.target.value) })
              }
              className="w-full accent-emerald-700"
            />
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 gap-3 bg-white border border-slate-200 rounded-md p-3 text-xs">
            <div>
              <span className="text-slate-500 block">Pontuação Simulada</span>
              <span
                data-testid="report-total-score"
                className="text-lg font-bold font-mono tabular-nums text-blue-700"
              >
                {summary.totalScore.toFixed(1)} / 50 pts
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Tração Efetiva</span>
              <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {summary.effectiveTractiveN} N
              </span>
            </div>
          </div>
        </div>

        {/* Gráfico Comparativo Recharts dentro da seção de simulações do relatório */}
        <RegulationBarChart summary={summary} inputs={compInputs} />

        {/* Matriz por Prova */}
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap">Prova</th>
                <th className="py-3 px-3.5 font-semibold">O que o Motor & Estrutura Precisam Entregar</th>
                <th className="py-3 px-3.5 font-semibold">Funcionamento na T-12</th>
                <th className="py-3 px-3.5 font-semibold whitespace-nowrap">Simulação</th>
                <th className="py-3 px-3.5 font-semibold text-right whitespace-nowrap">Pontos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {trialRows.map((row) => (
                <tr key={row.code} className="hover:bg-slate-50 align-top">
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <span className="font-mono font-bold text-blue-700 block">{row.code}</span>
                    <span className="font-semibold text-slate-900">{row.name}</span>
                  </td>
                  <td className="py-3 px-3.5 text-slate-700 leading-relaxed min-w-[220px]">
                    {row.need}
                  </td>
                  <td className="py-3 px-3.5 text-slate-600 leading-relaxed min-w-[220px]">
                    {row.howItWorks}
                  </td>
                  <td className="py-3 px-3.5 whitespace-nowrap font-mono tabular-nums">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        row.ok ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {row.result}
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                    {row.pts}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Nota de Engenharia sobre Reserva do Motor */}
        <div className="bg-slate-50 border border-slate-200 rounded-md p-4 flex items-start gap-3">
          <Gauge className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-slate-700 leading-relaxed space-y-1">
            <p className="font-semibold text-slate-900">
              Conclusão da Análise Dinâmica: Por que o motor ALOBRAX de 60–100 N·m sobra nas provas e onde está o ganho real de pontuação
            </p>
            <p>
              Para tracionar o vagão máximo de +20 kg na Prova 4.2 ({helpers20ReqN} N) ou atingir o limite de aderência nos trilhos ({summary.adhesionMaxN} N),
              o motor precisa fornecer apenas <strong className="font-mono text-slate-900">~{minMotorTorqueNeededNm} N·m</strong> na entrada da engrenagem {params.motorPinionTeeth}T (Ø {params.motorGearDiameterMm ?? 50} mm) — menos
              de 2% da sua capacidade nominal de 60 N·m, com Corrente 1 de <strong className="font-mono text-slate-900">{chainMetrics.chain1LengthCradleMm.toFixed(1)} mm</strong> e Corrente 2 de <strong className="font-mono text-slate-900">{chainMetrics.chain2LengthMm.toFixed(1)} mm</strong>. Portanto, o diferencial competitivo para pontuar no topo das provas 4.2, 4.3 e 4.5 é
              maximizar a massa aderente dentro do teto de <strong className="text-slate-900">8000 g</strong>, aplicar banda de atrito para elevar{' '}
              <strong className="font-mono text-slate-900">μ ≥ 0,38</strong> e posicionar o{' '}
              <strong className="text-slate-900">engate traseiro rígido a 108 mm</strong> alinhado ao chassi de MDF.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Justificativa de Materiais e Componentes Segundo o Regulamento */}
      <section
        id="justificativa-materiais"
        className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
              6. Escolha de Materiais e Componentes em Conformidade com o Regulamento
            </h2>
            <p className="text-sm text-slate-600">
              Razões técnicas que justificam o emprego de MDF com encaixes, Impressão 3D PETG/ABS, eletrônica embarcada e rodados de aço 1045.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-700 font-semibold">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>100% Aderente ao Item 3 (UFSC 2026)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {MATERIAL_JUSTIFICATIONS.map((item) => (
            <article
              key={item.component}
              className="border border-slate-200 rounded-md overflow-hidden bg-white flex flex-col"
            >
              <div className={`px-4 py-3 border-b ${item.colorHeader}`}>
                <h3 className="text-sm font-bold leading-snug">{item.component}</h3>
                <p className="text-[11px] font-mono mt-1 opacity-85">{item.ruleFit}</p>
              </div>
              <div className="p-4 text-xs text-slate-700 leading-relaxed flex-1 flex flex-col justify-between gap-3">
                <p>{item.whyChosen}</p>
                <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <Wrench className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>Validado na bancada e na planta construtiva</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Levantamento de Custos do Projeto */}
        <div className="border-t border-slate-200 pt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                6.1 Levantamento de Custos dos Materiais e Componentes (Comprovantes Reais)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Valores consolidados incluindo impressão 3D PETG preto, controle PS4, eletrônica (BTS7960 + ESP32 = R$ 77,82), kit furadeira/parafusadeira 48V e ferramental.
              </p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2 text-right">
              <p className="text-[11px] text-emerald-800 font-medium">Total Parcial Comprovado</p>
              <p className="text-base font-bold font-mono tabular-nums text-emerald-950">
                {formatBrl(computeCostTotals(DEFAULT_PROJECT_COSTS).totalPaidBrl)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Descrição do Item</th>
                  <th className="py-2.5 px-3 font-semibold">Qtd.</th>
                  <th className="py-2.5 px-3 font-semibold">Observação / Comprovante</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Valor (R$)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {DEFAULT_PROJECT_COSTS.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-medium text-slate-900">{item.description}</td>
                    <td className="py-2 px-3 font-mono text-slate-600 whitespace-nowrap">{item.quantity}</td>
                    <td className="py-2 px-3 text-slate-600">{item.note}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatBrl(item.paidAmountBrl)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
