import { DrivetrainParams, calculateDrivetrainPerformance, clamp } from './locomotiveMath';

export type TrialId = 'helpers' | 'elevation' | 'acceleration' | 'tug-of-war';

export interface InspectionSpec {
  trackGaugeMm: number; // Bitola oficial: 150 mm
  couplerHeightMm: number; // 105 a 110 mm
  massGrams: number; // <= 8000 g
  widthMm: number; // <= 220 mm
  lengthMm: number; // <= 360 mm
  heightMm: number; // <= 330 mm
  noLooseParts: boolean;
  onboardBatteryOnly: boolean;
  componentPhotosReady: boolean;
  lateOrReinspectionPenalty: boolean;
}

export interface InspectionCheckItem {
  id: string;
  label: string;
  measured: string;
  limit: string;
  passed: boolean;
  penaltyNote: string;
}

export interface InspectionResult {
  passed: boolean;
  checks: InspectionCheckItem[];
  projectPenaltyPts: number;
  generalPenaltyPts: number;
}

export interface HelpersStageResult {
  loadKg: number;
  requiredForceN: number;
  availableForceN: number;
  currentA: number;
  estimatedTimeS: number;
  passed: boolean;
  limitingFactor: 'Aprovado' | 'Aderência roda-trilho' | 'Torque/Corrente motor';
}

export interface ElevationStageResult {
  angleDeg: number;
  requiredForceN: number;
  availableForceN: number;
  currentA: number;
  estimatedTimeS: number;
  passed: boolean;
  limitingFactor: 'Aprovado' | 'Aderência na rampa' | 'Torque/Corrente motor';
}

export interface CompetitionInputs {
  drivetrain: DrivetrainParams;
  inspection: InspectionSpec;
  wheelFrictionMu: number; // 0.18 a 0.65
  wagonEmptyMassKg: number; // ~2.5 kg
  opponentMassKg: number; // ~5.5 kg
  opponentFrictionMu: number; // ~0.25
  projectCriteria: {
    p1Construction: number; // 0..10
    p2Systems: number; // 0..10
    p3Creativity: number; // 0..10
  };
}

export interface CompetitionSummary {
  inspection: InspectionResult;
  locomotiveMassKg: number;
  adhesionMaxN: number;
  motorMaxForceN: number;
  effectiveTractiveN: number;
  projectScore: number;
  helpers: {
    stages: HelpersStageResult[];
    maxLoadPassedKg: number;
    projectedRank: number;
    points: number;
  };
  elevation: {
    stages: ElevationStageResult[];
    maxAnglePassedDeg: number;
    projectedRank: number;
    points: number;
  };
  acceleration: {
    distanceM: number;
    bestTimeS: number;
    peakSpeedKmh: number;
    peakCurrentA: number;
    projectedRank: number;
    points: number;
  };
  tugOfWar: {
    ourForceN: number;
    opponentForceN: number;
    netPullForceN: number;
    outcome: 'Vitória' | 'Empate Técnico' | 'Derrota';
    projectedStage: 'Campeão (G)' | 'Semifinal (S)' | 'Quartas (Q)' | '1ª Etapa';
    points: number;
  };
  totalScore: number;
  maxPossibleScore: number;
}

export const DEFAULT_INSPECTION_SPEC: InspectionSpec = {
  trackGaugeMm: 150,
  couplerHeightMm: 108,
  massGrams: 5400,
  widthMm: 220,
  lengthMm: 350,
  heightMm: 200,
  noLooseParts: true,
  onboardBatteryOnly: true,
  componentPhotosReady: true,
  lateOrReinspectionPenalty: false,
};

export const DEFAULT_COMPETITION_INPUTS: CompetitionInputs = {
  drivetrain: {
    motorPinionTeeth: 13,
    axleSprocketTeeth: 18,
    motorGearDiameterMm: 50,
    axleGearDiameterMm: 75,
    transferRearTeeth: 10,
    transferRearDiameterMm: 40,
    transferFrontTeeth: 11,
    transferFrontDiameterMm: 40,
    motorCenterDistanceMm: 108,
    wheelbaseMm: 210,
    wheelDiameterMm: 69.91,
    trackGaugeMm: 150,
    motorTorqueNm: 60,
    motorMaxRpm: 1500,
    pwmDutyPercent: 100,
    totalMassKg: 5.4,
    drivetrainEfficiency: 0.82,
    batteryVoltageV: 12.0,
    batteryCapacityAh: 2.0,
  },
  inspection: DEFAULT_INSPECTION_SPEC,
  wheelFrictionMu: 0.34, // Roda com banda de atrito / borracha leve sobre trilho
  wagonEmptyMassKg: 2.5,
  opponentMassKg: 5.5,
  opponentFrictionMu: 0.26,
  projectCriteria: {
    p1Construction: 9.0,
    p2Systems: 9.2,
    p3Creativity: 8.8,
  },
};

export const RANK_POINTS_TABLE: Record<number, number> = {
  1: 10,
  2: 8,
  3: 7,
  4: 6,
  5: 5,
  6: 4,
  7: 3,
  8: 1,
};

