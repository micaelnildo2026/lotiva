import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  calculateChainAndTransferMetrics,
  calculateDrivetrainPerformance,
} from './locomotiveMath';
import {
  CompetitionSummary,
  buildRegulationBarComparison,
  simulateAllTrials,
} from './competitionSim';
import { CompletePdfExportInput } from './pdfExportManifest';
import { PINOUT_CONNECTIONS } from '../data/locomotiveData';
import {
  PngVisualAsset,
  loadImagePngAsset,
  renderColoredCalculationsPngs,
  renderTrialAnimationSequencesPngs,
} from './reportVisualSnapshots';

export interface StudentMember {
  matricula: string;
  turma: string;
  nome: string;
}

export interface ProjectCostItem {
  id: string;
  description: string;
  category: string;
  quantity: string;
  note: string;
  paidAmountBrl: number | null;
}

export interface GoogleDocsReportMetadata {
  institutionLine1: string;
  institutionLine2: string;
  institutionLine3: string;
  courseOrEventLine: string;
  groupName: string;
  reportTitle: string;
  members: StudentMember[];
  costItems: ProjectCostItem[];
}

export const DEFAULT_PROJECT_COSTS: ProjectCostItem[] = [
  {
    id: 'cost-petg',
    description: 'Impressão 3D da carcaça em PETG preto',
    category: 'Estrutura / Carenagem',
    quantity: '1 un.',
    note: 'Modelo reduzido por custo ("Expresso do Sono")',
    paidAmountBrl: 77.6,
  },
  {
    id: 'cost-ps4',
    description: 'Controle para PS4 (DualShock 4 Bluetooth)',
    category: 'Controle Remoto',
    quantity: '1 un.',
    note: 'Pareamento sem fio ao ESP32',
    paidAmountBrl: 59.5,
  },
  {
    id: 'cost-bts7960',
    description: 'Módulo Driver Ponte H - 43A - BTS7960 Motor',
    category: 'Eletrônica de Potência',
    quantity: '1 un.',
    note: 'Pedido conjunto c/ frete grátis (subtotal R$ 77,82)',
    paidAmountBrl: 41.98,
  },
  {
    id: 'cost-esp32',
    description: 'ESP32 30 Pinos DOIT DevKit com ESP32-WROOM-32',
    category: 'Microcontrolador',
    quantity: '1 un.',
    note: 'Pedido conjunto c/ frete grátis (subtotal R$ 77,82)',
    paidAmountBrl: 35.84,
  },
  {
    id: 'cost-drill',
    description:
      'Furadeira e Parafusadeira Sem Fio 48V Kit Completo com Carregador Bivolt, Baterias Recarregáveis, Maleta, Brocas, Bits, Soquetes e Eixo Flexível',
    category: 'Unidade Motriz / Bateria',
    quantity: '1 kit',
    note: 'Subtotal R$ 69,50 · Envio R$ 12,69 · Cupons -R$ 52,69',
    paidAmountBrl: 29.5,
  },
  {
    id: 'cost-solder',
    description: 'Ferro de Solda 30W 220V Western',
    category: 'Ferramental de Bancada',
    quantity: '1 un.',
    note: 'Soldagem de cabos e terminais',
    paidAmountBrl: 25.9,
  },
  {
    id: 'cost-epoxy',
    description: 'Adesivo Epóxi Cinza Polyepox 50g Pulvitec',
    category: 'Fixação / Adesivo',
    quantity: '1 un.',
    note: 'Fixação estrutural e travamentos',
    paidAmountBrl: 5.99,
  },
  {
    id: 'cost-wheels',
    description: '4 Rodas Ferroviárias (Ø 60 mm, perfil R10, bitola 150 mm)',
    category: 'Rodados',
    quantity: '4 un.',
    note: 'A definir (usinagem / oficina UFSC)',
    paidAmountBrl: null,
  },
  {
    id: 'cost-drivetrain',
    description: 'Porcas, Engrenagens (13T/18T/10T/11T), Eixo e Corrente (#25)',
    category: 'Transmissão Mecânica',
    quantity: '1 conj.',
    note: 'A definir (aquisição / oficina)',
    paidAmountBrl: null,
  },
];

export const DEFAULT_GOOGLE_DOCS_META: GoogleDocsReportMetadata = {
  institutionLine1: 'UFSC – Universidade Federal de Santa Catarina',
  institutionLine2: 'Campus de Joinville',
  institutionLine3: 'Centro Tecnológico de Joinville',
  courseOrEventLine: 'Desafio Cavalos de Ferro 2026 – Locomotiva Elétrica T-12',
  groupName: 'Grupo T-12',
  reportTitle: 'RELATÓRIO TÉCNICO – LOCOMOTIVA T-12 (DESAFIO CAVALOS DE FERRO 2026)',
  members: [
    { matricula: '20260001', turma: 'A', nome: 'Ana Clara Silva (editar)' },
    { matricula: '20260002', turma: 'A', nome: 'Bruno Henrique Souza (editar)' },
    { matricula: '20260003', turma: 'A', nome: 'Carlos Eduardo Oliveira (editar)' },
  ],
  costItems: DEFAULT_PROJECT_COSTS,
};

export function formatBrl(value: number | null): string {
  if (value === null || Number.isNaN(value)) return 'A definir';
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

export function computeCostTotals(items: ProjectCostItem[]): {
  totalPaidBrl: number;
  pricedCount: number;
  pendingCount: number;
} {
  let totalPaidBrl = 0;
  let pricedCount = 0;
  let pendingCount = 0;
  for (const item of items) {
    if (typeof item.paidAmountBrl === 'number' && !Number.isNaN(item.paidAmountBrl)) {
      totalPaidBrl += item.paidAmountBrl;
      pricedCount += 1;
    } else {
      pendingCount += 1;
    }
  }
  return {
    totalPaidBrl: Number(totalPaidBrl.toFixed(2)),
    pricedCount,
    pendingCount,
  };
}

export interface ReportFigureMeta {
  id: string;
  number: number;
  caption: string;
  source: string;
  imageKeys: string[];
}

export interface UfscReportStructure {
  meta: GoogleDocsReportMetadata;
  sortedMembers: StudentMember[];
  keywords: Array<{ term: string; definition: string }>;
  introParagraphs: string[];
  materialsParagraphs: string[];
  materialsBullets: string[];
  resultsDiscussionParagraphs: string[];
  inspectionTableRows: string[][];
  specsTableRows: string[][];
  trialsTableRows: string[][];
  costsTableRows: string[][];
  costTotals: { totalPaidBrl: number; pricedCount: number; pendingCount: number };
  materialsRationaleQuadroRows: string[][];
  pinoutQuadroRows: string[][];
  figures: ReportFigureMeta[];
  conclusionParagraphs: string[];
  references: string[];
  appendixTitle: string;
  appendixItems: string[];
  summary: CompetitionSummary;
}

export interface DocxResolvedImages {
  ufscLogo?: PngVisualAsset | null;
  carenagemInicialCad?: PngVisualAsset | null;
  shellSlicerPetg?: PngVisualAsset | null;
  shellPrintedPetg?: PngVisualAsset | null;
  cadIso?: PngVisualAsset | null;
  cadChain?: PngVisualAsset | null;
  cadBottom?: PngVisualAsset | null;
  cadShellTop?: PngVisualAsset | null;
  motorLabel?: PngVisualAsset | null;
  motorKit?: PngVisualAsset | null;
  prototypeReal?: PngVisualAsset | null;
  mechCutaway?: PngVisualAsset | null;
  mechCloseup?: PngVisualAsset | null;
  calcBoard1?: PngVisualAsset | null;
  calcBoard2?: PngVisualAsset | null;
  calcBoard3?: PngVisualAsset | null;
  animHelpers?: PngVisualAsset | null;
  animElevation?: PngVisualAsset | null;
  animAcceleration?: PngVisualAsset | null;
  animTugOfWar?: PngVisualAsset | null;
}

export function sortMembersAlphabetically(members: StudentMember[]): StudentMember[] {
  return [...members].sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }),
  );
}

