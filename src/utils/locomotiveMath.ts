export interface DrivetrainParams {
  motorPinionTeeth: number;
  axleSprocketTeeth: number;
  motorGearDiameterMm?: number; // Engrenagem motora no motor (padrão 50 mm / 5 cm)
  axleGearDiameterMm?: number; // Engrenagem receptora no eixo traseiro (padrão 75 mm / 7,5 cm)
  transferRearTeeth?: number; // Engrenagem 4x4 no eixo traseiro (padrão 10T)
  transferRearDiameterMm?: number; // Diâmetro engrenagem transferência traseira (padrão 40 mm / 4 cm)
  transferFrontTeeth?: number; // Engrenagem 4x4 no eixo dianteiro (padrão 11T)
  transferFrontDiameterMm?: number; // Diâmetro engrenagem transferência dianteira (padrão 40 mm / 4 cm)
  motorCenterDistanceMm?: number; // Distância entre centros motor <-> eixo traseiro (padrão 108 mm)
  wheelbaseMm?: number; // Entre-eixos traseiro <-> dianteiro (padrão 210 mm)
  wheelDiameterMm: number;
  trackGaugeMm: number;
  motorTorqueNm: number;
  motorMaxRpm: number;
  pwmDutyPercent: number;
  totalMassKg: number;
  drivetrainEfficiency: number;
  batteryVoltageV: number;
  batteryCapacityAh: number;
}

export interface ChainTransferMetrics {
  gearRatioStage1Teeth: number; // Zc / Zp (18/13 = 1.385)
  gearRatioStage1Diameter: number; // D2 / D1 (75/50 = 1.500)
  transferRatioStage2Teeth: number; // Zf / Zr (11/10 = 1.100)
  frontToRearSpeedFactor: number; // Zr / Zf (10/11 = 0.9091)
  axleSpeedMismatchPct: number; // Diferença percentual entre eixo dianteiro e traseiro (%)
  rearWheelRpm: number;
  frontWheelRpm: number;
  chain1LengthFlatMm: number; // Em C1 = 105 mm (plano horizontal)
  chain1LengthCradleMm: number; // Em C1 = 108 mm (berço elevado 25 mm)
  chain2LengthMm: number; // Em C2 = 210 mm (entre-eixos)
  chain1CenterMm: number;
  chain2CenterMm: number;
}

export interface DrivetrainResult {
  gearRatio: number;
  wheelRpm: number;
  frontWheelRpm: number;
  transferRatio: number;
  chain1LengthMm: number;
  chain2LengthMm: number;
  linearSpeedMs: number;
  linearSpeedKmh: number;
  wheelTorqueNm: number;
  tractiveForceN: number;
  maxAccelerationMs2: number;
  mechanicalPowerW: number;
  electricalPowerW: number;
  estimatedCurrentA: number;
  bts7960UtilizationPct: number;
  estimatedAutonomyMin: number;
  currentWarningLevel: 'nominal' | 'attention' | 'critical';
}

export interface ControllerInput {
  r2Trigger: number; // 0..255
  l2Trigger: number; // 0..255
  deadzone: number; // 0..60
  speedLimitHalf: boolean;
  emergencyStop: boolean;
  bluetoothConnected: boolean;
}

export interface PwmOutputState {
  direction: 'forward' | 'reverse' | 'stop' | 'brake';
  rpwm: number; // 0..255
  lpwm: number; // 0..255
  rEnable: boolean;
  lEnable: boolean;
  effectiveDutyPct: number;
  statusLabel: string;
}

export interface FirmwareConfig {
  ps4MacAddress: string;
  pwmFrequencyHz: number;
  deadzone: number;
  slewStepPerCycle: number;
  failsafeTimeoutMs: number;
}

export const DEFAULT_DRIVETRAIN_PARAMS: DrivetrainParams = {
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
  wheelDiameterMm: 60,
  trackGaugeMm: 150,
  motorTorqueNm: 60, // limite inferior nominal de parafusadeira 60-100 N.m (com caixa planetaria)
  motorMaxRpm: 1500,
  pwmDutyPercent: 60,
  totalMassKg: 8.5,
  drivetrainEfficiency: 0.82,
  batteryVoltageV: 12.0,
  batteryCapacityAh: 2.0,
};