export function evaluateInspection(spec: InspectionSpec): InspectionResult {
  const gaugeOk = Math.abs(spec.trackGaugeMm - 150) <= 1.5;
  const couplerOk = spec.couplerHeightMm >= 105 && spec.couplerHeightMm <= 110;
  const weightOk = spec.massGrams <= 8000;
  const widthOk = spec.widthMm <= 220;
  const lengthOk = spec.lengthMm <= 360;
  const heightOk = spec.heightMm <= 330;

  let projectPenaltyPts = 0;
  if (!weightOk) {
    projectPenaltyPts += Math.ceil((spec.massGrams - 8000) / 100) * 0.2;
  }
  if (!widthOk) {
    projectPenaltyPts += Math.ceil((spec.widthMm - 220) / 10) * 0.5;
  }
  if (!lengthOk) {
    projectPenaltyPts += Math.ceil((spec.lengthMm - 360) / 10) * 0.5;
  }
  if (!heightOk) {
    projectPenaltyPts += Math.ceil((spec.heightMm - 330) / 10) * 0.5;
  }
  projectPenaltyPts = Number(projectPenaltyPts.toFixed(1));

  const generalPenaltyPts = spec.lateOrReinspectionPenalty ? 3 : 0;

  const checks: InspectionCheckItem[] = [
    {
      id: 'gauge',
      label: 'Bitola entre centro das rodas',
      measured: `${spec.trackGaugeMm.toFixed(1)} mm`,
      limit: '150,0 mm',
      passed: gaugeOk,
      penaltyNote: gaugeOk ? 'Conforme item 3.a' : 'Reprovação na inspeção (-3 pts)',
    },
    {
      id: 'coupler',
      label: 'Altura do engate (nível inferior das rodas)',
      measured: `${spec.couplerHeightMm.toFixed(1)} mm`,
      limit: '105 – 110 mm',
      passed: couplerOk,
      penaltyNote: couplerOk ? 'Conforme item 3.b' : 'Ajustar suporte do engate',
    },
    {
      id: 'mass',
      label: 'Peso total do protótipo',
      measured: `${spec.massGrams.toFixed(0)} g`,
      limit: '≤ 8000 g',
      passed: weightOk,
      penaltyNote: weightOk ? 'Dentro do limite' : '+100 g → -0,2 pt na Prova de Projeto',
    },
    {
      id: 'width',
      label: 'Largura máxima',
      measured: `${spec.widthMm.toFixed(0)} mm`,
      limit: '≤ 220 mm',
      passed: widthOk,
      penaltyNote: widthOk ? 'Dentro do limite' : '+10 mm → -0,5 pt na Prova de Projeto',
    },
    {
      id: 'length',
      label: 'Comprimento máximo',
      measured: `${spec.lengthMm.toFixed(0)} mm`,
      limit: '≤ 360 mm',
      passed: lengthOk,
      penaltyNote: lengthOk ? 'Dentro do limite' : '+10 mm → -0,5 pt na Prova de Projeto',
    },
    {
      id: 'height',
      label: 'Altura máxima',
      measured: `${spec.heightMm.toFixed(0)} mm`,
      limit: '≤ 330 mm',
      passed: heightOk,
      penaltyNote: heightOk ? 'Dentro do limite' : '+10 mm → -0,5 pt na Prova de Projeto',
    },
    {
      id: 'integrity',
      label: 'Fixação, bateria embarcada e fotos',
      measured:
        spec.noLooseParts && spec.onboardBatteryOnly && spec.componentPhotosReady
          ? 'Completo'
          : 'Pendência',
      limit: 'Sem peças soltas / tomadas',
      passed: spec.noLooseParts && spec.onboardBatteryOnly && spec.componentPhotosReady,
      penaltyNote: 'Itens 3.g, 3.h e 3.i do regulamento',
    },
  ];

  const passed = checks.every((c) => c.passed);

  return {
    passed,
    checks,
    projectPenaltyPts,
    generalPenaltyPts,
  };
}