export function buildUfscReportContent(
  input: CompletePdfExportInput,
  meta: GoogleDocsReportMetadata = DEFAULT_GOOGLE_DOCS_META,
): UfscReportStructure {
  const perf = calculateDrivetrainPerformance(input.drivetrainParams);
  const chain = calculateChainAndTransferMetrics(input.drivetrainParams);
  const summary = simulateAllTrials(input.compInputs);
  const barComp = buildRegulationBarComparison(summary, input.compInputs);
  const sortedMembers = sortMembersAlphabetically(meta.members);

  const d1 = input.drivetrainParams.motorGearDiameterMm ?? 50;
  const d2 = input.drivetrainParams.axleGearDiameterMm ?? 75;
  const ztRear = input.drivetrainParams.transferRearTeeth ?? 10;
  const d3 = input.drivetrainParams.transferRearDiameterMm ?? 40;
  const ztFront = input.drivetrainParams.transferFrontTeeth ?? 11;
  const d4 = input.drivetrainParams.transferFrontDiameterMm ?? 40;
  const massKg = summary.locomotiveMassKg;
  const g = 9.81;

  const keywords = [
    {
      term: 'Bitola Ferroviária',
      definition: `Distância normalizada entre centros das duas rodas de um mesmo eixo (${input.drivetrainParams.trackGaugeMm.toFixed(1)} mm), assegurando guiagem contínua pelos frisos sem descarrilamento nos trilhos.`,
    },
    {
      term: 'Transmissão por Corrente de Rolos',
      definition: `Sistema mecânico positivo passo #25 (6,35 mm) em dois estágios (${input.drivetrainParams.motorPinionTeeth}T Ø${d1} mm → ${input.drivetrainParams.axleSprocketTeeth}T Ø${d2} mm pela Corrente 1 de ${chain.chain1LengthCradleMm.toFixed(1)} mm e ${ztRear}T→${ztFront}T Ø${d3} mm pela Corrente 2 de ${chain.chain2LengthMm.toFixed(1)} mm), eliminando escorregamento sob alto torque.`,
    },
    {
      term: 'Modulação por Largura de Pulso (PWM)',
      definition: `Controle proporcional de tensão média aplicada ao motor ALOBRAX 12 V na frequência de ${(input.firmwareConfig.pwmFrequencyHz / 1000).toFixed(0)} kHz pelo microcontrolador ESP32 sobre a ponte H BTS7960 (43 A).`,
    },
    {
      term: 'Atrito e Tração Aderente (μ · m · g)',
      definition: `Força tangencial máxima útil (${summary.adhesionMaxN.toFixed(1)} N) transmitida antes da patinação das rodas sobre os trilhos, determinando o desempenho nas provas de Tração, Rampa e Cabo de Guerra.`,
    },
  ];

  const introParagraphs = [
    `Este relatório técnico apresenta o projeto eletromecânico, a seleção de materiais, os cálculos de engenharia, os testes simulados e os resultados operacionais da Locomotiva Elétrica T-12, desenvolvida para o Desafio Cavalos de Ferro 2026 da Universidade Federal de Santa Catarina (UFSC), Campus de Joinville (Hall do Bloco U).`,
    `O protótipo foi dimensionado integralmente segundo as restrições do Regulamento Oficial 2026: bitola oficial de ${input.drivetrainParams.trackGaugeMm.toFixed(1)} mm entre centros das rodas, massa máxima abaixo de 8,000 kg (estimada em ${massKg.toFixed(3)} kg), dimensões externas reais medidas de ${input.compInputs.inspection.lengthMm.toFixed(0)} × ${input.compInputs.inspection.widthMm.toFixed(0)} × ${input.compInputs.inspection.heightMm.toFixed(0)} mm (Comprimento ${input.compInputs.inspection.lengthMm.toFixed(0)} mm × Largura ${input.compInputs.inspection.widthMm.toFixed(0)} mm × Altura ${input.compInputs.inspection.heightMm.toFixed(0)} mm, bem abaixo do limite máximo de 360 × 220 × 330 mm), alimentação exclusiva por bateria embarcada (Li-Ion 12 V; 2,0 Ah) e altura do engate traseiro posicionada a ${input.compInputs.inspection.couplerHeightMm} mm do nível inferior das rodas (faixa regulamentar de 105 mm a 110 mm).`,
  ];

  const materialsParagraphs = [
    'Para a fabricação física e instrumentação da Locomotiva T-12 foram empregados exclusivamente os materiais, subsistemas eletromecânicos e ferramentas de bancada listados a seguir:',
  ];

  const materialsBullets = [
    'Carcaça inicial em CAD 3D (modelo maior original): fuselagem monobloco aerodinâmica estilo trem-bala/avião projetada com cabine alongada, janelas laterais duplas, rasgo superior de ventilação e alojamento para mancais e transmissão interna.',
    'Carcaça reduzida em Impressão 3D PETG Preto (otimização de custo — modelo real 250 × 200 × 180 mm): por questão de custo de filamento e tempo de fabricação, o modelo 3D da carcaça foi geometricamente diminuído no fatiamento (com suportes em árvore) e impresso em PETG Preto na impressora Creality Hi (custo final de R$ 77,60, identificação lateral em relevo "EXPRESSO DO SONO"), resultando nas dimensões reais de 250 mm de comprimento × 200 mm de largura × 180 mm de altura e preservando a rigidez estrutural e o encapsulamento completo do conjunto sem peças soltas.',
    'Unidade motriz ALOBRAX 12 V (parafusadeira com redução planetária integrada, torque nominal de 60–100 N·m e rotação de 1–1500 rpm, travada em perfuração direta sem impacto) e bateria Li-Ion 12 V 2,0 Ah (24,0 Wh).',
    `Sistema de transmissão por correntes passo #25: Estágio 1 com engrenagem motora ${input.drivetrainParams.motorPinionTeeth} dentes (Ø ${d1} mm) e coroa receptora traseira ${input.drivetrainParams.axleSprocketTeeth} dentes (Ø ${d2} mm), interligadas pela Corrente 1 (${chain.chain1LengthFlatMm.toFixed(1)} mm em C₁=105 mm a ${chain.chain1LengthCradleMm.toFixed(1)} mm em C₁=${chain.chain1CenterMm} mm); Estágio 2 de transferência 4×4 com engrenagem traseira ${ztRear} dentes (Ø ${d3} mm) e dianteira ${ztFront} dentes (Ø ${d4} mm), interligadas pela Corrente 2 (${chain.chain2LengthMm.toFixed(1)} mm em entre-eixos C₂=${chain.chain2CenterMm} mm).`,
    `Dois eixos escalonados em aço SAE 1045 (assentos Ø 17,6 mm e pontas Ø 13 mm apoiadas nos alojamentos da estrutura), quatro rodas ferroviárias perfil R10 de Ø ${input.drivetrainParams.wheelDiameterMm.toFixed(1).replace('.0', '')} mm de pista (flange Ø 63,5 mm) ajustadas à bitola de ${input.drivetrainParams.trackGaugeMm} mm com porcas travantes e engate traseiro rígido instalado a ${input.compInputs.inspection.couplerHeightMm} mm do solo.`,
    'Eletrônica embarcada e controle remoto: módulo DOIT ESP32 DevKit V1 (30 pinos), ponte H BTS7960B (43 A), conversor Buck DC-DC (12 V → 5,00 V / 3 A) com capacitor eletrolítico de 470 µF anti-brownout, chave geral 30 A, fusível automotivo 35 A, cabos de silicone 12 AWG e controle PlayStation 4 (DualShock 4) pareado via Bluetooth Clássico.',
  ];

  const resultsDiscussionParagraphs = [
    `Os resultados obtidos nas simulações paramétricas e nos cálculos de engenharia são discutidos em conjunto com as diretrizes do Regulamento 2026 e expressos no Sistema Internacional de Unidades (SI). Com pinhão motor de ${input.drivetrainParams.motorPinionTeeth} dentes (Ø ${d1} mm) e coroa receptora de ${input.drivetrainParams.axleSprocketTeeth} dentes (Ø ${d2} mm), obtém-se relação de redução cinemática i₁ = ${perf.gearRatio.toFixed(2)}:1 (razão por diâmetros 75/50 = ${chain.gearRatioStage1Diameter.toFixed(2)}:1). Considerando eficiência global η = ${(input.drivetrainParams.drivetrainEfficiency * 100).toFixed(0)}%, o torque disponível no eixo motriz atinge ${perf.wheelTorqueNm.toFixed(1)} N·m para torque base de ${input.drivetrainParams.motorTorqueNm} N·m no mandril, gerando força teórica tangencial F_m = ${perf.tractiveForceN.toFixed(0)} N.`,
    `Entretanto, a força efetivamente transmitida ao boleto dos trilhos é governada pelo atrito roda-trilho F_atr = μ · m · g. Para massa total de ${massKg.toFixed(2)} kg e coeficiente de atrito μ = ${input.compInputs.wheelFrictionMu.toFixed(2)}, obtém-se tração útil efetiva F_útil = ${summary.adhesionMaxN.toFixed(1)} N (peso normal de ${(massKg * g).toFixed(1)} N). Essa folga entre o torque motor disponível (F_m = ${perf.tractiveForceN.toFixed(0)} N) e o limite de aderência (${summary.adhesionMaxN.toFixed(1)} N) confirma que o motor ALOBRAX trabalha com ampla reserva térmica e elétrica (${perf.estimatedCurrentA.toFixed(1)} A em regime de cruzeiro, apenas ${perf.bts7960UtilizationPct.toFixed(1)}% do limite de 43 A do driver BTS7960), permitindo focar o ajuste de pista no aumento do atrito e na rigidez do engate traseiro.`,
    `Para as duas correntes passo #25, o comprimento fechado L = 2·C + π·(D₁+D₂)/2 + (D₂−D₁)²/(4·C) resulta em L₁ = ${chain.chain1LengthCradleMm.toFixed(1)} mm no berço elevado (${chain.chain1LengthFlatMm.toFixed(1)} mm no plano C₁=105 mm) para a Corrente 1 e L₂ = ${chain.chain2LengthMm.toFixed(1)} mm para a Corrente 2 de transferência 4×4. Como o Estágio 2 adota relação ${ztRear}T:${ztFront}T (mesmo diâmetro externo de ${d3} mm), o eixo dianteiro gira a ${perf.frontWheelRpm.toFixed(0)} rpm frente a ${perf.wheelRpm.toFixed(0)} rpm no traseiro (diferença de ${chain.axleSpeedMismatchPct.toFixed(1)}%); recomenda-se monitoramento em bancada ou igualamento de dentes (${ztRear}T:${ztRear}T) caso ocorra arrasto em trilho seco. Em todas as provas dinâmicas — Tração Helpers (+${summary.helpers.maxLoadPassedKg} kg), Elevação (${summary.elevation.maxAnglePassedDeg}°), Aceleração (${summary.acceleration.bestTimeS.toFixed(2)} s) e Cabo de Guerra (${summary.tugOfWar.outcome}) — a locomotiva supera os limites mínimos regulamentares e alcança pontuação projetada de ${summary.totalScore.toFixed(1)} de ${summary.maxPossibleScore} pontos.`,
  ];

  const inspectionTableRows: string[][] = [
    ['Item de Inspeção (Regulamento)', 'Valor Projetado (SI / mm)', 'Limite Oficial', 'Situação'],
    ...summary.inspection.checks.map((chk) => [
      chk.label,
      chk.measured,
      chk.limit,
      chk.passed ? 'CONFORME' : 'AJUSTAR',
    ]),
  ];

  const specsTableRows: string[][] = [
    ['Subsistema / Grandeza', 'Configuração Adotada', 'Valor Calculado (SI)', 'Unidade'],
    [
      'Motor ALOBRAX 12V (Caixa Planetária)',
      'Modo furação direta (sem impacto)',
      `${input.drivetrainParams.motorTorqueNm} / ${input.drivetrainParams.motorMaxRpm}`,
      'N·m / rpm',
    ],
    [
      'Estágio 1 — Corrente 1 (Motor → Tras.)',
      `${input.drivetrainParams.motorPinionTeeth}T (Ø${d1} mm) → ${input.drivetrainParams.axleSprocketTeeth}T (Ø${d2} mm)`,
      `${chain.chain1LengthFlatMm.toFixed(1)} – ${chain.chain1LengthCradleMm.toFixed(1)}`,
      'mm (passo #25)',
    ],
    [
      'Estágio 2 — Corrente 2 (4×4 Tras. → Diant.)',
      `${ztRear}T (Ø${d3} mm) → ${ztFront}T (Ø${d4} mm) @ C₂=${chain.chain2CenterMm} mm`,
      `${chain.chain2LengthMm.toFixed(1)}`,
      'mm (passo #25)',
    ],
    [
      'Velocidade Linear (@ PWM configurado)',
      `Roda Ø ${(input.drivetrainParams.wheelDiameterMm / 1000).toFixed(4)} m · PWM ${input.drivetrainParams.pwmDutyPercent}%`,
      `${perf.linearSpeedMs.toFixed(2)} (${perf.linearSpeedKmh.toFixed(2)} km/h)`,
      'm/s',
    ],
    [
      'Torque Útil no Eixo & Força Aderente',
      `η = ${input.drivetrainParams.drivetrainEfficiency.toFixed(2)} · μ = ${input.compInputs.wheelFrictionMu.toFixed(2)}`,
      `${perf.wheelTorqueNm.toFixed(1)} N·m / ${summary.adhesionMaxN.toFixed(1)} N`,
      'N·m / N',
    ],
    [
      'Corrente BTS7960 & Autonomia Li-Ion 2,0 Ah',
      `Tensão nominal ${input.drivetrainParams.batteryVoltageV.toFixed(1)} V · 85% útil`,
      `${perf.estimatedCurrentA.toFixed(1)} A / ~${perf.estimatedAutonomyMin.toFixed(0)} min`,
      'A / min',
    ],
  ];

  const trialsTableRows: string[][] = [
    ['Prova (Regulamento)', 'Resultado Simulado (SI)', 'Mínimo Exigido', 'Desempenho vs. Mín.', 'Pontos (0–10)'],
    ...barComp.map((b) => [
      b.trial,
      b.locoDisplay,
      b.minDisplay,
      `${b.locoPct}%`,
      b.scorePts.toFixed(1),
    ]),
    ['TOTAL PROJETADO (Ficha 2)', '5 Provas Oficiais', '25,0 pts ref.', 'APROVADO', `${summary.totalScore.toFixed(1)} / 50`],
  ];

  const costItems = meta.costItems?.length ? meta.costItems : DEFAULT_PROJECT_COSTS;
  const costTotals = computeCostTotals(costItems);
  const costsTableRows: string[][] = [
    ['Descrição do Item', 'Qtd.', 'Observação / Origem', 'Valor (R$)'],
    ...costItems.map((item) => [
      item.description,
      item.quantity,
      item.note,
      formatBrl(item.paidAmountBrl),
    ]),
    [
      'TOTAL PARCIAL COMPROVADO',
      `${costTotals.pricedCount} itens`,
      costTotals.pendingCount > 0
        ? `Exclui ${costTotals.pendingCount} item(ns) com valor em aberto (sem cupons na furadeira: R$ ${(costTotals.totalPaidBrl + 40).toFixed(2).replace('.', ',')})`
        : 'Todos os componentes contabilizados',
      formatBrl(costTotals.totalPaidBrl),
    ],
  ];

  const materialsRationaleQuadroRows: string[][] = [
    ['Material / Componente', 'Justificativa Técnica e Atendimento ao Regulamento 2026'],
    [
      'Carcaça Inicial em CAD 3D (Modelo Maior)',
      'Estabeleceu a geometria aerodinâmica base estilo trem-bala/avião com ampla folga interna e janelas laterais, servindo de referência dimensional dentro do envelope regulamentar (360 × 220 × 330 mm) e para o alinhamento da bitola de 150 mm.',
    ],
    [
      'Carcaça Reduzida em Impressão 3D PETG Preto (Otimização de Custo)',
      'Por questão de custo de impressão 3D e consumo de filamento, o modelo inicial foi redimensionado para o modelo real compacto de 250 × 200 × 180 mm (Comprimento 250 mm, Largura 200 mm, Altura 180 mm), fatiado com suportes em árvore e impresso em PETG Preto (R$ 77,60), garantindo resistência térmica próxima ao BTS7960, ausência de peças soltas (Item 3.g) e acabamento competitivo para a Prova 4.1.',
    ],
    [
      'Eixos em Aço SAE 1045 + Rodas R10',
      'Elevada rigidez à torção e flexão para suportar o torque multiplicado e evitar desalinhamento axial das coroas; 4 rodas perfil R10 (Ø 60,0 mm pista / Ø 63,5 mm flange) com banda de atrito maximizam μ nos trilhos.',
    ],
    [
      'Engate Traseiro a 108 mm do Solo',
      'Atende integralmente ao Item 3.b (105–110 mm acima do nível inferior das rodas), alinhando a linha de tração atrás do eixo motriz traseiro para transferir peso dinâmico e aumentar a aderência na Prova 4.2 (Helpers) e 4.5 (Cabo de Guerra).',
    ],
    [
      'Motor ALOBRAX 12V + Ponte H BTS7960 43A',
      'Aproveita caixa planetária de 60–100 N·m alimentada exclusivamente por bateria Li-Ion 12 V 2,0 Ah embarcada (Item 3.h), com folga de corrente superior a 3× no driver de 43 A e controle suave em 20 kHz pelo ESP32.',
    ],
  ];

  const pinoutQuadroRows: string[][] = [
    ['Pino ESP32 DOIT (30P)', 'Pino Driver BTS7960', 'Sinal / Tensão', 'Função no Sistema'],
    ...PINOUT_CONNECTIONS.map((p) => [p.esp32Pin, p.bts7960Pin, `${p.signalType} (${p.voltage})`, p.functionDesc]),
  ];

  const figures: ReportFigureMeta[] = [
    {
      id: 'fig-1',
      number: 1,
      caption: 'Carcaça inicial em CAD 3D (modelo maior original): vista isométrica do conceito aerodinâmico completo com janelas laterais e abertura superior antes da redução dimensional.',
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['carenagemInicialCad'],
    },
    {
      id: 'fig-2',
      number: 2,
      caption: 'Redução da carcaça por questão de custo para impressão 3D em PETG Preto: (esquerda) fatiamento vertical com suportes em árvore do modelo diminuído; (direita) carcaça final impressa em PETG Preto na Creality Hi com dimensões reais de 250 × 200 × 180 mm ("EXPRESSO DO SONO", custo R$ 77,60).',
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['shellSlicerPetg', 'shellPrintedPetg'],
    },
    {
      id: 'fig-3',
      number: 3,
      caption: 'Montagem CAD isométrica da Locomotiva T-12 e detalhe da transmissão primária por corrente de rolos.',
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['cadIso', 'cadChain'],
    },
    {
      id: 'fig-4',
      number: 4,
      caption: 'Vista inferior do conjunto de eixos e coroas 4×4 e vista isométrica estrutural da carenagem.',
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['cadBottom', 'cadShellTop'],
    },
    {
      id: 'fig-5',
      number: 5,
      caption: 'Registro fotográfico real da unidade motriz ALOBRAX (60–100 N·m, 1–1500 rpm) e bateria Li-Ion 12 V 2,0 Ah.',
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['motorLabel', 'motorKit'],
    },
    {
      id: 'fig-6',
      number: 6,
      caption: 'Registro fotográfico real do protótipo montado em bancada (Comprimento 250 mm × Largura 200 mm × Altura 180 mm): carcaça compacta impressa em 3D PETG Preto ("Expresso do Sono"), motor acoplado às engrenagens/coroas e 4 rodas metálicas de pista Ø 60 mm com buchas centralizadoras e porcas travantes.',
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['prototypeReal'],
    },
    {
      id: 'fig-7',
      number: 7,
      caption: 'Representação realista em corte 3D da locomotiva impressa e detalhe mecânico do conjunto motor, eixo, engrenagens, corrente e rodas.',
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['mechCutaway', 'mechCloseup'],
    },
    {
      id: 'fig-8',
      number: 8,
      caption: 'Cálculos visuais coloridos (Parte 1): relação de transmissão 13T:18T, velocidade linear no trilho (roda Ø 60 mm) e torque multiplicado no eixo com legenda por letra.',
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['calcBoard1'],
    },
    {
      id: 'fig-9',
      number: 9,
      caption: 'Cálculos visuais coloridos (Parte 2): força do motor versus aderência roda-trilho, equilíbrio em rampa e corrente elétrica/autonomia no BTS7960.',
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['calcBoard2'],
    },
    {
      id: 'fig-10',
      number: 10,
      caption: `Cálculos dos comprimentos das Correntes 1 (${chain.chain1LengthCradleMm.toFixed(1)} mm) e 2 (${chain.chain2LengthMm.toFixed(1)} mm) e gráfico comparativo frente aos limites mínimos do Regulamento 2026.`,
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['calcBoard3'],
    },
    {
      id: 'fig-11',
      number: 11,
      caption: `Sequência animada da Prova 4.2 – Tração "Helpers" (engate traseiro a ${input.compInputs.inspection.couplerHeightMm} mm, carga máx. superada +${summary.helpers.maxLoadPassedKg} kg).`,
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['animHelpers'],
    },
    {
      id: 'fig-12',
      number: 12,
      caption: `Sequência animada da Prova 4.3 – Elevação em Rampa (inclinação máxima superada ${summary.elevation.maxAnglePassedDeg}°).`,
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['animElevation'],
    },
    {
      id: 'fig-13',
      number: 13,
      caption: `Sequência animada da Prova 4.4 – Aceleração em reta de 2,50 m (tempo simulado ${summary.acceleration.bestTimeS.toFixed(2)} s; pico ${summary.acceleration.peakSpeedKmh.toFixed(1)} km/h).`,
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['animAcceleration'],
    },
    {
      id: 'fig-14',
      number: 14,
      caption: `Sequência animada da Prova 4.5 – Cabo de Guerra em trilho de 3,00 m (${summary.tugOfWar.ourForceN.toFixed(1)} N vs ${summary.tugOfWar.opponentForceN.toFixed(1)} N; resultado ${summary.tugOfWar.outcome}).`,
      source: 'Fonte: Elaborado pelos autores (2026).',
      imageKeys: ['animTugOfWar'],
    },
  ];

  const conclusionParagraphs = [
    `O projeto da Locomotiva Elétrica T-12 atende integralmente às especificações dimensionais, elétricas e de segurança do Regulamento Cavalos de Ferro 2026, respeitando a bitola de ${input.drivetrainParams.trackGaugeMm.toFixed(1)} mm, as dimensões reais medidas de 250 × 200 × 180 mm (Largura 200 mm, Comprimento 250 mm e Altura 180 mm, bem dentro do gabarito máximo de 360 × 220 × 330 mm), a massa inferior a 8,000 kg (${massKg.toFixed(2)} kg), a bateria Li-Ion 12 V 2,0 Ah embarcada e o engate traseiro posicionado a ${input.compInputs.inspection.couplerHeightMm} mm.`,
    `A evolução construtiva da carcaça — partindo do modelo inicial maior em CAD 3D para a versão reduzida por questão de custo e impressa em 3D em PETG Preto de 250 × 200 × 180 mm ("Expresso do Sono", R$ 77,60) — aliada à transmissão por duas correntes #25 (Corrente 1 de ${chain.chain1LengthFlatMm.toFixed(1)} a ${chain.chain1LengthCradleMm.toFixed(1)} mm, ${input.drivetrainParams.motorPinionTeeth}T→${input.drivetrainParams.axleSprocketTeeth}T; Corrente 2 de ${chain.chain2LengthMm.toFixed(1)} mm, ${ztRear}T→${ztFront}T) e 4 rodas de pista Ø 60 mm assegura ampla margem de torque motriz (${perf.wheelTorqueNm.toFixed(1)} N·m) e operação segura do driver BTS7960 (${perf.estimatedCurrentA.toFixed(1)} A contínuos de 43 A). Com a calibração de aderência simulada em μ = ${input.compInputs.wheelFrictionMu.toFixed(2)}, o protótipo atinge pontuação projetada de ${summary.totalScore.toFixed(1)} de ${summary.maxPossibleScore} pontos e investimento parcial comprovado de ${formatBrl(costTotals.totalPaidBrl)} (Tabela 4).`,
  ];

  const references = [
    'UNIVERSIDADE FEDERAL DE SANTA CATARINA (UFSC). Regulamento Oficial – Desafio Cavalos de Ferro 2026. Campus de Joinville: Centro Tecnológico de Joinville, 2026.',
    'UNIVERSIDADE FEDERAL DE SANTA CATARINA (UFSC). Desenhos Técnicos D-locomotiva e D-roda-eixo (cotas nominais em milímetros). Joinville: UFSC, 2026.',
    'ESPRESSIF SYSTEMS. ESP32-WROOM-32 Datasheet & DOIT DevKit V1 Technical Reference. Xangai: Espressif, 2024.',
    'INFINEON TECHNOLOGIES. BTS7960B High Current PN Half Bridge NovalithIC Datasheet (43 A). Munique: Infineon, 2023.',
    'ALOBRAX FERRAMENTAS. Manual Técnico da Parafusadeira/Furadeira Sem Fio Li-Ion 12VF 2,0 Ah (60–100 N·m). Joinville: ALOBRAX, 2025.',
    'ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS (ABNT). NBR 10520: Informação e documentação – Citações em documentos – Apresentação. Rio de Janeiro: ABNT, 2023.',
    'ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS (ABNT). NBR 6023: Informação e documentação – Referências – Elaboração. Rio de Janeiro: ABNT, 2025.',
  ];

  const appendixTitle =
    'Apêndice A – Folha de Dados Consolidados, Comprimentos das Correntes 1 e 2 e Parâmetros de Firmware';
  const appendixItems = [
    `a) Corrente 1 (Motor ${input.drivetrainParams.motorPinionTeeth}T Ø${d1} mm → Coroa Traseira ${input.drivetrainParams.axleSprocketTeeth}T Ø${d2} mm): comprimento calculado de ${chain.chain1LengthFlatMm.toFixed(1)} mm no plano (C₁ = 105 mm) e ${chain.chain1LengthCradleMm.toFixed(1)} mm no berço elevado (C₁ = ${chain.chain1CenterMm} mm).`,
    `b) Corrente 2 (Transferência 4×4 ${ztRear}T Ø${d3} mm → ${ztFront}T Ø${d4} mm, entre-eixos C₂ = ${chain.chain2CenterMm} mm): comprimento exato de ${chain.chain2LengthMm.toFixed(1)} mm; soma total fechada aproximada de ${(chain.chain1LengthCradleMm + chain.chain2LengthMm).toFixed(1)} mm (folga recomendada de 3–5 mm).`,
    `c) Parâmetros de controle remoto DualShock 4 ↔ ESP32: frequência PWM de ${input.firmwareConfig.pwmFrequencyHz} Hz (8 bits), zona morta de gatilho = ${input.firmwareConfig.deadzone}, rampa slew-rate = ${input.firmwareConfig.slewStepPerCycle} unidades/ciclo e failsafe automático após ${input.firmwareConfig.failsafeTimeoutMs} ms sem sinal Bluetooth.`,
    `d) Posicionamento do engate traseiro para prova de tração (4.2 Helpers e 4.5 Cabo de Guerra): instalado na traseira da locomotiva a ${input.compInputs.inspection.couplerHeightMm} mm do nível inferior das rodas, mantendo o vetor de tração abaixo do centro de gravidade.`,
  ];

  return {
    meta,
    sortedMembers,
    keywords,
    introParagraphs,
    materialsParagraphs,
    materialsBullets,
    resultsDiscussionParagraphs,
    inspectionTableRows,
    specsTableRows,
    trialsTableRows,
    costsTableRows,
    costTotals,
    materialsRationaleQuadroRows,
    pinoutQuadroRows,
    figures,
    conclusionParagraphs,
    references,
    appendixTitle,
    appendixItems,
    summary,
  };
}