export function clamp(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.min(max, Math.max(min, val));
}

/**
 * Calcula o comprimento de corrente aberta L entre duas engrenagens de diâmetros D1 e D2 separadas por centro C.
 */
export function calculateOpenChainLengthMm(
  centerDistanceMm: number,
  diameter1Mm: number,
  diameter2Mm: number,
): number {
  const c = Math.max(20, centerDistanceMm);
  const d1 = Math.max(10, diameter1Mm);
  const d2 = Math.max(10, diameter2Mm);
  return 2 * c + (Math.PI * (d1 + d2)) / 2 + Math.pow(d2 - d1, 2) / (4 * c);
}

/**
 * Calcula métricas dos 2 estágios de engrenagens (Estágio 1 motor->eixo traseiro e Estágio 2 transferência 4x4)
 * e os comprimentos exatos da Corrente 1 e da Corrente 2.
 */
export function calculateChainAndTransferMetrics(raw: DrivetrainParams): ChainTransferMetrics {
  const zp = clamp(raw.motorPinionTeeth, 6, 40);
  const zc = clamp(raw.axleSprocketTeeth, 12, 80);
  const d1 = clamp(raw.motorGearDiameterMm ?? 50, 15, 160);
  const d2 = clamp(raw.axleGearDiameterMm ?? 75, 20, 200);
  const ztRear = clamp(raw.transferRearTeeth ?? 10, 6, 40);
  const d3 = clamp(raw.transferRearDiameterMm ?? 40, 15, 140);
  const ztFront = clamp(raw.transferFrontTeeth ?? 11, 6, 40);
  const d4 = clamp(raw.transferFrontDiameterMm ?? 40, 15, 140);
  const c1Cradle = clamp(raw.motorCenterDistanceMm ?? 108, 40, 220);
  const c2Wheelbase = clamp(raw.wheelbaseMm ?? 210, 100, 320);

  const motorMaxRpm = clamp(raw.motorMaxRpm, 100, 3000);
  const pwmPct = clamp(raw.pwmDutyPercent, 0, 100);

  const gearRatioStage1Teeth = zc / zp;
  const gearRatioStage1Diameter = d2 / d1;
  const transferRatioStage2Teeth = ztFront / ztRear;
  const frontToRearSpeedFactor = ztRear / ztFront;
  const axleSpeedMismatchPct = Math.abs(1 - frontToRearSpeedFactor) * 100;

  const rearWheelRpm = (motorMaxRpm * (pwmPct / 100)) / gearRatioStage1Teeth;
  const frontWheelRpm = rearWheelRpm * frontToRearSpeedFactor;

  const chain1LengthFlatMm = calculateOpenChainLengthMm(105, d1, d2);
  const chain1LengthCradleMm = calculateOpenChainLengthMm(c1Cradle, d1, d2);
  const chain2LengthMm = calculateOpenChainLengthMm(c2Wheelbase, d3, d4);

  return {
    gearRatioStage1Teeth,
    gearRatioStage1Diameter,
    transferRatioStage2Teeth,
    frontToRearSpeedFactor,
    axleSpeedMismatchPct,
    rearWheelRpm,
    frontWheelRpm,
    chain1LengthFlatMm,
    chain1LengthCradleMm,
    chain2LengthMm,
    chain1CenterMm: c1Cradle,
    chain2CenterMm: c2Wheelbase,
  };
}

/**
 * Calcula desempenho dinâmico, tração, corrente no driver BTS7960 e autonomia da bateria 12V 2.0Ah.
 */