export function simulateAllTrials(inputs: CompetitionInputs): CompetitionSummary {
  const inspection = evaluateInspection(inputs.inspection);
  const locoMassKg = clamp(inputs.inspection.massGrams / 1000, 1, 15);
  const mu = clamp(inputs.wheelFrictionMu, 0.1, 0.85);
  const g = 9.81;

  // Desempenho máximo na configuração de PWM selecionada para as provas dinâmicas
  const fullPowerPerf = calculateDrivetrainPerformance({
    ...inputs.drivetrain,
    pwmDutyPercent: clamp(inputs.drivetrain.pwmDutyPercent || 100, 20, 100),
    totalMassKg: locoMassKg,
  });

  // Limite elétrico prático (43 A do BTS7960 corresponde a ~90% de uso contínuo seguro antes de corte térmico)
  const motorMaxForceN = fullPowerPerf.tractiveForceN;
  const adhesionMaxN = locoMassKg * g * mu;
  const effectiveTractiveN = Math.min(motorMaxForceN, adhesionMaxN);

  // 4.1 Prova de Projeto (0..10 menos penalidades dimensionais)
  const rawProjectAvg =
    (clamp(inputs.projectCriteria.p1Construction, 0, 10) +
      clamp(inputs.projectCriteria.p2Systems, 0, 10) +
      clamp(inputs.projectCriteria.p3Creativity, 0, 10)) /
    3;
  const projectScore = Number(
    Math.max(0, rawProjectAvg - inspection.projectPenaltyPts).toFixed(2),
  );

  // 4.2 Prova de Tração "Helpers" (Vazio + 3, 5, 8, 10, 15, 18, 20 kg por 2,0 m)
  const helperLoads = [0, 3, 5, 8, 10, 15, 18, 20];
  const wagonEmptyKg = clamp(inputs.wagonEmptyMassKg, 0.5, 10);
  const wagonRollingCoeff = 0.025; // resistência de rolamento + acoplamento + aceleração inicial
  const locoRollingN = locoMassKg * g * 0.015;

  const helpersStages: HelpersStageResult[] = helperLoads.map((loadKg) => {
    const totalWagonKg = wagonEmptyKg + loadKg;
    // Força necessária para vencer atrito de partida (estático ~2.2x rolamento) e acelerar até 2m em < 8s
    const requiredForceN = totalWagonKg * g * wagonRollingCoeff * 2.2 + totalWagonKg * 0.12 + locoRollingN;
    const currentA = clamp(4.2 + (requiredForceN / Math.max(1, motorMaxForceN)) * 28, 3.0, 46.0);
    const motorCanDeliver = motorMaxForceN >= requiredForceN && currentA <= 43.0;
    const adhesionCanHold = adhesionMaxN >= requiredForceN;
    const passed = motorCanDeliver && adhesionCanHold;

    let limitingFactor: HelpersStageResult['limitingFactor'] = 'Aprovado';
    if (!adhesionCanHold) limitingFactor = 'Aderência roda-trilho';
    else if (!motorCanDeliver) limitingFactor = 'Torque/Corrente motor';

    const netAccel = passed
      ? clamp((effectiveTractiveN - requiredForceN) / (locoMassKg + totalWagonKg) + 0.35, 0.25, 2.5)
      : 0;
    const vCruise = Math.max(0.25, fullPowerPerf.linearSpeedMs * 0.85);
    const estimatedTimeS = passed ? Number((2.0 / Math.min(vCruise, Math.sqrt(2 * netAccel * 2.0) * 0.7)).toFixed(2)) : 0;

    return {
      loadKg,
      requiredForceN: Number(requiredForceN.toFixed(1)),
      availableForceN: Number(effectiveTractiveN.toFixed(1)),
      currentA: Number(currentA.toFixed(1)),
      estimatedTimeS,
      passed,
      limitingFactor,
    };
  });

  // Se falhar em um estágio, elimina os seguintes conforme regulamento
  let chainPass = true;
  for (const stage of helpersStages) {
    if (!chainPass) {
      stage.passed = false;
    } else if (!stage.passed) {
      chainPass = false;
    }
  }

  const passedHelpersCount = helpersStages.filter((s) => s.passed).length;
  const maxLoadPassedKg =
    passedHelpersCount > 0 ? helpersStages[passedHelpersCount - 1].loadKg : -1;
  const helpersRank = Math.max(1, 9 - passedHelpersCount);
  const helpersPoints = passedHelpersCount === 0 ? 1 : RANK_POINTS_TABLE[helpersRank] ?? 1;

  // 4.3 Prova de Elevação (5, 10, 15, 20, 25 graus por 2,0 m)
  const elevationAngles = [5, 10, 15, 20, 25];
  let elevChainPass = true;
  const elevationStages: ElevationStageResult[] = elevationAngles.map((angleDeg) => {
    const rad = (angleDeg * Math.PI) / 180;
    const requiredForceN = locoMassKg * g * (Math.sin(rad) + 0.02 * Math.cos(rad));
    const availableSlopeAdhesionN = locoMassKg * g * mu * Math.cos(rad);
    const availableForceN = Math.min(motorMaxForceN, availableSlopeAdhesionN);
    const currentA = clamp(4.5 + (requiredForceN / Math.max(1, motorMaxForceN)) * 32, 3.5, 45.0);

    const adhesionOk = availableSlopeAdhesionN >= requiredForceN;
    const motorOk = motorMaxForceN >= requiredForceN && currentA <= 43.0;
    const passed = elevChainPass && adhesionOk && motorOk;
    if (!passed) elevChainPass = false;

    let limitingFactor: ElevationStageResult['limitingFactor'] = 'Aprovado';
    if (!adhesionOk) limitingFactor = 'Aderência na rampa';
    else if (!motorOk) limitingFactor = 'Torque/Corrente motor';

    const vSlope = Math.max(0.25, fullPowerPerf.linearSpeedMs * (1 - angleDeg * 0.015));
    const estimatedTimeS = passed ? Number((2.0 / vSlope).toFixed(2)) : 0;

    return {
      angleDeg,
      requiredForceN: Number(requiredForceN.toFixed(1)),
      availableForceN: Number(availableForceN.toFixed(1)),
      currentA: Number(currentA.toFixed(1)),
      estimatedTimeS,
      passed,
      limitingFactor,
    };
  });

  const passedElevCount = elevationStages.filter((s) => s.passed).length;
  const maxAnglePassedDeg =
    passedElevCount > 0 ? elevationStages[passedElevCount - 1].angleDeg : 0;
  // Mapeia estágios vencidos para colocação estimada (5 etapas: 25°=1º, 20°=1º/2º, 15°=2º, 10°=4º, 5°=6º, 0°=8º)
  const elevRankMap = [8, 6, 4, 2, 1, 1];
  const elevationRank = elevRankMap[passedElevCount] ?? 8;
  const elevationPoints = RANK_POINTS_TABLE[elevationRank] ?? 1;

  // 4.4 Prova de Aceleração (2500 mm = 2,5 m)
  const accelDistanceM = 2.5;
  const maxAccelMs2 = clamp((effectiveTractiveN - locoRollingN) / locoMassKg, 0.5, g * mu);
  const vMaxMs = Math.max(0.6, fullPowerPerf.linearSpeedMs);
  const timeToVmax = vMaxMs / maxAccelMs2;
  const distToVmax = 0.5 * maxAccelMs2 * timeToVmax * timeToVmax;

  let bestTimeS: number;
  if (distToVmax >= accelDistanceM) {
    bestTimeS = Math.sqrt((2 * accelDistanceM) / maxAccelMs2);
  } else {
    bestTimeS = timeToVmax + (accelDistanceM - distToVmax) / vMaxMs;
  }
  bestTimeS = Number(bestTimeS.toFixed(2));
  const peakSpeedKmh = Number(
    (Math.min(vMaxMs, maxAccelMs2 * bestTimeS) * 3.6).toFixed(2),
  );
  const accelCurrentA = Number(clamp(8.5 + maxAccelMs2 * 3.2, 6.0, 38.0).toFixed(1));

  let accelRank = 8;
  if (bestTimeS <= 1.65) accelRank = 1;
  else if (bestTimeS <= 1.95) accelRank = 2;
  else if (bestTimeS <= 2.3) accelRank = 3;
  else if (bestTimeS <= 2.75) accelRank = 4;
  else if (bestTimeS <= 3.2) accelRank = 5;
  else if (bestTimeS <= 3.8) accelRank = 6;
  else if (bestTimeS <= 4.5) accelRank = 7;

  const accelPoints = RANK_POINTS_TABLE[accelRank] ?? 1;

  // 4.5 Cabo de Guerra (1,2 m marca / 3,00 m trilho)
  const oppForceN =
    clamp(inputs.opponentMassKg, 1, 15) * g * clamp(inputs.opponentFrictionMu, 0.1, 0.8);
  const netPullForceN = Number((effectiveTractiveN - oppForceN).toFixed(1));

  let outcome: CompetitionSummary['tugOfWar']['outcome'] = 'Empate Técnico';
  let projectedStage: CompetitionSummary['tugOfWar']['projectedStage'] = 'Quartas (Q)';
  let tugPoints = 5;

  if (netPullForceN >= 3.5) {
    outcome = 'Vitória';
    projectedStage = 'Campeão (G)';
    tugPoints = 10;
  } else if (netPullForceN >= 0.8) {
    outcome = 'Vitória';
    projectedStage = 'Semifinal (S)';
    tugPoints = 8;
  } else if (netPullForceN > -2.5) {
    outcome = 'Empate Técnico';
    projectedStage = 'Quartas (Q)';
    tugPoints = 5;
  } else {
    outcome = 'Derrota';
    projectedStage = '1ª Etapa';
    tugPoints = 2;
  }

  const totalScore = Number(
    Math.max(
      0,
      projectScore +
        helpersPoints +
        elevationPoints +
        accelPoints +
        tugPoints -
        inspection.generalPenaltyPts,
    ).toFixed(2),
  );

  return {
    inspection,
    locomotiveMassKg: locoMassKg,
    adhesionMaxN: Number(adhesionMaxN.toFixed(1)),
    motorMaxForceN: Number(motorMaxForceN.toFixed(1)),
    effectiveTractiveN: Number(effectiveTractiveN.toFixed(1)),
    projectScore,
    helpers: {
      stages: helpersStages,
      maxLoadPassedKg,
      projectedRank: helpersRank,
      points: helpersPoints,
    },
    elevation: {
      stages: elevationStages,
      maxAnglePassedDeg,
      projectedRank: elevationRank,
      points: elevationPoints,
    },
    acceleration: {
      distanceM: accelDistanceM,
      bestTimeS,
      peakSpeedKmh,
      peakCurrentA: accelCurrentA,
      projectedRank: accelRank,
      points: accelPoints,
    },
    tugOfWar: {
      ourForceN: Number(effectiveTractiveN.toFixed(1)),
      opponentForceN: Number(oppForceN.toFixed(1)),
      netPullForceN,
      outcome,
      projectedStage,
      points: tugPoints,
    },
    totalScore,
    maxPossibleScore: 50,
  };
}

