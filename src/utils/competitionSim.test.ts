import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_COMPETITION_INPUTS,
  evaluateInspection,
  simulateAllTrials,
  buildRegulationBarComparison,
  computeLiveTrialTelemetry,
} from './competitionSim';

test('evaluateInspection aprova locomotiva com bitola 150 mm e dimensões reais (250 × 200 × 180 mm) dentro do regulamento', () => {
  assert.equal(DEFAULT_COMPETITION_INPUTS.inspection.widthMm, 200);
  assert.equal(DEFAULT_COMPETITION_INPUTS.inspection.lengthMm, 250);
  assert.equal(DEFAULT_COMPETITION_INPUTS.inspection.heightMm, 180);
  const res = evaluateInspection(DEFAULT_COMPETITION_INPUTS.inspection);
  assert.equal(res.passed, true);
  assert.equal(res.projectPenaltyPts, 0);
  assert.equal(res.generalPenaltyPts, 0);
});

test('evaluateInspection reprova bitola diferente de 150 mm e calcula penalidade de excesso de peso', () => {
  const res = evaluateInspection({
    ...DEFAULT_COMPETITION_INPUTS.inspection,
    trackGaugeMm: 160,
    massGrams: 8250,
    lateOrReinspectionPenalty: true,
  });
  assert.equal(res.passed, false);
  // +250g -> ceil(2.5)*0.2 = 0.6 pt
  assert.equal(res.projectPenaltyPts, 0.6);
  assert.equal(res.generalPenaltyPts, 3);
});

test('simulateAllTrials calcula pontuação total coerente nas 5 provas do regulamento', () => {
  const summary = simulateAllTrials(DEFAULT_COMPETITION_INPUTS);
  assert.equal(summary.inspection.passed, true);
  assert.equal(summary.helpers.stages.length, 8);
  assert.equal(summary.elevation.stages.length, 5);
  assert.ok(summary.acceleration.bestTimeS > 0.5 && summary.acceleration.bestTimeS < 10);
  assert.ok(summary.totalScore > 15 && summary.totalScore <= 50);
});

test('simulateAllTrials mostra aumento de tração ao aumentar massa aderente até 7800g', () => {
  const light = simulateAllTrials({
    ...DEFAULT_COMPETITION_INPUTS,
    inspection: { ...DEFAULT_COMPETITION_INPUTS.inspection, massGrams: 3500 },
  });
  const heavy = simulateAllTrials({
    ...DEFAULT_COMPETITION_INPUTS,
    inspection: { ...DEFAULT_COMPETITION_INPUTS.inspection, massGrams: 7800 },
  });

  assert.ok(heavy.effectiveTractiveN > light.effectiveTractiveN);
  assert.ok(heavy.tugOfWar.ourForceN > light.tugOfWar.ourForceN);
});

test('buildRegulationBarComparison gera 6 métricas comparativas acima de 100% no padrão oficial', () => {
  const summary = simulateAllTrials(DEFAULT_COMPETITION_INPUTS);
  const bars = buildRegulationBarComparison(summary, DEFAULT_COMPETITION_INPUTS);

  assert.equal(bars.length, 6);
  assert.ok(bars.every((b) => b.minPct === 100));
  assert.ok(bars.every((b) => b.locoPct >= 100 && b.passedMinimum));
});

test('computeLiveTrialTelemetry atualiza velocidade durante a prova e responde à configuração da locomotiva', () => {
  const summaryStd = simulateAllTrials(DEFAULT_COMPETITION_INPUTS);
  const tStart = computeLiveTrialTelemetry('acceleration', summaryStd, DEFAULT_COMPETITION_INPUTS, 0, 0, 0.15);
  const tMid = computeLiveTrialTelemetry('acceleration', summaryStd, DEFAULT_COMPETITION_INPUTS, 0, 0, 1.1);
  const tEnd = computeLiveTrialTelemetry('acceleration', summaryStd, DEFAULT_COMPETITION_INPUTS, 0, 0, summaryStd.acceleration.bestTimeS + 0.1);

  assert.ok(tMid.speedMs > tStart.speedMs);
  assert.ok(tMid.distanceM > tStart.distanceM);
  assert.equal(tEnd.finished, true);
  assert.equal(tEnd.speedMs, 0);

  // Alterar relação de transmissão (coroa 54T) deve reduzir velocidade de pico e aumentar gearRatio
  const highRatioInputs = {
    ...DEFAULT_COMPETITION_INPUTS,
    drivetrain: { ...DEFAULT_COMPETITION_INPUTS.drivetrain, axleSprocketTeeth: 54 },
  };
  const summarySlow = simulateAllTrials(highRatioInputs);
  const tMidSlow = computeLiveTrialTelemetry('helpers', summarySlow, highRatioInputs, 2, 0, 0.65);
  const tMidFast = computeLiveTrialTelemetry('helpers', summaryStd, DEFAULT_COMPETITION_INPUTS, 2, 0, 0.65);

  assert.ok(tMidSlow.gearRatio > tMidFast.gearRatio);
  assert.ok(tMidSlow.speedKmh < tMidFast.speedKmh);
});
