import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DRIVETRAIN_PARAMS,
  calculateChainAndTransferMetrics,
  calculateDrivetrainPerformance,
  buildPwmSweepSeries,
  mapControllerToPwm,
  generateFirmwareCode,
  generateMarkdownReport,
} from './locomotiveMath';

test('calculateDrivetrainPerformance calcula relação, velocidade linear e torque corretamente', () => {
  const result = calculateDrivetrainPerformance({
    ...DEFAULT_DRIVETRAIN_PARAMS,
    motorPinionTeeth: 12,
    axleSprocketTeeth: 36,
    wheelDiameterMm: 69.91,
    motorMaxRpm: 1500,
    pwmDutyPercent: 100,
    motorTorqueNm: 60,
    drivetrainEfficiency: 0.8,
  });

  // Relação 36 / 12 = 3.0
  assert.equal(result.gearRatio, 3);
  // 1500 / 3 = 500 rpm na roda
  assert.equal(result.wheelRpm, 500);
  // Velocidade linear = (500/60) * pi * 0.06991 ≈ 1.830 m/s ≈ 6.59 km/h
  assert.ok(result.linearSpeedMs > 1.82 && result.linearSpeedMs < 1.84);
  assert.ok(result.linearSpeedKmh > 6.55 && result.linearSpeedKmh < 6.62);
  // Torque na roda = 60 * 3 * 0.8 = 144 N.m
  assert.equal(result.wheelTorqueNm, 144);
  assert.ok(result.estimatedCurrentA > 0 && result.estimatedCurrentA < 43);
});

test('DEFAULT_DRIVETRAIN_PARAMS aplica 13T (50mm) -> 18T (75mm) e transferência 4x4 10T -> 11T (40mm)', () => {
  const perf = calculateDrivetrainPerformance({
    ...DEFAULT_DRIVETRAIN_PARAMS,
    pwmDutyPercent: 100,
  });
  const chain = calculateChainAndTransferMetrics({
    ...DEFAULT_DRIVETRAIN_PARAMS,
    pwmDutyPercent: 100,
  });

  // Diâmetro padrão das 4 rodas atualizado para 60 mm
  assert.equal(DEFAULT_DRIVETRAIN_PARAMS.wheelDiameterMm, 60);
  // Estágio 1: 18 / 13 ≈ 1.3846
  assert.ok(Math.abs(perf.gearRatio - 18 / 13) < 1e-6);
  // 1500 / (18/13) = 1083.33 rpm atrás -> dianteira 10/11 = 984.85 rpm
  assert.ok(Math.abs(perf.wheelRpm - 1083.333) < 0.05);
  assert.ok(Math.abs(perf.frontWheelRpm - 984.848) < 0.05);
  // Velocidade a 100% PWM com roda Ø 60 mm ≈ 12.25 km/h e força trativa teórica ≈ 2271 N
  assert.ok(perf.linearSpeedKmh > 12.2 && perf.linearSpeedKmh < 12.3);
  assert.ok(perf.tractiveForceN > 2265 && perf.tractiveForceN < 2275);

  // Comprimentos de corrente: L1 (C1=105 mm -> 407.8 mm, C1=108 mm -> 413.8 mm) e L2 (C2=210 mm -> 545.7 mm)
  assert.ok(Math.abs(chain.chain1LengthFlatMm - 407.84) < 0.15);
  assert.ok(Math.abs(chain.chain1LengthCradleMm - 413.80) < 0.15);
  assert.ok(Math.abs(chain.chain2LengthMm - 545.66) < 0.15);
  assert.ok(Math.abs(chain.gearRatioStage1Diameter - 1.5) < 1e-6);
  assert.ok(Math.abs(chain.transferRatioStage2Teeth - 1.1) < 1e-6);
});

test('calculateDrivetrainPerformance retorna zero de velocidade e alerta nominal quando PWM é 0%', () => {
  const result = calculateDrivetrainPerformance({
    ...DEFAULT_DRIVETRAIN_PARAMS,
    pwmDutyPercent: 0,
  });

  assert.equal(result.wheelRpm, 0);
  assert.equal(result.linearSpeedMs, 0);
  assert.equal(result.mechanicalPowerW, 0);
  assert.equal(result.currentWarningLevel, 'nominal');
});