export interface RegulationComparisonDatum {
  trial: string;
  locoPct: number;
  minPct: number;
  locoDisplay: string;
  minDisplay: string;
  scorePts: number;
  minScorePts: number;
  passedMinimum: boolean;
}

export function buildRegulationBarComparison(
  summary: CompetitionSummary,
  inputs: CompetitionInputs,
): RegulationComparisonDatum[] {
  const wagonEmpty = clamp(inputs.wagonEmptyMassKg, 0.5, 10);
  const helpersPassedTotalKg =
    summary.helpers.maxLoadPassedKg >= 0 ? wagonEmpty + summary.helpers.maxLoadPassedKg : 0;
  const helpersMinTotalKg = wagonEmpty + 3; // Vagão vazio + 1ª carga adicional oficial (+3 kg)

  const accelSpeedMs = 2.5 / Math.max(0.2, summary.acceleration.bestTimeS);
  const accelMinSpeedMs = 2.5 / 4.0; // Referência mínima de 4,0 s nos 2500 mm

  const muMin = 0.18; // Aderência mínima aproximada para rampa 10° (tan 10° ≈ 0,176)

  const items: RegulationComparisonDatum[] = [
    {
      trial: '4.1 Projeto',
      locoPct: Math.round((summary.projectScore / 5.0) * 100),
      minPct: 100,
      locoDisplay: `${summary.projectScore.toFixed(1)} pts`,
      minDisplay: '5,0 pts (mín. defesa)',
      scorePts: Number(summary.projectScore.toFixed(1)),
      minScorePts: 5,
      passedMinimum: summary.projectScore >= 5,
    },
    {
      trial: '4.2 Tração',
      locoPct: Math.round((helpersPassedTotalKg / helpersMinTotalKg) * 100),
      minPct: 100,
      locoDisplay:
        summary.helpers.maxLoadPassedKg >= 0
          ? `+${summary.helpers.maxLoadPassedKg} kg (${helpersPassedTotalKg.toFixed(1)} kg bruto)`
          : '0 kg (não partiu)',
      minDisplay: `+3 kg (${helpersMinTotalKg.toFixed(1)} kg bruto)`,
      scorePts: summary.helpers.points,
      minScorePts: 5,
      passedMinimum: helpersPassedTotalKg >= helpersMinTotalKg,
    },
    {
      trial: '4.3 Rampa',
      locoPct: Math.round((summary.elevation.maxAnglePassedDeg / 5) * 100),
      minPct: 100,
      locoDisplay: `${summary.elevation.maxAnglePassedDeg}°`,
      minDisplay: '5° (1ª etapa obrigatória)',
      scorePts: summary.elevation.points,
      minScorePts: 5,
      passedMinimum: summary.elevation.maxAnglePassedDeg >= 5,
    },
    {
      trial: '4.4 Aceleração',
      locoPct: Math.round((accelSpeedMs / accelMinSpeedMs) * 100),
      minPct: 100,
      locoDisplay: `${summary.acceleration.bestTimeS.toFixed(2)} s (${accelSpeedMs.toFixed(2)} m/s)`,
      minDisplay: '4,00 s (0,63 m/s ref.)',
      scorePts: summary.acceleration.points,
      minScorePts: 5,
      passedMinimum: accelSpeedMs >= accelMinSpeedMs,
    },
    {
      trial: '4.5 Cabo Guerra',
      locoPct: Math.round(
        (summary.tugOfWar.ourForceN / Math.max(1, summary.tugOfWar.opponentForceN)) * 100,
      ),
      minPct: 100,
      locoDisplay: `${summary.tugOfWar.ourForceN.toFixed(1)} N`,
      minDisplay: `${summary.tugOfWar.opponentForceN.toFixed(1)} N (adversário)`,
      scorePts: summary.tugOfWar.points,
      minScorePts: 5,
      passedMinimum: summary.tugOfWar.ourForceN >= summary.tugOfWar.opponentForceN,
    },
    {
      trial: 'Atrito (μ)',
      locoPct: Math.round((inputs.wheelFrictionMu / muMin) * 100),
      minPct: 100,
      locoDisplay: `μ = ${inputs.wheelFrictionMu.toFixed(2)}`,
      minDisplay: `μ = ${muMin.toFixed(2)} (rampa 10°)`,
      scorePts: summary.inspection.passed ? 10 : 0,
      minScorePts: 5,
      passedMinimum: inputs.wheelFrictionMu >= muMin,
    },
  ];

  return items;
}