const FONT_DOCX = 'Times New Roman';

function pBody(text: string, opts?: { boldPrefix?: string; spaceAfter?: number }): Paragraph {
  const runs: TextRun[] = [];
  if (opts?.boldPrefix) {
    runs.push(
      new TextRun({
        text: opts.boldPrefix,
        bold: true,
        font: FONT_DOCX,
        size: 22,
        color: '111827',
      }),
    );
  }
  runs.push(
    new TextRun({
      text,
      font: FONT_DOCX,
      size: 22,
      color: '1F2937',
    }),
  );
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 276, after: opts?.spaceAfter ?? 120 },
    children: runs,
  });
}

function pSectionHeading(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 240, after: 120 },
    children: [
      new TextRun({
        text,
        bold: true,
        font: FONT_DOCX,
        size: 24,
        color: '0F172A',
      }),
    ],
  });
}

function buildAcademicNumericTable(rows: string[][], colWidthsPct: number[]): Table {
  const borderThin = { style: BorderStyle.SINGLE, size: 6, color: '1F2937' };
  const borderNone = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: rows.map((row, rIdx) => {
      const isHeader = rIdx === 0;
      const isLast = rIdx === rows.length - 1;
      return new TableRow({
        tableHeader: isHeader,
        children: row.map(
          (cellText, cIdx) =>
            new TableCell({
              width: { size: colWidthsPct[cIdx] ?? Math.floor(100 / row.length), type: WidthType.PERCENTAGE },
              margins: { top: 70, bottom: 70, left: 100, right: 100 },
              borders: {
                top: isHeader ? borderThin : borderNone,
                bottom: isHeader || isLast ? borderThin : { style: BorderStyle.SINGLE, size: 2, color: 'E2E8F0' },
                left: borderNone,
                right: borderNone,
              },
              children: [
                new Paragraph({
                  alignment: cIdx === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
                  spacing: { after: 20, before: 20 },
                  children: [
                    new TextRun({
                      text: cellText,
                      bold: isHeader || isLast,
                      font: FONT_DOCX,
                      size: 19,
                      color: isHeader ? '0F172A' : '1F2937',
                    }),
                  ],
                }),
              ],
            }),
        ),
      });
    }),
  });
}