test('buildPwmSweepSeries retorna 11 pontos crescentes de 0% a 100%', () => {
  const series = buildPwmSweepSeries(DEFAULT_DRIVETRAIN_PARAMS);
  assert.equal(series.length, 11);
  assert.equal(series[0].pwm, 0);
  assert.equal(series[10].pwm, 100);
  assert.ok(series[10].speedKmh > series[5].speedKmh);
});

test('mapControllerToPwm respeita failsafe Bluetooth e parada de emergência', () => {
  const disconnected = mapControllerToPwm({
    r2Trigger: 255,
    l2Trigger: 0,
    deadzone: 15,
    speedLimitHalf: false,
    emergencyStop: false,
    bluetoothConnected: false,
  });
  assert.equal(disconnected.direction, 'stop');
  assert.equal(disconnected.rEnable, false);
  assert.equal(disconnected.rpwm, 0);

  const eStop = mapControllerToPwm({
    r2Trigger: 255,
    l2Trigger: 0,
    deadzone: 15,
    speedLimitHalf: false,
    emergencyStop: true,
    bluetoothConnected: true,
  });
  assert.equal(eStop.direction, 'brake');
  assert.equal(eStop.rEnable, true);
  assert.equal(eStop.rpwm, 0);
});

test('mapControllerToPwm mapeia R2, L2, modo 50% e conflito simultâneo', () => {
  const forwardFull = mapControllerToPwm({
    r2Trigger: 255,
    l2Trigger: 0,
    deadzone: 15,
    speedLimitHalf: false,
    emergencyStop: false,
    bluetoothConnected: true,
  });
  assert.equal(forwardFull.direction, 'forward');
  assert.equal(forwardFull.rpwm, 255);
  assert.equal(forwardFull.lpwm, 0);

  const reverseHalf = mapControllerToPwm({
    r2Trigger: 0,
    l2Trigger: 255,
    deadzone: 15,
    speedLimitHalf: true,
    emergencyStop: false,
    bluetoothConnected: true,
  });
  assert.equal(reverseHalf.direction, 'reverse');
  assert.equal(reverseHalf.lpwm, 128);
  assert.equal(reverseHalf.rpwm, 0);

  const conflict = mapControllerToPwm({
    r2Trigger: 180,
    l2Trigger: 180,
    deadzone: 15,
    speedLimitHalf: false,
    emergencyStop: false,
    bluetoothConnected: true,
  });
  assert.equal(conflict.direction, 'brake');
  assert.equal(conflict.rpwm, 0);
  assert.equal(conflict.lpwm, 0);
});

test('generateFirmwareCode injeta MAC, frequência PWM e timeout configurados', () => {
  const code = generateFirmwareCode({
    ps4MacAddress: 'AA:BB:CC:DD:EE:FF',
    pwmFrequencyHz: 20000,
    deadzone: 18,
    slewStepPerCycle: 10,
    failsafeTimeoutMs: 350,
  });

  assert.match(code, /AA:BB:CC:DD:EE:FF/);
  assert.match(code, /PWM_FREQ_HZ = 20000/);
  assert.match(code, /TRIGGER_DEADZONE\s+= 18/);
  assert.match(code, /FAILSAFE_MS\s+= 350/);
});

import { DEFAULT_COMPETITION_INPUTS, simulateAllTrials } from './competitionSim';

test('generateMarkdownReport inclui dimensões do modelo real e especificações ALOBRAX', () => {
  const md = generateMarkdownReport(DEFAULT_DRIVETRAIN_PARAMS);
  assert.match(md, /250 × 200 × 180 mm/);
  assert.match(md, /150 mm/);
  assert.match(md, /60\.00 mm/);
  assert.match(md, /BTS7960B|BTS7960/);
  assert.match(md, /ALOBRAX/);

  const summary = simulateAllTrials(DEFAULT_COMPETITION_INPUTS);
  const fullMd = generateMarkdownReport(DEFAULT_DRIVETRAIN_PARAMS, summary);
  assert.match(fullMd, /Regulamento Cavalos de Ferro 2026/);
  assert.match(fullMd, /engate traseiro/);
  assert.match(fullMd, /MDF Finger-Joint/);
  assert.match(fullMd, /13T/);
  assert.match(fullMd, /18T/);
  assert.match(fullMd, /10T/);
  assert.match(fullMd, /11T/);
  assert.match(fullMd, /Corrente 1/);
  assert.match(fullMd, /Corrente 2/);
});