export interface LiveTrialTelemetry {
  phaseLabel: string;
  cycleDurationS: number;
  cycleTimeS: number;
  progressPct: number;
  distanceM: number;
  targetDistanceM: number;
  speedMs: number;
  speedKmh: number;
  wheelRpm: number;
  motorRpm: number;
  currentA: number;
  tractiveForceN: number;
  requiredForceN: number;
  adhesionLimitN: number;
  pwmPct: number;
  gearRatio: number;
  locoMassKg: number;
  slipping: boolean;
  finished: boolean;
  moveFrac: number;
  wheelSpinRad: number;
}

function trapezoidDisplacement(p: number): { frac: number; velNorm: number; phase: 'accel' | 'cruise' | 'brake' | 'done' } {
  // Trapezóide contínuo em p ∈ [0, 1]: acelera [0..0.30], cruzeiro [0.30..0.88], freia [0.88..1.0]
  // Área total normalizada: 0.5*0.30 + 0.58 + 0.5*0.12 = 0.79
  const AREA = 0.79;
  if (p >= 1) return { frac: 1, velNorm: 0, phase: 'done' };
  if (p <= 0) return { frac: 0, velNorm: 0, phase: 'accel' };
  if (p < 0.3) {
    const area = 0.5 * (p / 0.3) * p;
    return { frac: area / AREA, velNorm: p / 0.3, phase: 'accel' };
  }
  if (p < 0.88) {
    const area = 0.15 + (p - 0.3);
    return { frac: area / AREA, velNorm: 1, phase: 'cruise' };
  }
  const rem = 1 - p;
  const brakeArea = 0.5 * 0.12 - 0.5 * (rem / 0.12) * rem;
  const area = 0.15 + 0.58 + brakeArea;
  return { frac: Math.min(1, area / AREA), velNorm: rem / 0.12, phase: 'brake' };
}