function buildAcademicQuadroTable(rows: string[][], colWidthsPct: number[]): Table {
  const borderBox = { style: BorderStyle.SINGLE, size: 6, color: '334155' };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: rows.map((row, rIdx) => {
      const isHeader = rIdx === 0;
      return new TableRow({
        tableHeader: isHeader,
        children: row.map(
          (cellText, cIdx) =>
            new TableCell({
              width: { size: colWidthsPct[cIdx] ?? Math.floor(100 / row.length), type: WidthType.PERCENTAGE },
              margins: { top: 75, bottom: 75, left: 110, right: 110 },
              shading: isHeader ? { fill: 'F1F5F9' } : undefined,
              borders: {
                top: borderBox,
                bottom: borderBox,
                left: borderBox,
                right: borderBox,
              },
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { after: 20, before: 20 },
                  children: [
                    new TextRun({
                      text: cellText,
                      bold: isHeader || cIdx === 0,
                      font: FONT_DOCX,
                      size: 19,
                      color: '111827',
                    }),
                  ],
                }),
              ],
            }),
        ),
      });
    }),
  });
}

function fitImageDimensions(asset: PngVisualAsset, maxW = 580, maxH = 380): { width: number; height: number } {
  const ratio = Math.min(maxW / asset.width, maxH / asset.height, 1);
  return {
    width: Math.max(40, Math.round(asset.width * ratio)),
    height: Math.max(40, Math.round(asset.height * ratio)),
  };
}