export function calculateDrivetrainPerformance(raw: DrivetrainParams): DrivetrainResult {
  const motorPinion = clamp(raw.motorPinionTeeth, 6, 40);
  const axleSprocket = clamp(raw.axleSprocketTeeth, 12, 80);
  const wheelDiaMm = clamp(raw.wheelDiameterMm, 30, 150);
  const motorTorqueNm = clamp(raw.motorTorqueNm, 1, 120);
  const motorMaxRpm = clamp(raw.motorMaxRpm, 100, 3000);
  const pwmPct = clamp(raw.pwmDutyPercent, 0, 100);
  const massKg = clamp(raw.totalMassKg, 1, 200);
  const eta = clamp(raw.drivetrainEfficiency, 0.3, 0.98);
  const voltage = clamp(raw.batteryVoltageV, 9, 24);
  const capacityAh = clamp(raw.batteryCapacityAh, 0.5, 20);

  const chainMetrics = calculateChainAndTransferMetrics(raw);
  const gearRatio = axleSprocket / motorPinion;
  const effectiveMotorRpm = motorMaxRpm * (pwmPct / 100);
  const wheelRpm = effectiveMotorRpm / gearRatio;
  const frontWheelRpm = chainMetrics.frontWheelRpm;

  const wheelRadiusM = wheelDiaMm / 1000 / 2;
  const wheelCircumferenceM = Math.PI * (wheelDiaMm / 1000);
  const linearSpeedMs = (wheelRpm / 60) * wheelCircumferenceM;
  const linearSpeedKmh = linearSpeedMs * 3.6;

  // Torque disponível no eixo motriz considerando relação de corrente e eficiência mecânica
  const wheelTorqueNm = motorTorqueNm * gearRatio * eta;
  const tractiveForceN = wheelTorqueNm / wheelRadiusM;

  // Força resistiva de rolamento em trilho (~0.015 * m * g) + aceleração líquida teórica (limitada por aderência aço/PLA ~0.22)
  const adhesionLimitN = massKg * 9.81 * 0.22;
  const usableTractiveN = Math.min(tractiveForceN, adhesionLimitN);
  const rollingResistanceN = massKg * 9.81 * 0.015;
  const netForceN = Math.max(0, usableTractiveN - rollingResistanceN);
  const maxAccelerationMs2 = netForceN / massKg;

  // Potência mecânica em cruzeiro nominal (estimada sobre carga útil de rolamento + rampa leve 2%)
  const cruiseDragN = massKg * 9.81 * (0.015 + 0.02);
  const cruisePowerW = cruiseDragN * linearSpeedMs;
  // Parcela ativa do motor (15% de carga contínua média + perdas no vazio ~24W proporcionais ao PWM)
  const noLoadPowerW = (pwmPct > 0 ? 18 : 0) + 22 * (pwmPct / 100);
  const mechanicalPowerW = pwmPct === 0 ? 0 : cruisePowerW + noLoadPowerW * eta;
  const electricalPowerW = pwmPct === 0 ? 1.2 : mechanicalPowerW / (eta * 0.78);
  const estimatedCurrentA = electricalPowerW / voltage;

  const bts7960MaxA = 43.0;
  const bts7960UtilizationPct = (estimatedCurrentA / bts7960MaxA) * 100;

  // Autonomia considerando 85% de capacidade utilizável da bateria Li-Ion 12V 2.0Ah
  const usableAh = capacityAh * 0.85;
  const estimatedAutonomyMin = estimatedCurrentA > 0.05 ? (usableAh / estimatedCurrentA) * 60 : 999;

  let currentWarningLevel: 'nominal' | 'attention' | 'critical' = 'nominal';
  if (estimatedCurrentA >= 35) {
    currentWarningLevel = 'critical';
  } else if (estimatedCurrentA >= 24) {
    currentWarningLevel = 'attention';
  }

  return {
    gearRatio,
    wheelRpm,
    frontWheelRpm,
    transferRatio: chainMetrics.transferRatioStage2Teeth,
    chain1LengthMm: chainMetrics.chain1LengthCradleMm,
    chain2LengthMm: chainMetrics.chain2LengthMm,
    linearSpeedMs,
    linearSpeedKmh,
    wheelTorqueNm,
    tractiveForceN,
    maxAccelerationMs2,
    mechanicalPowerW,
    electricalPowerW,
    estimatedCurrentA,
    bts7960UtilizationPct,
    estimatedAutonomyMin,
    currentWarningLevel,
  };
}

/**
 * Gera curva de desempenho ao longo do ciclo PWM (10% a 100%) para plotagem SVG.
 */
export function buildPwmSweepSeries(params: DrivetrainParams): Array<{
  pwm: number;
  speedKmh: number;
  currentA: number;
}> {
  const steps = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  return steps.map((pwm) => {
    const res = calculateDrivetrainPerformance({ ...params, pwmDutyPercent: pwm });
    return {
      pwm,
      speedKmh: Number(res.linearSpeedKmh.toFixed(2)),
      currentA: Number(res.estimatedCurrentA.toFixed(2)),
    };
  });
}