export function computeLiveTrialTelemetry(
  trial: TrialId,
  summary: CompetitionSummary,
  inputs: CompetitionInputs,
  selectedHelpersIdx: number,
  selectedElevIdx: number,
  elapsedS: number,
): LiveTrialTelemetry {
  const g = 9.81;
  const locoMassKg = summary.locomotiveMassKg;
  const gearRatio =
    clamp(inputs.drivetrain.axleSprocketTeeth, 10, 120) /
    clamp(inputs.drivetrain.motorPinionTeeth, 6, 60);
  const wheelDiaM = clamp(inputs.drivetrain.wheelDiameterMm, 30, 150) / 1000;
  const wheelCircumferenceM = Math.PI * wheelDiaM;
  const targetPwm = clamp(inputs.drivetrain.pwmDutyPercent || 100, 20, 100);
  const mu = clamp(inputs.wheelFrictionMu, 0.1, 0.85);
  const maxPerf = calculateDrivetrainPerformance({
    ...inputs.drivetrain,
    pwmDutyPercent: targetPwm,
    totalMassKg: locoMassKg,
  });

  if (trial === 'helpers') {
    const stage = summary.helpers.stages[selectedHelpersIdx] ?? summary.helpers.stages[0];
    const dur = stage.passed ? Math.max(0.85, stage.estimatedTimeS) : 4.2;
    const cycle = Math.max(0, elapsedS) % (dur + 1.4);
    const p = Math.min(1, cycle / dur);

    if (stage.passed) {
      const { frac, velNorm, phase } = trapezoidDisplacement(p);
      const vPeakMs = 2.0 / (dur * 0.79);
      const speedMs = cycle <= dur ? vPeakMs * velNorm : 0;
      const finished = cycle >= dur;
      const wheelRpm = (speedMs * 60) / wheelCircumferenceM;
      const motorRpm = wheelRpm * gearRatio;
      const currentA = finished
        ? 0.6
        : phase === 'accel'
          ? clamp(stage.currentA * (0.85 + 0.35 * velNorm), 1.5, 43)
          : phase === 'cruise'
            ? stage.currentA
            : clamp(stage.currentA * (0.2 + 0.6 * velNorm), 0.8, 43);
      const pwmPct = finished ? 0 : Math.round(targetPwm * (phase === 'accel' ? 0.35 + 0.65 * velNorm : phase === 'brake' ? 0.25 + 0.75 * velNorm : 1));
      const phaseLabel = finished
        ? 'Meta 2,00 m atingida'
        : phase === 'accel'
          ? 'Arrancada progressiva'
          : phase === 'cruise'
            ? `Tração +${stage.loadKg} kg`
            : 'Frenagem na meta';

      return {
        phaseLabel,
        cycleDurationS: dur,
        cycleTimeS: Number(Math.min(dur, cycle).toFixed(2)),
        progressPct: Math.round(frac * 100),
        distanceM: Number((frac * 2.0).toFixed(2)),
        targetDistanceM: 2.0,
        speedMs: Number(speedMs.toFixed(2)),
        speedKmh: Number((speedMs * 3.6).toFixed(2)),
        wheelRpm: Number(wheelRpm.toFixed(0)),
        motorRpm: Number(motorRpm.toFixed(0)),
        currentA: Number(currentA.toFixed(1)),
        tractiveForceN: stage.availableForceN,
        requiredForceN: stage.requiredForceN,
        adhesionLimitN: summary.adhesionMaxN,
        pwmPct,
        gearRatio: Number(gearRatio.toFixed(2)),
        locoMassKg,
        slipping: false,
        finished,
        moveFrac: frac,
        wheelSpinRad: frac * 22,
      };
    }

    // Estágio reprovado: arranca um pouco e patina nas rodas
    const frac = Math.min(0.18, p * 0.35);
    const slipping = cycle > 0.35;
    const speedMs = slipping ? 0.03 : 0.24;
    const wheelRpm = slipping ? clamp(maxPerf.wheelRpm * 0.62, 120, 420) : (speedMs * 60) / wheelCircumferenceM;
    return {
      phaseLabel: slipping ? `Patinação (${stage.limitingFactor})` : 'Tentativa de partida',
      cycleDurationS: dur,
      cycleTimeS: Number(Math.min(dur, cycle).toFixed(2)),
      progressPct: Math.round(frac * 100),
      distanceM: Number((frac * 2.0).toFixed(2)),
      targetDistanceM: 2.0,
      speedMs: Number(speedMs.toFixed(2)),
      speedKmh: Number((speedMs * 3.6).toFixed(2)),
      wheelRpm: Number(wheelRpm.toFixed(0)),
      motorRpm: Number((wheelRpm * gearRatio).toFixed(0)),
      currentA: stage.currentA,
      tractiveForceN: stage.availableForceN,
      requiredForceN: stage.requiredForceN,
      adhesionLimitN: summary.adhesionMaxN,
      pwmPct: targetPwm,
      gearRatio: Number(gearRatio.toFixed(2)),
      locoMassKg,
      slipping,
      finished: false,
      moveFrac: frac,
      wheelSpinRad: cycle * 22,
    };
  }

  if (trial === 'elevation') {
    const stage = summary.elevation.stages[selectedElevIdx] ?? summary.elevation.stages[0];
    const rad = (stage.angleDeg * Math.PI) / 180;
    const adhesionSlopeN = Number((locoMassKg * g * mu * Math.cos(rad)).toFixed(1));
    const dur = stage.passed ? Math.max(0.9, stage.estimatedTimeS) : 4.2;
    const cycle = Math.max(0, elapsedS) % (dur + 1.4);
    const p = Math.min(1, cycle / dur);

    if (stage.passed) {
      const { frac, velNorm, phase } = trapezoidDisplacement(p);
      const vPeakMs = 2.0 / (dur * 0.79);
      const speedMs = cycle <= dur ? vPeakMs * velNorm : 0;
      const finished = cycle >= dur;
      const wheelRpm = (speedMs * 60) / wheelCircumferenceM;
      const currentA = finished
        ? 0.6
        : phase === 'accel'
          ? clamp(stage.currentA * (0.85 + 0.28 * velNorm), 2, 43)
          : phase === 'cruise'
            ? stage.currentA
            : clamp(stage.currentA * 0.45, 1.2, 43);

      return {
        phaseLabel: finished
          ? `Rampa ${stage.angleDeg}° vencida`
          : phase === 'accel'
            ? `Subida inicial (${stage.angleDeg}°)`
            : phase === 'cruise'
              ? `Escalada constante ${stage.angleDeg}°`
              : 'Chegada ao topo',
        cycleDurationS: dur,
        cycleTimeS: Number(Math.min(dur, cycle).toFixed(2)),
        progressPct: Math.round(frac * 100),
        distanceM: Number((frac * 2.0).toFixed(2)),
        targetDistanceM: 2.0,
        speedMs: Number(speedMs.toFixed(2)),
        speedKmh: Number((speedMs * 3.6).toFixed(2)),
        wheelRpm: Number(wheelRpm.toFixed(0)),
        motorRpm: Number((wheelRpm * gearRatio).toFixed(0)),
        currentA: Number(currentA.toFixed(1)),
        tractiveForceN: stage.availableForceN,
        requiredForceN: stage.requiredForceN,
        adhesionLimitN: adhesionSlopeN,
        pwmPct: finished ? 0 : targetPwm,
        gearRatio: Number(gearRatio.toFixed(2)),
        locoMassKg,
        slipping: false,
        finished,
        moveFrac: frac,
        wheelSpinRad: frac * 22,
      };
    }

    const frac = Math.max(0.06, 0.25 * Math.sin(Math.min(Math.PI, p * Math.PI)));
    const slidingBack = p > 0.5 && p < 0.95;
    const speedMs = p >= 0.95 ? 0 : slidingBack ? -0.22 : 0.26 * Math.cos(Math.min(Math.PI / 2, p * Math.PI));
    const wheelRpm = p >= 0.95 ? 0 : clamp(maxPerf.wheelRpm * 0.55, 95, 380);
    return {
      phaseLabel: slidingBack ? `Escorregamento na rampa (${stage.angleDeg}°)` : `Limite de aderência (${stage.angleDeg}°)`,
      cycleDurationS: dur,
      cycleTimeS: Number(Math.min(dur, cycle).toFixed(2)),
      progressPct: Math.round(frac * 100),
      distanceM: Number((frac * 2.0).toFixed(2)),
      targetDistanceM: 2.0,
      speedMs: Number(speedMs.toFixed(2)),
      speedKmh: Number((speedMs * 3.6).toFixed(2)),
      wheelRpm: Number(wheelRpm.toFixed(0)),
      motorRpm: Number((wheelRpm * gearRatio).toFixed(0)),
      currentA: stage.currentA,
      tractiveForceN: stage.availableForceN,
      requiredForceN: stage.requiredForceN,
      adhesionLimitN: adhesionSlopeN,
      pwmPct: targetPwm,
      gearRatio: Number(gearRatio.toFixed(2)),
      locoMassKg,
      slipping: true,
      finished: false,
      moveFrac: frac,
      wheelSpinRad: cycle * 24,
    };
  }

  if (trial === 'acceleration') {
    const bestT = Math.max(0.75, summary.acceleration.bestTimeS);
    const cycle = Math.max(0, elapsedS) % (bestT + 1.5);
    const tRun = Math.min(bestT, cycle);
    const finished = cycle >= bestT;
    const locoRollingN = locoMassKg * g * 0.015;
    const maxAccelMs2 = clamp((summary.effectiveTractiveN - locoRollingN) / locoMassKg, 0.5, g * mu);
    const vMaxMs = Math.max(0.6, maxPerf.linearSpeedMs);

    // Cinemática exata do percurso de 2,50 m
    const tToVmax = vMaxMs / maxAccelMs2;
    const distToVmax = 0.5 * maxAccelMs2 * tToVmax * tToVmax;
    let distM: number;
    let speedMs: number;
    if (finished) {
      distM = 2.5;
      speedMs = 0;
    } else if (distToVmax >= 2.5 || tRun <= tToVmax) {
      distM = Math.min(2.5, 0.5 * maxAccelMs2 * tRun * tRun);
      speedMs = Math.min(vMaxMs, maxAccelMs2 * tRun);
    } else {
      distM = Math.min(2.5, distToVmax + vMaxMs * (tRun - tToVmax));
      speedMs = vMaxMs;
    }

    const frac = clamp(distM / 2.5, 0, 1);
    const wheelRpm = (speedMs * 60) / wheelCircumferenceM;
    const pwmRamp = finished ? 0 : Math.round(targetPwm * clamp(tRun / 0.25, 0.3, 1));
    const currentA = finished
      ? 0.6
      : clamp(summary.acceleration.peakCurrentA * (1.12 - 0.35 * (speedMs / vMaxMs)), 4, 43);

    return {
      phaseLabel: finished
        ? 'Fotocélula cruzada (2,50 m)'
        : tRun < tToVmax
          ? `Aceleração (${maxAccelMs2.toFixed(2)} m/s²)`
          : 'Velocidade máxima na reta',
      cycleDurationS: bestT,
      cycleTimeS: Number(tRun.toFixed(2)),
      progressPct: Math.round(frac * 100),
      distanceM: Number(distM.toFixed(2)),
      targetDistanceM: 2.5,
      speedMs: Number(speedMs.toFixed(2)),
      speedKmh: Number((speedMs * 3.6).toFixed(2)),
      wheelRpm: Number(wheelRpm.toFixed(0)),
      motorRpm: Number((wheelRpm * gearRatio).toFixed(0)),
      currentA: Number(currentA.toFixed(1)),
      tractiveForceN: summary.effectiveTractiveN,
      requiredForceN: Number((locoMassKg * maxAccelMs2 + locoRollingN).toFixed(1)),
      adhesionLimitN: summary.adhesionMaxN,
      pwmPct: pwmRamp,
      gearRatio: Number(gearRatio.toFixed(2)),
      locoMassKg,
      slipping: false,
      finished,
      moveFrac: frac,
      wheelSpinRad: frac * 36,
    };
  }

  // 4.5 Cabo de Guerra (marca de 1,20 m)
  const netF = summary.tugOfWar.netPullForceN;
  const winDir = netF > 0.8 ? -1 : netF < -0.8 ? 1 : 0;
  const dur = 4.2;
  const cycle = Math.max(0, elapsedS) % 6.0;
  const p = Math.min(1, cycle / dur);
  const finished = cycle >= dur;

  const shiftFrac =
    winDir === 0
      ? Math.sin(cycle * 8) * 0.055
      : winDir * p * p + Math.sin(cycle * 14) * (finished ? 0 : 0.018);

  const absPullFrac = clamp(Math.abs(shiftFrac), 0, 1);
  const tugSpeedMs = finished
    ? 0
    : winDir === 0
      ? Math.abs(Math.cos(cycle * 8)) * 0.09
      : clamp((2 * p * 1.2) / dur + Math.sin(cycle * 14) * 0.04, 0.05, 0.85);
  const wheelRpm = finished ? 0 : clamp((tugSpeedMs * 60) / wheelCircumferenceM + 35, 0, 260);
  const drawRatio = clamp(summary.tugOfWar.opponentForceN / Math.max(1, summary.motorMaxForceN), 0.15, 1.0);
  const currentA = finished ? 1.0 : clamp(12 + drawRatio * 26 + Math.abs(Math.sin(cycle * 9)) * 2.5, 8, 42);

  return {
    phaseLabel: finished
      ? `${summary.tugOfWar.outcome} (${summary.tugOfWar.projectedStage})`
      : winDir < 0
        ? 'T-12 tracionando adversária'
        : winDir > 0
          ? 'Adversária ganhando terreno'
          : 'Disputa em equilíbrio',
    cycleDurationS: dur,
    cycleTimeS: Number(Math.min(dur, cycle).toFixed(2)),
    progressPct: Math.round(absPullFrac * 100),
    distanceM: Number((absPullFrac * 1.2).toFixed(2)),
    targetDistanceM: 1.2,
    speedMs: Number(tugSpeedMs.toFixed(2)),
    speedKmh: Number((tugSpeedMs * 3.6).toFixed(2)),
    wheelRpm: Number(wheelRpm.toFixed(0)),
    motorRpm: Number((wheelRpm * gearRatio).toFixed(0)),
    currentA: Number(currentA.toFixed(1)),
    tractiveForceN: summary.tugOfWar.ourForceN,
    requiredForceN: summary.tugOfWar.opponentForceN,
    adhesionLimitN: summary.adhesionMaxN,
    pwmPct: finished ? 0 : targetPwm,
    gearRatio: Number(gearRatio.toFixed(2)),
    locoMassKg,
    slipping: winDir >= 0 && !finished,
    finished,
    moveFrac: shiftFrac,
    wheelSpinRad: shiftFrac * 18,
  };
}