function buildFigureParagraphs(
  fig: ReportFigureMeta,
  images: DocxResolvedImages,
): Paragraph[] {
  const resolved = fig.imageKeys
    .map((key) => images[key as keyof DocxResolvedImages])
    .filter((item): item is PngVisualAsset => Boolean(item));

  const out: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 180, after: 80 },
      children: [
        new TextRun({
          text: `Figura ${fig.number} – `,
          bold: true,
          font: FONT_DOCX,
          size: 20,
          color: '0F172A',
        }),
        new TextRun({
          text: fig.caption,
          font: FONT_DOCX,
          size: 20,
          color: '1F2937',
        }),
      ],
    }),
  ];

  if (resolved.length === 1) {
    const dim = fitImageDimensions(resolved[0], 560, 390);
    out.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          new ImageRun({
            type: resolved[0].format,
            data: resolved[0].data,
            transformation: dim,
          }),
        ],
      }),
    );
  } else if (resolved.length > 1) {
    const perW = resolved.length === 2 ? 275 : 182;
    const perH = 220;
    const runs: Array<ImageRun | TextRun> = [];
    resolved.forEach((asset, idx) => {
      const dim = fitImageDimensions(asset, perW, perH);
      if (idx > 0) runs.push(new TextRun({ text: '  ' }));
      runs.push(
        new ImageRun({
          type: asset.format,
          data: asset.data,
          transformation: dim,
        }),
      );
    });
    out.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: runs,
      }),
    );
  } else {
    out.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: `[Imagem ilustrativa — Figura ${fig.number}]`,
            italics: true,
            font: FONT_DOCX,
            size: 19,
            color: '64748B',
          }),
        ],
      }),
    );
  }

  out.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: fig.source,
          font: FONT_DOCX,
          size: 19,
          color: '374151',
        }),
      ],
    }),
  );
  return out;
}