/**
 * Converte leituras do controle DualShock 4 em sinais PWM para a ponte H BTS7960.
 */
export function mapControllerToPwm(input: ControllerInput): PwmOutputState {
  if (!input.bluetoothConnected) {
    return {
      direction: 'stop',
      rpwm: 0,
      lpwm: 0,
      rEnable: false,
      lEnable: false,
      effectiveDutyPct: 0,
      statusLabel: 'Failsafe Bluetooth: controle desconectado',
    };
  }

  if (input.emergencyStop) {
    return {
      direction: 'brake',
      rpwm: 0,
      lpwm: 0,
      rEnable: true,
      lEnable: true,
      effectiveDutyPct: 0,
      statusLabel: 'Parada de emergência ativa (freio dinâmico)',
    };
  }

  const dz = clamp(input.deadzone, 0, 80);
  const r2 = input.r2Trigger > dz ? clamp(input.r2Trigger, 0, 255) : 0;
  const l2 = input.l2Trigger > dz ? clamp(input.l2Trigger, 0, 255) : 0;

  // Bloqueia comando ambíguo se ambos os gatilhos forem pressionados simultaneamente
  if (r2 > 0 && l2 > 0) {
    return {
      direction: 'brake',
      rpwm: 0,
      lpwm: 0,
      rEnable: true,
      lEnable: true,
      effectiveDutyPct: 0,
      statusLabel: 'Proteção anti-reversão: R2 e L2 acionados juntos',
    };
  }

  const maxScale = input.speedLimitHalf ? 0.5 : 1.0;

  if (r2 > 0) {
    const scaled = Math.round(((r2 - dz) / (255 - dz)) * 255 * maxScale);
    const pwm = clamp(scaled, 0, 255);
    return {
      direction: 'forward',
      rpwm: pwm,
      lpwm: 0,
      rEnable: true,
      lEnable: true,
      effectiveDutyPct: Math.round((pwm / 255) * 100),
      statusLabel: input.speedLimitHalf
        ? 'Tração à frente (modo manobra 50%)'
        : 'Tração à frente',
    };
  }

  if (l2 > 0) {
    const scaled = Math.round(((l2 - dz) / (255 - dz)) * 255 * maxScale);
    const pwm = clamp(scaled, 0, 255);
    return {
      direction: 'reverse',
      rpwm: 0,
      lpwm: pwm,
      rEnable: true,
      lEnable: true,
      effectiveDutyPct: Math.round((pwm / 255) * 100),
      statusLabel: input.speedLimitHalf
        ? 'Marcha à ré (modo manobra 50%)'
        : 'Marcha à ré',
    };
  }

  return {
    direction: 'stop',
    rpwm: 0,
    lpwm: 0,
    rEnable: true,
    lEnable: true,
    effectiveDutyPct: 0,
    statusLabel: 'Ponto morto (aguardando gatilho R2 ou L2)',
  };
}

/**
 * Gera o código-fonte completo em C++ (Arduino/ESP32) com as constantes configuradas pelo usuário.
 */