export function createUfscDocxDocument(
  content: UfscReportStructure,
  images: DocxResolvedImages,
): Document {
  const { meta, sortedMembers } = content;
  const borderNone = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const borderSolid = { style: BorderStyle.SINGLE, size: 6, color: '1F2937' };

  // Cabeçalho UFSC Joinville idêntico ao Modelo.pdf (Logo à esquerda + 4 linhas à direita)
  const ufscHeaderTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 20, type: WidthType.PERCENTAGE },
            margins: { top: 40, bottom: 40, left: 40, right: 80 },
            borders: { top: borderNone, bottom: borderNone, left: borderNone, right: borderNone },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: images.ufscLogo
                  ? [
                      new ImageRun({
                        type: 'png',
                        data: images.ufscLogo.data,
                        transformation: { width: 58, height: 96 },
                      }),
                    ]
                  : [new TextRun({ text: 'UFSC Joinville', bold: true, font: FONT_DOCX, size: 22 })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 80, type: WidthType.PERCENTAGE },
            margins: { top: 100, bottom: 40, left: 80, right: 40 },
            borders: { top: borderNone, bottom: borderNone, left: borderNone, right: borderNone },
            children: [
              meta.institutionLine1,
              meta.institutionLine2,
              meta.institutionLine3,
              meta.courseOrEventLine,
            ].map(
              (line, i) =>
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({
                      text: line,
                      bold: i === 0 || i === 3,
                      font: FONT_DOCX,
                      size: 22,
                      color: '111827',
                    }),
                  ],
                }),
            ),
          }),
        ],
      }),
    ],
  });

  // Tabela Matrícula | Turma | Nome do Estudante (ordem alfabética)
  const rosterTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          ['Matrícula', 18],
          ['Turma', 14],
          ['Nome do Estudante (em ordem alfabética)', 68],
        ].map(
          ([label, w]) =>
            new TableCell({
              width: { size: Number(w), type: WidthType.PERCENTAGE },
              margins: { top: 55, bottom: 55, left: 90, right: 90 },
              borders: { top: borderSolid, bottom: borderSolid, left: borderSolid, right: borderSolid },
              shading: { fill: 'F8FAFC' },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: String(label),
                      bold: true,
                      font: FONT_DOCX,
                      size: 20,
                      color: '0F172A',
                    }),
                  ],
                }),
              ],
            }),
        ),
      }),
      ...sortedMembers.map(
        (m) =>
          new TableRow({
            children: [
              [m.matricula, 18, AlignmentType.CENTER],
              [m.turma, 14, AlignmentType.CENTER],
              [m.nome, 68, AlignmentType.LEFT],
            ].map(
              ([val, w, align]) =>
                new TableCell({
                  width: { size: Number(w), type: WidthType.PERCENTAGE },
                  margins: { top: 50, bottom: 50, left: 90, right: 90 },
                  borders: { top: borderSolid, bottom: borderSolid, left: borderSolid, right: borderSolid },
                  children: [
                    new Paragraph({
                      alignment: align as (typeof AlignmentType)[keyof typeof AlignmentType],
                      children: [
                        new TextRun({
                          text: String(val),
                          font: FONT_DOCX,
                          size: 20,
                          color: '1F2937',
                        }),
                      ],
                    }),
                  ],
                }),
            ),
          }),
      ),
    ],
  });

  const children: Array<Paragraph | Table> = [
    ufscHeaderTable,
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 100 },
      children: [
        new TextRun({
          text: meta.groupName,
          bold: true,
          font: FONT_DOCX,
          size: 22,
          color: '0F172A',
        }),
      ],
    }),
    rosterTable,
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240, after: 200 },
      children: [
        new TextRun({
          text: meta.reportTitle.toUpperCase(),
          bold: true,
          font: FONT_DOCX,
          size: 24,
          color: '0F172A',
        }),
      ],
    }),

    // 1 INTRODUÇÃO
    pSectionHeading('1 INTRODUÇÃO'),
    ...content.introParagraphs.map((txt) => pBody(txt)),
    pBody(
      'As quatro palavras-chave fundamentais que regem o dimensionamento e a operação desta locomotiva são definidas a seguir:',
      { spaceAfter: 80 },
    ),
    ...content.keywords.map((kw) =>
      pBody(kw.definition, { boldPrefix: `${kw.term}: `, spaceAfter: 80 }),
    ),

    // 2 MATERIAIS E MÉTODOS
    pSectionHeading('2 MATERIAIS E MÉTODOS'),
    ...content.materialsParagraphs.map((txt) => pBody(txt, { spaceAfter: 80 })),
    ...content.materialsBullets.map((item, idx) =>
      pBody(item, { boldPrefix: `Material / Etapa ${idx + 1}: `, spaceAfter: 80 }),
    ),

    // 3 RESULTADOS E DISCUSSÃO
    pSectionHeading('3 RESULTADOS E DISCUSSÃO'),
    ...content.resultsDiscussionParagraphs.map((txt) => pBody(txt)),

    // Tabela 1
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 80 },
      children: [
        new TextRun({ text: 'Tabela 1 – ', bold: true, font: FONT_DOCX, size: 20 }),
        new TextRun({
          text: 'Verificação dimensional e critérios de inspeção técnica frente ao Regulamento Cavalos de Ferro 2026 (unidades SI / mm).',
          font: FONT_DOCX,
          size: 20,
        }),
      ],
    }),
    buildAcademicNumericTable(content.inspectionTableRows, [38, 22, 22, 18]),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 180 },
      children: [new TextRun({ text: 'Fonte: Elaborado pelos autores (2026).', font: FONT_DOCX, size: 19 })],
    }),

    // Tabela 2
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({ text: 'Tabela 2 – ', bold: true, font: FONT_DOCX, size: 20 }),
        new TextRun({
          text: 'Especificações numéricas de transmissão por duas correntes, desempenho eletromecânico e comprimentos das Correntes 1 e 2.',
          font: FONT_DOCX,
          size: 20,
        }),
      ],
    }),
    buildAcademicNumericTable(content.specsTableRows, [28, 34, 24, 14]),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 180 },
      children: [new TextRun({ text: 'Fonte: Elaborado pelos autores (2026).', font: FONT_DOCX, size: 19 })],
    }),

    // Tabela 3
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({ text: 'Tabela 3 – ', bold: true, font: FONT_DOCX, size: 20 }),
        new TextRun({
          text: 'Desempenho simulado da Locomotiva T-12 frente aos limites mínimos do Regulamento e pontuação projetada (Ficha 2).',
          font: FONT_DOCX,
          size: 20,
        }),
      ],
    }),
    buildAcademicNumericTable(content.trialsTableRows, [20, 26, 24, 15, 15]),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 180 },
      children: [new TextRun({ text: 'Fonte: Elaborado pelos autores (2026).', font: FONT_DOCX, size: 19 })],
    }),

    // Tabela 4 (Levantamento de Custos)
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({ text: 'Tabela 4 – ', bold: true, font: FONT_DOCX, size: 20 }),
        new TextRun({
          text: 'Levantamento de custos dos materiais, eletrônica, conjunto motriz e ferramental da Locomotiva T-12.',
          font: FONT_DOCX,
          size: 20,
        }),
      ],
    }),
    buildAcademicNumericTable(content.costsTableRows, [44, 10, 28, 18]),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 180 },
      children: [
        new TextRun({
          text: 'Fonte: Elaborado pelos autores com base nos comprovantes de aquisição (2026).',
          font: FONT_DOCX,
          size: 19,
        }),
      ],
    }),

    // Quadro 1 (Justificativa dos materiais: MDF, Impressão 3D, etc.)
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 80 },
      children: [
        new TextRun({ text: 'Quadro 1 – ', bold: true, font: FONT_DOCX, size: 20 }),
        new TextRun({
          text: 'Justificativa de engenharia para seleção dos materiais (Carcaça Inicial 3D → PETG Preto Compacto, Aço 1045) e posicionamento traseiro do engate.',
          font: FONT_DOCX,
          size: 20,
        }),
      ],
    }),
    buildAcademicQuadroTable(content.materialsRationaleQuadroRows, [28, 72]),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 180 },
      children: [new TextRun({ text: 'Fonte: Elaborado pelos autores (2026).', font: FONT_DOCX, size: 19 })],
    }),

    // Quadro 2 (Pinagem Eletrônica)
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [
        new TextRun({ text: 'Quadro 2 – ', bold: true, font: FONT_DOCX, size: 20 }),
        new TextRun({
          text: 'Mapeamento lógico e de potência entre DOIT ESP32 (30 pinos) e driver Ponte H BTS7960 43 A.',
          font: FONT_DOCX,
          size: 20,
        }),
      ],
    }),
    buildAcademicQuadroTable(content.pinoutQuadroRows, [20, 22, 22, 36]),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 200 },
      children: [new TextRun({ text: 'Fonte: Elaborado pelos autores (2026).', font: FONT_DOCX, size: 19 })],
    }),
  ];

  // Figuras numeradas (Carcaça Inicial 3D, Redução PETG Preto, CAD, Realistas 3D, Cálculos Coloridos e Animações das Provas)
  for (const fig of content.figures) {
    children.push(...buildFigureParagraphs(fig, images));
  }

  // 4 CONCLUSÕES
  children.push(
    pSectionHeading('4 CONCLUSÕES'),
    ...content.conclusionParagraphs.map((txt) => pBody(txt)),
  );

  // REFERÊNCIAS (ABNT NBR 10520:2023 e NBR 6023:2025)
  children.push(
    pSectionHeading('REFERÊNCIAS'),
    ...content.references.map(
      (ref) =>
        new Paragraph({
          alignment: AlignmentType.LEFT,
          spacing: { line: 240, after: 100 },
          children: [
            new TextRun({
              text: ref,
              font: FONT_DOCX,
              size: 20,
              color: '1F2937',
            }),
          ],
        }),
    ),
  );

  // APÊNDICES
  children.push(
    pSectionHeading('APÊNDICES'),
    new Paragraph({
      spacing: { before: 80, after: 80 },
      children: [
        new TextRun({
          text: content.appendixTitle,
          bold: true,
          font: FONT_DOCX,
          size: 21,
          color: '0F172A',
        }),
      ],
    }),
    ...content.appendixItems.map((item) => pBody(item, { spaceAfter: 80 })),
  );

  return new Document({
    creator: 'Locomotiva T-12 · UFSC Joinville',
    title: meta.reportTitle,
    description: 'Relatório Técnico UFSC Cavalos de Ferro 2026 compatível com Google Docs',
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1417 }, // ~2cm / 2.5cm esquerda ABNT
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'UFSC Joinville – Desafio Cavalos de Ferro 2026 | Página ',
                    font: FONT_DOCX,
                    size: 18,
                    color: '64748B',
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT_DOCX,
                    size: 18,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });
}

export async function exportLocomotiveGoogleDocx(
  input: CompletePdfExportInput,
  meta: GoogleDocsReportMetadata = DEFAULT_GOOGLE_DOCS_META,
): Promise<{ fileName: string; byteLength: number; figureCount: number }> {
  const content = buildUfscReportContent(input, meta);

  const [ufscLogo, carenagemInicialCad, cadIso, cadChain] = await Promise.all([
    loadImagePngAsset('/assets/ufsc_joinville_logo.png', 280, 'png'),
    loadImagePngAsset('/assets/aistudio/Screenshot_20261125-171100_df2a1150.png', 780, 'jpg'),
    loadImagePngAsset('/assets/aistudio/Screenshot_20261123-131921_be2744b3.png', 760, 'jpg'),
    loadImagePngAsset('/assets/aistudio/Screenshot_20261123-132010_c894acef.png', 760, 'jpg'),
  ]);
  const [cadBottom, cadShellTop, mechCutaway, mechCloseup] = await Promise.all([
    loadImagePngAsset('/assets/aistudio/Screenshot_20261123-131937_f8cb4674.png', 760, 'jpg'),
    loadImagePngAsset('/assets/aistudio/Screenshot_20261124-174743_ebaa58b6.png', 760, 'jpg'),
    loadImagePngAsset(input.mechanismImages?.cutawaySrc, 780, 'jpg'),
    loadImagePngAsset(input.mechanismImages?.closeupSrc, 780, 'jpg'),
  ]);
  // Decodifica as fotos de câmera e fatiamento em sequência para evitar pico de memória
  const shellSlicerPetg = await loadImagePngAsset('/assets/aistudio/IMG-20261125-WA0041_2__b642669b.jpg', 760, 'jpg');
  const shellPrintedPetg = await loadImagePngAsset('/assets/aistudio/IMG-20261201-WA0007_2__44ce4740.jpg', 760, 'jpg');
  const motorLabel = await loadImagePngAsset('/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg', 720, 'jpg');
  const motorKit = await loadImagePngAsset('/assets/aistudio/IMG_20261125_122524076_4196c67b.jpg', 720, 'jpg');
  const prototypeReal = await loadImagePngAsset('/assets/aistudio/IMG_20261206_015956184_657a4bb8.jpg', 720, 'jpg');
  const [calcs, anims] = await Promise.all([
    renderColoredCalculationsPngs(input.drivetrainParams, input.compInputs),
    renderTrialAnimationSequencesPngs(input.compInputs),
  ]);

  const doc = createUfscDocxDocument(content, {
    ufscLogo,
    carenagemInicialCad,
    shellSlicerPetg,
    shellPrintedPetg,
    cadIso,
    cadChain,
    cadBottom,
    cadShellTop,
    motorLabel,
    motorKit,
    prototypeReal,
    mechCutaway,
    mechCloseup,
    calcBoard1: calcs.board1TransmissionAndTorque,
    calcBoard2: calcs.board2ForcesRampAndBattery,
    calcBoard3: calcs.board3ChainsAndBarChart,
    animHelpers: anims.helpers,
    animElevation: anims.elevation,
    animAcceleration: anims.acceleration,
    animTugOfWar: anims.tugOfWar,
  });

  const blob = await Packer.toBlob(doc);
  const fileName = 'relatorio_ufsc_locomotiva_t12_google_docs.docx';
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);

  return {
    fileName,
    byteLength: blob.size,
    figureCount: content.figures.length,
  };
}