export function generateFirmwareCode(config: FirmwareConfig): string {
  const mac = config.ps4MacAddress.trim() || '1A:2B:3C:4D:5E:6F';
  const freq = clamp(config.pwmFrequencyHz, 5000, 25000);
  const deadzone = clamp(config.deadzone, 5, 60);
  const slew = clamp(config.slewStepPerCycle, 1, 25);
  const timeout = clamp(config.failsafeTimeoutMs, 100, 2000);

  return `/*
 * Locomotiva T-12 — Firmware de Controle Bluetooth DualShock 4 + BTS7960
 * Placa: DOIT ESP32 DEVKIT V1 (30 pinos, ESP32-WROOM-32)
 * Driver: Ponte H BTS7960B 43A | Motor: Parafusadeira ALOBRAX 12V
 * Biblioteca necessária: PS4Controller (aed3/PS4-esp32)
 */

#include <PS4Controller.h>

// Mapeamento de pinos GPIO — ESP32 DOIT 30 Pinos <-> BTS7960
constexpr int PIN_RPWM   = 25; // PWM sentido Frente
constexpr int PIN_LPWM   = 26; // PWM sentido Ré
constexpr int PIN_R_EN   = 27; // Habilita meia-ponte direita
constexpr int PIN_L_EN   = 14; // Habilita meia-ponte esquerda
constexpr int PIN_R_IS   = 34; // Sensor de corrente direita (via divisor 5V->3.3V)
constexpr int PIN_L_IS   = 35; // Sensor de corrente esquerda (via divisor 5V->3.3V)
constexpr int PIN_LED    = 2;  // LED onboard de status Bluetooth

// Configuração PWM (LEDC ESP32 Core v3.x / compatível v2.x)
constexpr uint32_t PWM_FREQ_HZ = ${freq};
constexpr uint8_t  PWM_RES_BITS = 8; // 0..255
constexpr int      CH_RPWM = 0;
constexpr int      CH_LPWM = 1;

// Parâmetros de Segurança e Dirigibilidade
const char*        PS4_MAC_ADDR       = "${mac}";
constexpr int      TRIGGER_DEADZONE   = ${deadzone};
constexpr int      SLEW_STEP_PER_LOOP = ${slew};
constexpr uint32_t FAILSAFE_MS        = ${timeout};

int currentPwmSigned = 0; // -255 (Ré) a +255 (Frente)
bool halfSpeedMode   = false;
bool emergencyBrake  = false;
uint32_t lastPacketMs = 0;
bool prevSquareState  = false;
bool prevCircleState  = false;

void applyHBridgeOutput(int signedPwm, bool enableDrivers) {
  digitalWrite(PIN_R_EN, enableDrivers ? HIGH : LOW);
  digitalWrite(PIN_L_EN, enableDrivers ? HIGH : LOW);

  if (!enableDrivers || signedPwm == 0) {
    ledcWrite(PIN_RPWM, 0);
    ledcWrite(PIN_LPWM, 0);
    return;
  }

  if (signedPwm > 0) {
    ledcWrite(PIN_LPWM, 0);
    ledcWrite(PIN_RPWM, constrain(signedPwm, 0, 255));
  } else {
    ledcWrite(PIN_RPWM, 0);
    ledcWrite(PIN_LPWM, constrain(-signedPwm, 0, 255));
  }
}

void setup() {
  Serial.begin(115200);

  pinMode(PIN_R_EN, OUTPUT);
  pinMode(PIN_L_EN, OUTPUT);
  pinMode(PIN_LED, OUTPUT);
  pinMode(PIN_R_IS, INPUT);
  pinMode(PIN_L_IS, INPUT);

  digitalWrite(PIN_R_EN, LOW);
  digitalWrite(PIN_L_EN, LOW);

  // Configuração compatível com Arduino-ESP32 v3.x (ledcAttach)
  ledcAttach(PIN_RPWM, PWM_FREQ_HZ, PWM_RES_BITS);
  ledcAttach(PIN_LPWM, PWM_FREQ_HZ, PWM_RES_BITS);
  applyHBridgeOutput(0, false);

  PS4.begin(PS4_MAC_ADDR);
  Serial.println("Aguardando pareamento DualShock 4...");
}

void loop() {
  const uint32_t now = millis();

  if (!PS4.isConnected()) {
    digitalWrite(PIN_LED, (now / 300) % 2); // Pisca aguardando controle
    if (now - lastPacketMs > FAILSAFE_MS) {
      currentPwmSigned = 0;
      applyHBridgeOutput(0, false); // Desliga ponte H por failsafe
    }
    delay(15);
    return;
  }

  lastPacketMs = now;
  digitalWrite(PIN_LED, HIGH);

  // Alterna Modo Manobra (50% potência) com botão Quadrado
  bool sq = PS4.Square();
  if (sq && !prevSquareState) {
    halfSpeedMode = !halfSpeedMode;
    PS4.setLed(halfSpeedMode ? 245 : 29, halfSpeedMode ? 158 : 78, halfSpeedMode ? 11 : 216);
    PS4.sendToController();
  }
  prevSquareState = sq;

  // Alterna Parada de Emergência com botão Círculo
  bool ci = PS4.Circle();
  if (ci && !prevCircleState) {
    emergencyBrake = !emergencyBrake;
    if (emergencyBrake) {
      currentPwmSigned = 0;
      applyHBridgeOutput(0, true); // Mantém EN alto e PWM=0 para frenagem dinâmica
    }
  }
  prevCircleState = ci;

  if (emergencyBrake) {
    delay(15);
    return;
  }

  int r2 = PS4.R2Value(); // 0..255
  int l2 = PS4.L2Value(); // 0..255

  int targetPwm = 0;
  if (r2 > TRIGGER_DEADZONE && l2 <= TRIGGER_DEADZONE) {
    targetPwm = map(r2, TRIGGER_DEADZONE, 255, 0, halfSpeedMode ? 127 : 255);
  } else if (l2 > TRIGGER_DEADZONE && r2 <= TRIGGER_DEADZONE) {
    targetPwm = -map(l2, TRIGGER_DEADZONE, 255, 0, halfSpeedMode ? 127 : 255);
  } else {
    targetPwm = 0;
  }

  // Proteção anti-reversão instantânea: força passagem suave por zero
  if ((currentPwmSigned > 0 && targetPwm < 0) || (currentPwmSigned < 0 && targetPwm > 0)) {
    targetPwm = 0;
  }

  // Rampa de aceleração/desaceleração (Slew-Rate Limiter)
  if (currentPwmSigned < targetPwm) {
    currentPwmSigned = min(targetPwm, currentPwmSigned + SLEW_STEP_PER_LOOP);
  } else if (currentPwmSigned > targetPwm) {
    currentPwmSigned = max(targetPwm, currentPwmSigned - SLEW_STEP_PER_LOOP);
  }

  applyHBridgeOutput(currentPwmSigned, true);
  delay(15); // Ciclo de controle ~66 Hz
}
`;
}

import type { CompetitionSummary } from './competitionSim';

/**
 * Gera um relatório técnico completo em Markdown pronto para exportação de acordo com o Regulamento 2026.
 */
export function generateMarkdownReport(
  params: DrivetrainParams,
  compSummary?: CompetitionSummary,
): string {
  const perf = calculateDrivetrainPerformance(params);
  const chainMetrics = calculateChainAndTransferMetrics(params);
  const d1 = params.motorGearDiameterMm ?? 50;
  const d2 = params.axleGearDiameterMm ?? 75;
  const ztRear = params.transferRearTeeth ?? 10;
  const d3 = params.transferRearDiameterMm ?? 40;
  const ztFront = params.transferFrontTeeth ?? 11;
  const d4 = params.transferFrontDiameterMm ?? 40;

  const compSection = compSummary
    ? `
## 5. Simulações de Engenharia e Desempenho por Prova (Regulamento Cavalos de Ferro 2026)
- **Inspeção Técnica (Item 3)**: ${compSummary.inspection.passed ? 'APROVADA' : 'COM PENDÊNCIA'} — Bitola ${params.trackGaugeMm} mm | Massa ${Math.round(compSummary.locomotiveMassKg * 1000)} g (≤ 8000 g) | Sem peças soltas / bateria embarcada.
- **4.1 Projeto**: ${compSummary.projectScore.toFixed(1)} / 10 pts (penalidade dimensional: -${compSummary.inspection.projectPenaltyPts.toFixed(1)}).
- **4.2 Tração "Helpers" (engate traseiro a 108 mm, 2,0 m)**: Carga máxima superada **+${compSummary.helpers.maxLoadPassedKg} kg** → ${compSummary.helpers.points} pts (${compSummary.helpers.projectedRank}º prev.). Força no vagão +20 kg: ~${compSummary.helpers.stages[compSummary.helpers.stages.length - 1]?.requiredForceN ?? 15.6} N exigidos; disponível efetiva ${compSummary.effectiveTractiveN} N.
- **4.3 Elevação em Rampa (2,0 m)**: Inclinação máxima superada **${compSummary.elevation.maxAnglePassedDeg}°** → ${compSummary.elevation.points} pts (${compSummary.elevation.projectedRank}º prev.).
- **4.4 Aceleração (2500 mm)**: Melhor tempo simulado **${compSummary.acceleration.bestTimeS.toFixed(2)} s** a ${compSummary.acceleration.peakSpeedKmh.toFixed(1)} km/h → ${compSummary.acceleration.points} pts (${compSummary.acceleration.projectedRank}º prev.).
- **4.5 Cabo de Guerra (3,00 m / marca 1,2 m)**: Força útil ${compSummary.tugOfWar.ourForceN} N vs adversária ${compSummary.tugOfWar.opponentForceN} N → ${compSummary.tugOfWar.outcome} (${compSummary.tugOfWar.points} pts).
- **Pontuação Total Projetada (Ficha 2)**: **${compSummary.totalScore.toFixed(1)} / ${compSummary.maxPossibleScore} pts**.
`
    : '';

  return `# Relatório Técnico Estruturado — Locomotiva T-12 (Regulamento Cavalos de Ferro 2026)

## 1. Sumário Executivo do Projeto
Projeto eletromecânico de locomotiva em escala controlada remotamente via Bluetooth para o Desafio Cavalos de Ferro 2026 (UFSC Joinville — Bloco U), utilizando carenagem reduzida impressa em 3D PETG Preto (dimensões do modelo real: **250 × 200 × 180 mm** — Comprimento 250 mm × Largura 200 mm × Altura 180 mm, dentro do limite máximo de 360 × 220 × 330 mm), bitola oficial de ${params.trackGaugeMm} mm entre centros das rodas (pista Ø ${params.wheelDiameterMm.toFixed(2)} mm), engate traseiro a 108 mm e tração baseada em motor de parafusadeira sem fio ALOBRAX 12V com transmissão por correntes em 2 estágios (${params.motorPinionTeeth}T Ø ${d1} mm → ${params.axleSprocketTeeth}T Ø ${d2} mm; e transferência 4×4 ${ztRear}T Ø ${d3} mm → ${ztFront}T Ø ${d4} mm), driver Ponte H BTS7960 (43 A), microcontrolador DOIT ESP32 DevKit V1 (30 pinos) e controle PlayStation 4 (DualShock 4).

## 2. Diagrama de Blocos do Hardware (ESP32, BTS7960, Bateria)
- **Bloco de Energia**: Bateria Li-Ion 12V 2,0 Ah embarcada (conforme Item 3.h, sem fonte externa) → Chave Geral 30A + Fusível 35A → Barramento 12V.
- **Bloco de Regulação Lógica**: Conversor Buck DC-DC 12V → 5,0V (3A) com capacitor 470 µF alimentando o ESP32 (VIN) e buffer lógico do BTS7960 (VCC).
- **Bloco de Controle Sem Fio**: Controle PlayStation 4 (DualShock 4) ↔ Bluetooth Clássico ↔ DOIT ESP32 DevKit V1 (30 pinos, ESP32-WROOM-32).
- **Bloco de Potência e Atuação**: ESP32 (GPIO 25 RPWM, GPIO 26 LPWM, GPIO 27 R_EN, GPIO 14 L_EN) → Módulo Ponte H BTS7960 43A → Motor ALOBRAX 12V + Corrente 1 (${chainMetrics.chain1LengthFlatMm.toFixed(1)}–${chainMetrics.chain1LengthCradleMm.toFixed(1)} mm) e Corrente 2 (${chainMetrics.chain2LengthMm.toFixed(1)} mm).

## 3. Tabela de Especificações Técnicas do Motor, Engrenagens e Correntes
- **Motor (Parafusadeira ALOBRAX Li-Ion)**: Torque nominal 60–100 N·m | Velocidade 1–1500 r/min | Impacto 0–3000 RPM (travar sem impacto) | Mandril 10 mm.
- **Bateria (ALOBRAX 12VF)**: Tensão nominal 12 V (12VF Max) | Capacidade 2,0 Ah | Energia nominal 24,0 Wh | Química Íon-Lítio.
- **Estágio 1 — Corrente 1 (Motor → Eixo Traseiro)**: Pinhão ${params.motorPinionTeeth}T (Ø ${d1} mm) → Coroa ${params.axleSprocketTeeth}T (Ø ${d2} mm) | Redução cinemática ${perf.gearRatio.toFixed(2)}:1 | Comprimento L1 = **${chainMetrics.chain1LengthCradleMm.toFixed(1)} mm** (em C1=${chainMetrics.chain1CenterMm} mm) ou **${chainMetrics.chain1LengthFlatMm.toFixed(1)} mm** (em C1=105 mm).
- **Estágio 2 — Corrente 2 (Transferência 4×4 Traseira → Dianteira)**: Engrenagem traseira ${ztRear}T (Ø ${d3} mm) → Engrenagem dianteira ${ztFront}T (Ø ${d4} mm) | Relação ${chainMetrics.transferRatioStage2Teeth.toFixed(2)}:1 (fator dianteiro ${chainMetrics.frontToRearSpeedFactor.toFixed(3)}, diferença de ${chainMetrics.axleSpeedMismatchPct.toFixed(1)}% entre eixos) | Comprimento L2 = **${chainMetrics.chain2LengthMm.toFixed(1)} mm** (entre-eixos C2=${chainMetrics.chain2CenterMm} mm).
- **Dimensionamento Simulado (${params.motorPinionTeeth}T : ${params.axleSprocketTeeth}T @ ${params.pwmDutyPercent}% PWM)**: Velocidade ${perf.linearSpeedKmh.toFixed(2)} km/h (traseiro ${perf.wheelRpm.toFixed(0)} rpm / dianteiro ${perf.frontWheelRpm.toFixed(0)} rpm) | Torque no eixo ${perf.wheelTorqueNm.toFixed(1)} N·m | Força teórica no trilho ${perf.tractiveForceN.toFixed(0)} N | Corrente ${perf.estimatedCurrentA.toFixed(1)} A (${perf.bts7960UtilizationPct.toFixed(1)}% do BTS7960) | Autonomia ~${perf.estimatedAutonomyMin.toFixed(0)} min.

## 4. Metodologia de Montagem Mecânica e Elétrica
### 4.1 Montagem Mecânica e Escolha dos Materiais (MDF + Impressão 3D + Aço)
1. **Chassi MDF Finger-Joint**: Fabricação da base rígida em MDF (corte a laser CO₂) com encaixes macho-fêmea para garantir paralelismo dos mancais, bitola exata de ${params.trackGaugeMm} mm e massa abaixo do teto de 8000 g.
2. **Carenagem 3D Compacta em PETG Preto (Modelo Real)**: Impressão 3D reduzida por questão de custo a partir do conceito CAD maior, alcançando dimensões reais de **250 × 200 × 180 mm** (Comprimento 250 mm, Largura 200 mm, Altura 180 mm) com resistência térmica próximo ao BTS7960/motor, cobertura total sem partes soltas (Item 3.g) e nota máxima em Estética/Criatividade (Prova 4.1).
3. **Rodados, Eixos e Engate Traseiro (D-roda-eixo.pdf)**: Eixos de aço 1045 (Ø 17,6 mm / pontas Ø 13 mm) com 4 rodas perfil R10 ajustadas para diâmetro de pista de ${params.wheelDiameterMm.toFixed(1).replace('.0', '')} mm (flange Ø 63,5 mm) e bitola oficial de ${params.trackGaugeMm} mm, além de engate traseiro posicionado a 108 mm (faixa 105–110 mm) para tração na Prova Helpers e Cabo de Guerra.
4. **Adaptação Motriz, Corrente 1 (${chainMetrics.chain1LengthCradleMm.toFixed(1)} mm) e Corrente 2 (${chainMetrics.chain2LengthMm.toFixed(1)} mm)**: Preservação da caixa planetária ALOBRAX com seletor travado em perfuração direta, alinhando a engrenagem motora ${params.motorPinionTeeth}T (Ø ${d1} mm) à receptora ${params.axleSprocketTeeth}T (Ø ${d2} mm) via Corrente 1 e transferindo tração ao eixo dianteiro (${ztRear}T Ø ${d3} mm → ${ztFront}T Ø ${d4} mm) pela Corrente 2 (folga 3–5 mm).

### 4.2 Montagem Elétrica
1. Barramento de potência 12 AWG (Bateria → Chave 30A → Fusível 35A → B+/B- do BTS7960 → Motor M+/M-).
2. Regulação dedicada 12V → 5,00V via conversor Buck com capacitor de 470 µF anti-brownout.
3. Interligação lógica ESP32 30 Pinos ↔ BTS7960 (GPIO 25/26/27/14) com terra comum em estrela.
4. Gravação do endereço MAC Bluetooth no DualShock 4 e upload do firmware com rampa de aceleração (20 kHz) e failsafe (< 350 ms).
${compSection}`;
}
