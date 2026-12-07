import {
  CompetitionInputs,
  CompetitionSummary,
  TrialId,
  buildRegulationBarComparison,
  computeLiveTrialTelemetry,
  simulateAllTrials,
} from './competitionSim';
import {
  DrivetrainParams,
  calculateChainAndTransferMetrics,
  calculateDrivetrainPerformance,
} from './locomotiveMath';

export interface PngVisualAsset {
  format: 'png' | 'jpg';
  data: Uint8Array;
  dataUrl: string;
  width: number;
  height: number;
}

const FONT_SANS = 'Inter, "Segoe UI", Arial, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Consolas", monospace';

interface ToneStyle {
  bg: string;
  border: string;
  text: string;
  headerBg: string;
  headerBorder: string;
}

const TONES: Record<'blue' | 'cyan' | 'amber' | 'emerald' | 'violet' | 'rose' | 'slate', ToneStyle> = {
  blue: {
    bg: '#eff6ff',
    border: '#93c5fd',
    text: '#1e3a8a',
    headerBg: '#dbeafe',
    headerBorder: '#93c5fd',
  },
  cyan: {
    bg: '#ecfeff',
    border: '#67e8f9',
    text: '#164e63',
    headerBg: '#cffafe',
    headerBorder: '#67e8f9',
  },
  amber: {
    bg: '#fffbeb',
    border: '#fcd34d',
    text: '#78350f',
    headerBg: '#fef3c7',
    headerBorder: '#fcd34d',
  },
  emerald: {
    bg: '#ecfdf5',
    border: '#6ee7b7',
    text: '#064e3b',
    headerBg: '#d1fae5',
    headerBorder: '#6ee7b7',
  },
  violet: {
    bg: '#f5f3ff',
    border: '#c4b5fd',
    text: '#4c1d95',
    headerBg: '#ede9fe',
    headerBorder: '#c4b5fd',
  },
  rose: {
    bg: '#fff1f2',
    border: '#fda4af',
    text: '#881337',
    headerBg: '#ffe4e6',
    headerBorder: '#fda4af',
  },
  slate: {
    bg: '#f1f5f9',
    border: '#cbd5e1',
    text: '#0f172a',
    headerBg: '#f8fafc',
    headerBorder: '#cbd5e1',
  },
};

type ToneName = keyof typeof TONES;

async function canvasToAsset(
  canvas: HTMLCanvasElement,
  format: 'png' | 'jpg' = 'png',
): Promise<PngVisualAsset> {
  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const quality = format === 'jpg' ? 0.85 : undefined;
  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob(resolve, mime, quality),
  );
  if (blob) {
    const buf = await blob.arrayBuffer();
    const dataUrl =
      typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(blob)
        : '';
    return {
      format,
      data: new Uint8Array(buf),
      dataUrl,
      width: canvas.width,
      height: canvas.height,
    };
  }
  const dataUrl = canvas.toDataURL(mime, quality);
  const base64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return {
    format,
    data: bytes,
    dataUrl,
    width: canvas.width,
    height: canvas.height,
  };
}

const assetCache = new Map<string, PngVisualAsset>();

export async function loadImagePngAsset(
  src?: string,
  maxW = 800,
  format: 'png' | 'jpg' = 'png',
): Promise<PngVisualAsset | null> {
  if (!src || typeof document === 'undefined') return null;
  const cacheKey = `${src}|${maxW}|${format}`;
  const cached = assetCache.get(cacheKey);
  if (cached) return cached;

  try {
    if (typeof createImageBitmap === 'function' && !src.startsWith('data:')) {
      const resp = await fetch(src);
      if (resp.ok) {
        const blob = await resp.blob();
        let bmp: ImageBitmap;
        try {
          bmp = await createImageBitmap(blob, {
            resizeWidth: Math.min(maxW * 2, 1600),
            resizeQuality: 'high',
          });
        } catch {
          bmp = await createImageBitmap(blob);
        }
        const origW = bmp.width;
        const origH = bmp.height;
        const scale = origW > maxW ? maxW / origW : 1;
        const w = Math.max(1, Math.round(origW * scale));
        const h = Math.max(1, Math.round(origH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(bmp, 0, 0, w, h);
          bmp.close();
          const asset = await canvasToAsset(canvas, format);
          assetCache.set(cacheKey, asset);
          return asset;
        }
        bmp.close();
      }
    }
  } catch {
    // Fallback para HTMLImageElement abaixo
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const asset = await canvasToAsset(canvas, format);
        assetCache.set(cacheKey, asset);
        resolve(asset);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function svgMarkupToPngAsset(
  svgMarkup: string,
  width = 1100,
  height = 880,
): Promise<PngVisualAsset | null> {
  if (typeof document === 'undefined') return null;
  return new Promise((resolve) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    let settled = false;
    const done = (val: PngVisualAsset | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(val);
    };
    const timer = window.setTimeout(() => done(null), 5000);
    img.onload = async () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          done(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        done(await canvasToAsset(canvas, 'png'));
      } catch {
        done(null);
      }
    };
    img.onerror = () => done(null);
    img.src = url;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string,
  stroke?: string,
  lineWidth = 1.5,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawTokenPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  tone: ToneName,
  fontSize = 15,
): number {
  const st = TONES[tone];
  ctx.font = `700 ${fontSize}px ${FONT_MONO}`;
  const metrics = ctx.measureText(label);
  const padX = 8;
  const h = fontSize + 10;
  const w = Math.ceil(metrics.width + padX * 2);
  drawRoundedRect(ctx, x, y, w, h, 4, st.bg, st.border, 1.5);
  ctx.fillStyle = st.text;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  return w;
}

function drawPlainOp(
  ctx: CanvasRenderingContext2D,
  x: number,
  yCenter: number,
  op: string,
  fontSize = 16,
  color = '#334155',
): number {
  ctx.font = `700 ${fontSize}px ${FONT_MONO}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(op, x, yCenter);
  const w = ctx.measureText(op).width;
  ctx.textBaseline = 'alphabetic';
  return Math.ceil(w + 6);
}

interface FormulaLineItem {
  kind: 'token' | 'op';
  text: string;
  tone?: ToneName;
}

function drawFormulaRow(
  ctx: CanvasRenderingContext2D,
  xStart: number,
  yTop: number,
  wBox: number,
  items: FormulaLineItem[],
  legendLine?: string,
): number {
  const boxH = legendLine ? 58 : 40;
  drawRoundedRect(ctx, xStart, yTop, wBox, boxH, 5, '#f8fafc', '#cbd5e1', 1);
  let cx = xStart + 10;
  const pillY = yTop + 8;
  const centerY = pillY + 12;
  for (const it of items) {
    if (it.kind === 'token') {
      const pw = drawTokenPill(ctx, cx, pillY, it.text, it.tone ?? 'slate', 13);
      cx += pw + 4;
    } else {
      const ow = drawPlainOp(ctx, cx, centerY, it.text, 14, '#334155');
      cx += ow;
    }
  }
  if (legendLine) {
    ctx.font = `500 11.5px ${FONT_SANS}`;
    ctx.fillStyle = '#475569';
    ctx.fillText(legendLine, xStart + 10, yTop + 49, wBox - 20);
  }
  return boxH;
}

function drawMiniCardHeader(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  title: string,
  badge: string,
  tone: ToneName,
) {
  const st = TONES[tone];
  ctx.save();
  drawRoundedRect(ctx, x, y, w, 40, 6, st.headerBg, st.headerBorder, 1.5);
  ctx.font = `700 14.5px ${FONT_SANS}`;
  ctx.fillStyle = st.text;
  ctx.fillText(title, x + 14, y + 25);
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(badge, x + w - 14, y + 25);
  ctx.restore();
}

function drawLegendRows(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  rows: Array<{ sym: string; tone: ToneName; meaning: string; val: string }>,
) {
  ctx.font = `700 11.5px ${FONT_SANS}`;
  ctx.fillStyle = '#334155';
  ctx.fillText('O que significa cada letra:', x, y + 12);
  let cy = y + 22;
  const colW = (w - 16) / 2;
  rows.forEach((row, idx) => {
    const col = idx % 2;
    const rowIdx = Math.floor(idx / 2);
    const rx = x + col * (colW + 16);
    const ry = cy + rowIdx * 28;
    const pw = drawTokenPill(ctx, rx, ry, row.sym, row.tone, 11.5);
    ctx.font = `500 11px ${FONT_SANS}`;
    ctx.fillStyle = '#334155';
    ctx.fillText(row.meaning, rx + pw + 7, ry + 14, colW - pw - 88);
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'right';
    ctx.fillText(row.val, rx + colW, ry + 14);
    ctx.textAlign = 'left';
  });
}

export interface ColoredCalculationSnapshots {
  board1TransmissionAndTorque: PngVisualAsset;
  board2ForcesRampAndBattery: PngVisualAsset;
  board3ChainsAndBarChart: PngVisualAsset;
}

const calcSnapshotCache = new Map<string, ColoredCalculationSnapshots>();

export async function renderColoredCalculationsPngs(
  params: DrivetrainParams,
  compInputs: CompetitionInputs,
): Promise<ColoredCalculationSnapshots> {
  const cacheKey = JSON.stringify({ params, compInputs });
  const cached = calcSnapshotCache.get(cacheKey);
  if (cached) return cached;

  const perf = calculateDrivetrainPerformance(params);
  const chain = calculateChainAndTransferMetrics(params);
  const summary = simulateAllTrials(compInputs);
  const barData = buildRegulationBarComparison(summary, compInputs);

  const d1 = params.motorGearDiameterMm ?? 50;
  const d2 = params.axleGearDiameterMm ?? 75;
  const ztRear = params.transferRearTeeth ?? 10;
  const d3 = params.transferRearDiameterMm ?? 40;
  const ztFront = params.transferFrontTeeth ?? 11;
  const d4 = params.transferFrontDiameterMm ?? 40;
  const locoMassKg = compInputs.inspection.massGrams / 1000;
  const g = 9.81;
  const wheelDiaM = params.wheelDiameterMm / 1000;
  const wheelRadiusM = wheelDiaM / 2;
  const maxSlopeDeg = Number(((Math.atan(compInputs.wheelFrictionMu) * 180) / Math.PI).toFixed(1));
  const ramp15ForceN =
    locoMassKg * g * (Math.sin((15 * Math.PI) / 180) + 0.02 * Math.cos((15 * Math.PI) / 180));
  const usefulAh = params.batteryCapacityAh * 0.85;

  // --- BOARD 1: Blocos 01, 02 e 03 ---
  const c1 = document.createElement('canvas');
  c1.width = 1320;
  c1.height = 760;
  const ctx1 = c1.getContext('2d')!;
  ctx1.fillStyle = '#ffffff';
  ctx1.fillRect(0, 0, c1.width, c1.height);
  drawRoundedRect(ctx1, 12, 12, c1.width - 24, c1.height - 24, 10, '#ffffff', '#cbd5e1', 1.5);
  ctx1.font = `700 18px ${FONT_SANS}`;
  ctx1.fillStyle = '#0f172a';
  ctx1.fillText(
    'Cálculos Visuais Coloridos — Cinemática, Redução 13T:18T e Torque Multiplicado',
    28,
    42,
  );
  ctx1.font = `500 12.5px ${FONT_SANS}`;
  ctx1.fillStyle = '#475569';
  ctx1.fillText(
    `Motor ${params.motorPinionTeeth}T (Ø${d1}mm) → Coroa ${params.axleSprocketTeeth}T (Ø${d2}mm) · PWM ${params.pwmDutyPercent}% · Eficiência η=${(params.drivetrainEfficiency * 100).toFixed(0)}%`,
    28,
    63,
  );

  // Card 01 (left top)
  drawRoundedRect(ctx1, 28, 78, 622, 315, 8, '#ffffff', '#e2e8f0', 1.5);
  drawMiniCardHeader(
    ctx1,
    28,
    78,
    622,
    '01. Relação de Transmissão & Rotação na Roda',
    `${perf.gearRatio.toFixed(2)}:1 → ${perf.wheelRpm.toFixed(0)} rpm`,
    'blue',
  );
  drawFormulaRow(ctx1, 42, 130, 594, [
    { kind: 'token', text: 'i', tone: 'violet' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: 'Zc', tone: 'blue' },
    { kind: 'op', text: '/' },
    { kind: 'token', text: 'Zp', tone: 'amber' },
    { kind: 'op', text: '→' },
    { kind: 'token', text: `${params.axleSprocketTeeth}`, tone: 'blue' },
    { kind: 'op', text: '/' },
    { kind: 'token', text: `${params.motorPinionTeeth}`, tone: 'amber' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: `${perf.gearRatio.toFixed(2)}:1`, tone: 'violet' },
  ]);
  drawFormulaRow(ctx1, 42, 178, 594, [
    { kind: 'token', text: 'nr', tone: 'cyan' },
    { kind: 'op', text: '= (' },
    { kind: 'token', text: 'Nm', tone: 'amber' },
    { kind: 'op', text: '×' },
    { kind: 'token', text: 'D', tone: 'emerald' },
    { kind: 'op', text: ') /' },
    { kind: 'token', text: 'i', tone: 'violet' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: `${params.motorMaxRpm}`, tone: 'amber' },
    { kind: 'op', text: '×' },
    { kind: 'token', text: (params.pwmDutyPercent / 100).toFixed(2), tone: 'emerald' },
    { kind: 'op', text: '/' },
    { kind: 'token', text: perf.gearRatio.toFixed(2), tone: 'violet' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: `${perf.wheelRpm.toFixed(0)} rpm`, tone: 'cyan' },
  ]);
  drawLegendRows(ctx1, 42, 232, 594, [
    { sym: 'Zc', tone: 'blue', meaning: `Coroa eixo tras. (Ø${d2}mm)`, val: `${params.axleSprocketTeeth} T` },
    { sym: 'Zp', tone: 'amber', meaning: `Pinhão motor (Ø${d1}mm)`, val: `${params.motorPinionTeeth} T` },
    { sym: 'Nm', tone: 'amber', meaning: 'Rotação máx. ALOBRAX', val: `${params.motorMaxRpm} rpm` },
    { sym: 'D', tone: 'emerald', meaning: 'Ciclo PWM ativo (R2)', val: `${params.pwmDutyPercent}%` },
    { sym: 'i', tone: 'violet', meaning: 'Redução cinemática 1º estágio', val: `${perf.gearRatio.toFixed(2)}:1` },
    { sym: 'nr', tone: 'cyan', meaning: 'Rotação roda traseira', val: `${perf.wheelRpm.toFixed(0)} rpm` },
  ]);

  // Card 02 (right top)
  drawRoundedRect(ctx1, 670, 78, 622, 315, 8, '#ffffff', '#e2e8f0', 1.5);
  drawMiniCardHeader(
    ctx1,
    670,
    78,
    622,
    `02. Velocidade Linear no Trilho (Roda Ø ${params.wheelDiameterMm.toFixed(1).replace('.0', '')} mm)`,
    `${perf.linearSpeedMs.toFixed(2)} m/s · ${perf.linearSpeedKmh.toFixed(2)} km/h`,
    'cyan',
  );
  drawFormulaRow(ctx1, 684, 130, 594, [
    { kind: 'token', text: 'v', tone: 'cyan' },
    { kind: 'op', text: '= (' },
    { kind: 'token', text: 'nr', tone: 'blue' },
    { kind: 'op', text: '/ 60) ×' },
    { kind: 'token', text: 'π', tone: 'slate' },
    { kind: 'op', text: '×' },
    { kind: 'token', text: 'Dr', tone: 'amber' },
    { kind: 'op', text: '→' },
    { kind: 'token', text: `${(perf.wheelRpm / 60).toFixed(2)} rps`, tone: 'blue' },
    { kind: 'op', text: '×' },
    { kind: 'token', text: `${(Math.PI * wheelDiaM).toFixed(3)} m`, tone: 'amber' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: `${perf.linearSpeedMs.toFixed(2)} m/s`, tone: 'cyan' },
  ]);
  drawFormulaRow(ctx1, 684, 178, 594, [
    { kind: 'token', text: 'V', tone: 'emerald' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: 'v', tone: 'cyan' },
    { kind: 'op', text: '× 3,6 →' },
    { kind: 'token', text: `${perf.linearSpeedMs.toFixed(2)}`, tone: 'cyan' },
    { kind: 'op', text: '× 3,6 =' },
    { kind: 'token', text: `${perf.linearSpeedKmh.toFixed(2)} km/h`, tone: 'emerald' },
  ]);
  drawLegendRows(ctx1, 684, 232, 594, [
    { sym: 'v', tone: 'cyan', meaning: 'Velocidade linear (SI)', val: `${perf.linearSpeedMs.toFixed(2)} m/s` },
    { sym: 'V', tone: 'emerald', meaning: 'Velocidade em km/h', val: `${perf.linearSpeedKmh.toFixed(2)} km/h` },
    { sym: 'Dr', tone: 'amber', meaning: 'Diâmetro pista roda R10', val: `${wheelDiaM.toFixed(4)} m` },
    { sym: 'π·Dr', tone: 'slate', meaning: 'Perímetro por volta', val: `${(Math.PI * params.wheelDiameterMm).toFixed(1)} mm` },
  ]);

  // Card 03 (bottom wide)
  drawRoundedRect(ctx1, 28, 412, 1264, 320, 8, '#ffffff', '#e2e8f0', 1.5);
  drawMiniCardHeader(
    ctx1,
    28,
    412,
    1264,
    '03. Torque Multiplicado no Eixo Motriz & Balanço de Potência Mecânica',
    `${perf.wheelTorqueNm.toFixed(1)} N·m úteis no eixo`,
    'amber',
  );
  drawFormulaRow(
    ctx1,
    46,
    468,
    1228,
    [
      { kind: 'token', text: 'τe', tone: 'blue' },
      { kind: 'op', text: '=' },
      { kind: 'token', text: 'τm', tone: 'amber' },
      { kind: 'op', text: '×' },
      { kind: 'token', text: 'i', tone: 'violet' },
      { kind: 'op', text: '×' },
      { kind: 'token', text: 'η', tone: 'emerald' },
      { kind: 'op', text: '→' },
      { kind: 'token', text: `${params.motorTorqueNm} N·m`, tone: 'amber' },
      { kind: 'op', text: '×' },
      { kind: 'token', text: perf.gearRatio.toFixed(2), tone: 'violet' },
      { kind: 'op', text: '×' },
      { kind: 'token', text: params.drivetrainEfficiency.toFixed(2), tone: 'emerald' },
      { kind: 'op', text: '=' },
      { kind: 'token', text: `${perf.wheelTorqueNm.toFixed(1)} N·m`, tone: 'blue' },
    ],
    'O motor ALOBRAX (60–100 N·m) entrega torque amplificado pelo estágio 13T→18T com 82% de rendimento mecânico nas correntes #25 e rolamentos.',
  );
  drawLegendRows(ctx1, 46, 546, 1228, [
    { sym: 'τe', tone: 'blue', meaning: 'Torque útil entregue diretamente no eixo motriz traseiro', val: `${perf.wheelTorqueNm.toFixed(1)} N·m` },
    { sym: 'τm', tone: 'amber', meaning: 'Torque nominal selecionado no mandril da parafusadeira ALOBRAX', val: `${params.motorTorqueNm} N·m` },
    { sym: 'i', tone: 'violet', meaning: 'Razão multiplicadora entre coroa receptora e pinhão do motor', val: `${perf.gearRatio.toFixed(2)}×` },
    { sym: 'η', tone: 'emerald', meaning: 'Eficiência global (mancais 6001 + correntes de rolos #25)', val: `${(params.drivetrainEfficiency * 100).toFixed(0)}%` },
  ]);

  // --- BOARD 2: Blocos 04, 05 e 06 ---
  const c2 = document.createElement('canvas');
  c2.width = 1320;
  c2.height = 760;
  const ctx2 = c2.getContext('2d')!;
  ctx2.fillStyle = '#ffffff';
  ctx2.fillRect(0, 0, c2.width, c2.height);
  drawRoundedRect(ctx2, 12, 12, c2.width - 24, c2.height - 24, 10, '#ffffff', '#cbd5e1', 1.5);
  ctx2.font = `700 18px ${FONT_SANS}`;
  ctx2.fillStyle = '#0f172a';
  ctx2.fillText(
    'Cálculos Visuais Coloridos — Aderência no Trilho, Subida em Rampa e Driver BTS7960',
    28,
    42,
  );
  ctx2.font = `500 12.5px ${FONT_SANS}`;
  ctx2.fillStyle = '#475569';
  ctx2.fillText(
    `Massa m=${locoMassKg.toFixed(2)} kg · Atrito μ=${compInputs.wheelFrictionMu.toFixed(2)} · Gravidade g=9,81 m/s² · Driver BTS7960 máx. 43 A`,
    28,
    63,
  );

  // Card 04 (left)
  drawRoundedRect(ctx2, 28, 78, 622, 325, 8, '#ffffff', '#e2e8f0', 1.5);
  drawMiniCardHeader(
    ctx2,
    28,
    78,
    622,
    '04. Força do Motor (Fm) vs. Atrito Útil (Fatr)',
    `Útil ${summary.adhesionMaxN} N · Fm ${perf.tractiveForceN.toFixed(0)} N`,
    'emerald',
  );
  drawFormulaRow(ctx2, 42, 130, 594, [
    { kind: 'token', text: 'Fm', tone: 'amber' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: 'τe', tone: 'blue' },
    { kind: 'op', text: '/' },
    { kind: 'token', text: 'rr', tone: 'violet' },
    { kind: 'op', text: '→' },
    { kind: 'token', text: perf.wheelTorqueNm.toFixed(1), tone: 'blue' },
    { kind: 'op', text: '/' },
    { kind: 'token', text: wheelRadiusM.toFixed(4), tone: 'violet' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: `${perf.tractiveForceN.toFixed(0)} N`, tone: 'amber' },
  ]);
  drawFormulaRow(ctx2, 42, 178, 594, [
    { kind: 'token', text: 'Fatr', tone: 'emerald' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: 'μ', tone: 'rose' },
    { kind: 'op', text: '×' },
    { kind: 'token', text: 'm', tone: 'blue' },
    { kind: 'op', text: '×' },
    { kind: 'token', text: 'g', tone: 'slate' },
    { kind: 'op', text: '→' },
    { kind: 'token', text: compInputs.wheelFrictionMu.toFixed(2), tone: 'rose' },
    { kind: 'op', text: '×' },
    { kind: 'token', text: locoMassKg.toFixed(2), tone: 'blue' },
    { kind: 'op', text: '× 9,81 =' },
    { kind: 'token', text: `${summary.adhesionMaxN} N`, tone: 'emerald' },
  ]);
  drawLegendRows(ctx2, 42, 236, 594, [
    { sym: 'Fm', tone: 'amber', meaning: 'Força bruta na roda (sobra mecânica)', val: `${perf.tractiveForceN.toFixed(0)} N` },
    { sym: 'Fatr', tone: 'emerald', meaning: 'Tração limite sem patinação', val: `${summary.adhesionMaxN} N` },
    { sym: 'μ', tone: 'rose', meaning: 'Coeficiente de atrito roda-trilho', val: compInputs.wheelFrictionMu.toFixed(2) },
    { sym: 'rr', tone: 'violet', meaning: 'Raio da pista da roda (Dr/2)', val: `${wheelRadiusM.toFixed(4)} m` },
  ]);

  // Card 05 (right)
  drawRoundedRect(ctx2, 670, 78, 622, 325, 8, '#ffffff', '#e2e8f0', 1.5);
  drawMiniCardHeader(
    ctx2,
    670,
    78,
    622,
    '05. Força na Rampa & Ângulo Limite (Prova 4.3)',
    `F(15°)=${ramp15ForceN.toFixed(1)} N · θmáx=${maxSlopeDeg}°`,
    'violet',
  );
  drawFormulaRow(ctx2, 684, 130, 594, [
    { kind: 'token', text: 'Fr', tone: 'violet' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: 'm', tone: 'blue' },
    { kind: 'op', text: '·' },
    { kind: 'token', text: 'g', tone: 'slate' },
    { kind: 'op', text: '·(sen' },
    { kind: 'token', text: 'θ', tone: 'amber' },
    { kind: 'op', text: '+' },
    { kind: 'token', text: 'fr', tone: 'slate' },
    { kind: 'op', text: 'cosθ) → 15°:' },
    { kind: 'token', text: `${ramp15ForceN.toFixed(1)} N`, tone: 'violet' },
  ]);
  drawFormulaRow(ctx2, 684, 178, 594, [
    { kind: 'token', text: 'θmáx', tone: 'violet' },
    { kind: 'op', text: '≈ arctan(' },
    { kind: 'token', text: 'μ', tone: 'rose' },
    { kind: 'op', text: ') → arctan(' },
    { kind: 'token', text: compInputs.wheelFrictionMu.toFixed(2), tone: 'rose' },
    { kind: 'op', text: ') =' },
    { kind: 'token', text: `${maxSlopeDeg}°`, tone: 'violet' },
  ]);
  drawLegendRows(ctx2, 684, 236, 594, [
    { sym: 'Fr', tone: 'violet', meaning: 'Força total exigida na rampa 15°', val: `${ramp15ForceN.toFixed(1)} N` },
    { sym: 'θmáx', tone: 'violet', meaning: 'Inclinação máx. antes de escorregar', val: `${maxSlopeDeg}°` },
    { sym: 'fr', tone: 'slate', meaning: 'Resistência ao rolamento', val: '0,02' },
    { sym: 'm·g', tone: 'blue', meaning: 'Peso normal da locomotiva', val: `${(locoMassKg * g).toFixed(1)} N` },
  ]);

  // Card 06 (bottom full)
  drawRoundedRect(ctx2, 28, 420, 1264, 312, 8, '#ffffff', '#e2e8f0', 1.5);
  drawMiniCardHeader(
    ctx2,
    28,
    420,
    1264,
    '06. Corrente Elétrica no Driver BTS7960 (43 A) & Autonomia da Bateria Li-Ion 12V 2,0 Ah',
    `${perf.estimatedCurrentA.toFixed(1)} A (${perf.bts7960UtilizationPct.toFixed(1)}%) · ~${perf.estimatedAutonomyMin.toFixed(0)} min`,
    'rose',
  );
  drawFormulaRow(ctx2, 46, 474, 600, [
    { kind: 'token', text: 'I', tone: 'rose' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: 'Pe', tone: 'amber' },
    { kind: 'op', text: '/' },
    { kind: 'token', text: 'Vb', tone: 'blue' },
    { kind: 'op', text: '→' },
    { kind: 'token', text: `${perf.electricalPowerW.toFixed(1)} W`, tone: 'amber' },
    { kind: 'op', text: '/' },
    { kind: 'token', text: `${params.batteryVoltageV.toFixed(1)} V`, tone: 'blue' },
    { kind: 'op', text: '=' },
    { kind: 'token', text: `${perf.estimatedCurrentA.toFixed(1)} A`, tone: 'rose' },
  ]);
  drawFormulaRow(ctx2, 666, 474, 608, [
    { kind: 'token', text: 'taut', tone: 'emerald' },
    { kind: 'op', text: '= (0,85 ×' },
    { kind: 'token', text: 'C', tone: 'cyan' },
    { kind: 'op', text: '/' },
    { kind: 'token', text: 'I', tone: 'rose' },
    { kind: 'op', text: ') × 60 →' },
    { kind: 'token', text: `${usefulAh.toFixed(2)} Ah`, tone: 'cyan' },
    { kind: 'op', text: '/' },
    { kind: 'token', text: `${perf.estimatedCurrentA.toFixed(1)} A`, tone: 'rose' },
    { kind: 'op', text: '×60 =' },
    { kind: 'token', text: `~${perf.estimatedAutonomyMin.toFixed(0)} min`, tone: 'emerald' },
  ]);
  drawLegendRows(ctx2, 46, 534, 1228, [
    { sym: 'I', tone: 'rose', meaning: 'Corrente contínua estimada no driver (limite seguro ≤ 43 A)', val: `${perf.estimatedCurrentA.toFixed(1)} A` },
    { sym: 'Pe', tone: 'amber', meaning: 'Potência elétrica consumida considerando rendimento do motor/PWM', val: `${perf.electricalPowerW.toFixed(1)} W` },
    { sym: 'Vb', tone: 'blue', meaning: 'Tensão nominal da bateria ALOBRAX Li-Ion 3S embarcada', val: `${params.batteryVoltageV.toFixed(1)} V` },
    { sym: 'C', tone: 'cyan', meaning: 'Capacidade nominal da bateria (85% úteis = 1,70 Ah)', val: `${params.batteryCapacityAh.toFixed(1)} Ah` },
    { sym: 'taut', tone: 'emerald', meaning: 'Tempo contínuo de autonomia antes do corte seguro de tensão', val: `~${perf.estimatedAutonomyMin.toFixed(0)} min` },
    { sym: 'BTS', tone: 'rose', meaning: 'Taxa de utilização da ponte H BTS7960 43A em operação', val: `${perf.bts7960UtilizationPct.toFixed(1)}%` },
  ]);

  // --- BOARD 3: Bloco 07 (Correntes 1 e 2) + Gráfico de Barras Comparativo ---
  const c3 = document.createElement('canvas');
  c3.width = 1320;
  c3.height = 780;
  const ctx3 = c3.getContext('2d')!;
  ctx3.fillStyle = '#ffffff';
  ctx3.fillRect(0, 0, c3.width, c3.height);
  drawRoundedRect(ctx3, 12, 12, c3.width - 24, c3.height - 24, 10, '#ffffff', '#cbd5e1', 1.5);
  ctx3.font = `700 18px ${FONT_SANS}`;
  ctx3.fillStyle = '#0f172a';
  ctx3.fillText(
    'Comprimentos das Correntes 1 e 2 (Bloco 07) & Desempenho Frente ao Regulamento 2026',
    28,
    42,
  );

  // Top section: Block 07 Dual Chain
  drawRoundedRect(ctx3, 28, 60, 1264, 305, 8, '#ffffff', '#cbd5e1', 1.5);
  drawMiniCardHeader(
    ctx3,
    28,
    60,
    1264,
    `07. Corrente 1 (${chain.chain1LengthFlatMm.toFixed(1)}–${chain.chain1LengthCradleMm.toFixed(1)} mm) & Corrente 2 (${chain.chain2LengthMm.toFixed(1)} mm)`,
    `Estágio 1: ${params.motorPinionTeeth}T→${params.axleSprocketTeeth}T · Estágio 2: ${ztRear}T→${ztFront}T`,
    'slate',
  );

  // Esquemático lateral das 2 correntes (x: 44..440, y: 112..348)
  drawRoundedRect(ctx3, 44, 114, 410, 234, 6, '#f8fafc', '#cbd5e1', 1);
  // Corrente 2 (verde)
  ctx3.strokeStyle = '#047857';
  ctx3.lineWidth = 3;
  ctx3.setLineDash([7, 4]);
  ctx3.beginPath();
  ctx3.moveTo(118, 224);
  ctx3.lineTo(378, 224);
  ctx3.moveTo(118, 272);
  ctx3.lineTo(378, 272);
  ctx3.stroke();
  // Corrente 1 (azul)
  ctx3.strokeStyle = '#1d4ed8';
  ctx3.beginPath();
  ctx3.moveTo(118, 212);
  ctx3.lineTo(256, 152);
  ctx3.moveTo(118, 284);
  ctx3.lineTo(256, 198);
  ctx3.stroke();
  ctx3.setLineDash([]);
  // Rodas dentadas
  ctx3.fillStyle = '#dbeafe';
  ctx3.strokeStyle = '#1d4ed8';
  ctx3.lineWidth = 2.5;
  ctx3.beginPath();
  ctx3.arc(118, 248, 36, 0, Math.PI * 2);
  ctx3.fill();
  ctx3.stroke();
  ctx3.fillStyle = '#d1fae5';
  ctx3.strokeStyle = '#047857';
  ctx3.beginPath();
  ctx3.arc(118, 248, 22, 0, Math.PI * 2);
  ctx3.fill();
  ctx3.stroke();
  // Motor 13T
  ctx3.fillStyle = '#fef3c7';
  ctx3.strokeStyle = '#d97706';
  ctx3.beginPath();
  ctx3.arc(256, 175, 22, 0, Math.PI * 2);
  ctx3.fill();
  ctx3.stroke();
  // Dianteira 11T
  ctx3.fillStyle = '#d1fae5';
  ctx3.strokeStyle = '#047857';
  ctx3.beginPath();
  ctx3.arc(378, 248, 22, 0, Math.PI * 2);
  ctx3.fill();
  ctx3.stroke();

  ctx3.font = `700 11px ${FONT_MONO}`;
  ctx3.fillStyle = '#1e3a8a';
  ctx3.fillText(`Tras: ${params.axleSprocketTeeth}T(Ø${d2}) / ${ztRear}T(Ø${d3})`, 56, 136);
  ctx3.fillStyle = '#78350f';
  ctx3.fillText(`Motor: ${params.motorPinionTeeth}T (Ø${d1}mm)`, 270, 146);
  ctx3.fillStyle = '#065f46';
  ctx3.fillText(`Diant: ${ztFront}T (Ø${d4}mm)`, 320, 210);
  ctx3.fillStyle = '#1d4ed8';
  ctx3.fillText(`L1 = ${chain.chain1LengthCradleMm.toFixed(1)} mm`, 132, 166);
  ctx3.fillStyle = '#047857';
  ctx3.fillText(
    `C2 = ${chain.chain2CenterMm} mm → L2 = ${chain.chain2LengthMm.toFixed(1)} mm`,
    132,
    316,
  );

  drawFormulaRow(ctx3, 472, 114, 804, [
    { kind: 'token', text: 'L1', tone: 'blue' },
    { kind: 'op', text: '= 2·' },
    { kind: 'token', text: 'C1', tone: 'violet' },
    { kind: 'op', text: '+ π(' },
    { kind: 'token', text: 'D1', tone: 'amber' },
    { kind: 'op', text: '+' },
    { kind: 'token', text: 'D2', tone: 'blue' },
    { kind: 'op', text: ')/2 + (' },
    { kind: 'token', text: 'D2−D1', tone: 'slate' },
    { kind: 'op', text: ')²/(4·C1) =' },
    { kind: 'token', text: `${chain.chain1LengthCradleMm.toFixed(1)} mm`, tone: 'blue' },
  ], `Em C1=105 mm (plana): ${chain.chain1LengthFlatMm.toFixed(1)} mm · Em C1=108 mm (berço): ${chain.chain1LengthCradleMm.toFixed(1)} mm`);

  drawFormulaRow(ctx3, 472, 182, 804, [
    { kind: 'token', text: 'L2', tone: 'emerald' },
    { kind: 'op', text: '= 2·' },
    { kind: 'token', text: 'C2', tone: 'violet' },
    { kind: 'op', text: '+ π(' },
    { kind: 'token', text: 'D3', tone: 'emerald' },
    { kind: 'op', text: '+' },
    { kind: 'token', text: 'D4', tone: 'emerald' },
    { kind: 'op', text: ')/2 → 2×210 + π×40 =' },
    { kind: 'token', text: `${chain.chain2LengthMm.toFixed(1)} mm`, tone: 'emerald' },
  ], `Passo #25 (6,35 mm) · Eixo tras. ${perf.wheelRpm.toFixed(0)} rpm vs dianteiro ${perf.frontWheelRpm.toFixed(0)} rpm (${chain.axleSpeedMismatchPct.toFixed(1)}% dif. em ${ztRear}T:${ztFront}T).`);

  drawRoundedRect(ctx3, 472, 252, 804, 96, 6, '#fffbeb', '#fcd34d', 1.2);
  ctx3.font = `700 12px ${FONT_SANS}`;
  ctx3.fillStyle = '#78350f';
  ctx3.fillText('Legenda dos Comprimentos e Eixos:', 486, 274);
  ctx3.font = `500 11.5px ${FONT_MONO}`;
  ctx3.fillStyle = '#451a03';
  ctx3.fillText(
    `• L1 (Corrente 1 Motor↔Eixo): ${chain.chain1LengthFlatMm.toFixed(1)}–${chain.chain1LengthCradleMm.toFixed(1)} mm (~65 elos #25)`,
    486,
    296,
  );
  ctx3.fillText(
    `• L2 (Corrente 2 Eixos 4×4): ${chain.chain2LengthMm.toFixed(1)} mm (~86 elos #25 em C2=210 mm)`,
    486,
    315,
  );
  ctx3.fillText(
    `• Total fechado L1+L2 ≈ ${(chain.chain1LengthCradleMm + chain.chain2LengthMm).toFixed(1)} mm (folga recomendada 3–5 mm)`,
    486,
    334,
  );

  // Bottom section: Bar Chart vs Regulation Limits (y: 382..756)
  drawRoundedRect(ctx3, 28, 382, 1264, 372, 8, '#ffffff', '#cbd5e1', 1.5);
  drawMiniCardHeader(
    ctx3,
    28,
    382,
    1264,
    'Comparativo de Desempenho da Locomotiva Frente aos Limites Mínimos do Regulamento (100% = Mínimo Exigido)',
    `Pontuação Total: ${summary.totalScore.toFixed(1)} / ${summary.maxPossibleScore} pts`,
    'blue',
  );

  const chartLeft = 86;
  const chartRight = 1255;
  const chartTop = 456;
  const chartBottom = 690;
  const maxBarPct = Math.max(240, ...barData.map((d) => Math.ceil(d.locoPct / 50) * 50));

  // Gridlines
  ctx3.font = `600 11px ${FONT_MONO}`;
  for (let val = 0; val <= maxBarPct; val += 50) {
    const py = chartBottom - ((val / maxBarPct) * (chartBottom - chartTop));
    ctx3.strokeStyle = val === 100 ? '#d97706' : '#e2e8f0';
    ctx3.lineWidth = val === 100 ? 2 : 1;
    if (val === 100) ctx3.setLineDash([6, 4]);
    ctx3.beginPath();
    ctx3.moveTo(chartLeft, py);
    ctx3.lineTo(chartRight, py);
    ctx3.stroke();
    ctx3.setLineDash([]);
    ctx3.fillStyle = val === 100 ? '#b45309' : '#64748b';
    ctx3.textAlign = 'right';
    ctx3.fillText(`${val}%`, chartLeft - 10, py + 4);
  }
  ctx3.textAlign = 'left';

  // Legend top right
  drawRoundedRect(ctx3, 940, 434, 14, 12, 2, '#1d4ed8');
  ctx3.font = `600 11.5px ${FONT_SANS}`;
  ctx3.fillStyle = '#0f172a';
  ctx3.fillText('Locomotiva T-12', 960, 444);
  drawRoundedRect(ctx3, 1086, 434, 14, 12, 2, '#94a3b8');
  ctx3.fillText('Mínimo Regulamento (100%)', 1106, 444);

  const groupWidth = (chartRight - chartLeft) / barData.length;
  barData.forEach((d, idx) => {
    const gx = chartLeft + idx * groupWidth + groupWidth * 0.16;
    const barW = Math.min(44, groupWidth * 0.3);
    const gap = 8;

    const minH = ((d.minPct / maxBarPct) * (chartBottom - chartTop));
    const locoH = ((d.locoPct / maxBarPct) * (chartBottom - chartTop));

    // Locomotiva bar
    const locoColor = d.passedMinimum ? '#1d4ed8' : '#e11d48';
    drawRoundedRect(ctx3, gx, chartBottom - locoH, barW, locoH, 3, locoColor);
    // Minimo bar
    drawRoundedRect(ctx3, gx + barW + gap, chartBottom - minH, barW, minH, 3, '#cbd5e1');

    ctx3.font = `700 11.5px ${FONT_MONO}`;
    ctx3.fillStyle = locoColor;
    ctx3.textAlign = 'center';
    ctx3.fillText(`${d.locoPct}%`, gx + barW / 2, chartBottom - locoH - 6);
    ctx3.fillStyle = '#475569';
    ctx3.fillText('100%', gx + barW + gap + barW / 2, chartBottom - minH - 6);

    ctx3.font = `700 12px ${FONT_SANS}`;
    ctx3.fillStyle = '#0f172a';
    ctx3.fillText(d.trial, gx + barW + gap / 2, chartBottom + 18);
    ctx3.font = `500 10.5px ${FONT_MONO}`;
    ctx3.fillStyle = '#475569';
    ctx3.fillText(d.locoDisplay, gx + barW + gap / 2, chartBottom + 34, groupWidth - 10);
    ctx3.textAlign = 'left';
  });

  const result: ColoredCalculationSnapshots = {
    board1TransmissionAndTorque: await canvasToAsset(c1, 'png'),
    board2ForcesRampAndBattery: await canvasToAsset(c2, 'png'),
    board3ChainsAndBarChart: await canvasToAsset(c3, 'png'),
  };
  if (calcSnapshotCache.size >= 2) calcSnapshotCache.clear();
  calcSnapshotCache.set(cacheKey, result);
  return result;
}

export interface TrialAnimationSnapshots {
  helpers: PngVisualAsset;
  elevation: PngVisualAsset;
  acceleration: PngVisualAsset;
  tugOfWar: PngVisualAsset;
}

function drawMiniLocomotiveShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wheelSpinRad: number,
  flipped = false,
  withRearCoupler = true,
) {
  ctx.save();
  ctx.translate(x, y);
  if (flipped) ctx.scale(-1, 1);

  // Chassi MDF base
  drawRoundedRect(ctx, -46, -12, 92, 10, 2, '#b45309', '#78350f', 1.2);
  // Engate traseiro (lado esquerdo) a 108 mm
  if (withRearCoupler) {
    drawRoundedRect(ctx, -56, -8, 12, 5, 1, '#dc2626', '#7f1d1d', 1);
  }
  // Carenagem azul aero-trem (estilo IMG-20261125-WA0032)
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-42, -12);
  ctx.lineTo(-42, -36);
  ctx.lineTo(14, -36);
  ctx.quadraticCurveTo(38, -32, 46, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Janela lateral branca
  ctx.fillStyle = '#dbeafe';
  ctx.beginPath();
  ctx.roundRect(-28, -30, 34, 12, 3);
  ctx.fill();

  // Rodas + raios girando
  for (const wx of [-26, 26]) {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(wx, 2, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    const cos = Math.cos(wheelSpinRad);
    const sin = Math.sin(wheelSpinRad);
    ctx.beginPath();
    ctx.moveTo(wx - cos * 7, 2 - sin * 7);
    ctx.lineTo(wx + cos * 7, 2 + sin * 7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTrialFrameShell(
  trial: TrialId,
  summary: CompetitionSummary,
  inputs: CompetitionInputs,
  title: string,
  subtitle: string,
  accentHex: string,
  drawSceneFn: (
    ctx: CanvasRenderingContext2D,
    fx: number,
    fy: number,
    fw: number,
    fh: number,
    tel: ReturnType<typeof computeLiveTrialTelemetry>,
    frameLabel: string,
  ) => void,
): Promise<PngVisualAsset> {
  const canvas = document.createElement('canvas');
  canvas.width = 1320;
  canvas.height = 460;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawRoundedRect(ctx, 10, 10, canvas.width - 20, canvas.height - 20, 8, '#ffffff', '#cbd5e1', 1.5);

  // Header
  drawRoundedRect(ctx, 22, 22, canvas.width - 44, 52, 6, '#f8fafc', '#cbd5e1', 1.2);
  ctx.fillStyle = accentHex;
  ctx.fillRect(22, 22, 7, 52);
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillStyle = '#0f172a';
  ctx.fillText(title, 40, 44);
  ctx.font = `500 12px ${FONT_SANS}`;
  ctx.fillStyle = '#475569';
  ctx.fillText(subtitle, 40, 64);

  const helpersIdx = Math.max(0, summary.helpers.stages.filter((s) => s.passed).length - 1);
  const elevIdx = Math.max(0, summary.elevation.stages.filter((s) => s.passed).length - 1);
  const refTel = computeLiveTrialTelemetry(trial, summary, inputs, helpersIdx, elevIdx, 0.2);
  const d = refTel.cycleDurationS;
  const sampleTimes = [
    { t: Math.max(0.08, d * 0.14), tag: 'Quadro 1 · Partida (t ≈ 15%)' },
    { t: d * 0.54, tag: 'Quadro 2 · Regime / Pico (t ≈ 55%)' },
    { t: d + 0.05, tag: 'Quadro 3 · Meta / Conclusão (t = 100%)' },
  ];

  const cardW = 408;
  const cardH = 344;
  sampleTimes.forEach((sample, i) => {
    const cx = 24 + i * (cardW + 24);
    const cy = 90;
    const tel = computeLiveTrialTelemetry(
      trial,
      summary,
      inputs,
      helpersIdx,
      elevIdx,
      sample.t,
    );
    drawRoundedRect(ctx, cx, cy, cardW, cardH, 6, '#ffffff', '#cbd5e1', 1.2);
    drawRoundedRect(ctx, cx, cy, cardW, 30, 5, '#f1f5f9', '#cbd5e1', 1);
    ctx.font = `700 12px ${FONT_SANS}`;
    ctx.fillStyle = '#0f172a';
    ctx.fillText(sample.tag, cx + 10, cy + 19);

    drawSceneFn(ctx, cx + 10, cy + 38, cardW - 20, 178, tel, sample.tag);

    // Telemetry table strip bottom of frame
    drawRoundedRect(ctx, cx + 10, cy + 224, cardW - 20, 108, 5, '#f8fafc', '#e2e8f0', 1);
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.fillStyle = accentHex;
    ctx.fillText(tel.phaseLabel, cx + 20, cy + 243);

    const rows = [
      ['Velocidade:', `${tel.speedKmh.toFixed(2)} km/h (${tel.speedMs.toFixed(2)} m/s)`],
      ['Distância / Progresso:', `${tel.distanceM.toFixed(2)} / ${tel.targetDistanceM.toFixed(2)} m (${tel.progressPct}%)`],
      ['Motor / Corrente:', `${tel.motorRpm} rpm · ${tel.currentA.toFixed(1)} A (PWM ${tel.pwmPct}%)`],
      ['Força Útil vs Exigida:', `${tel.tractiveForceN.toFixed(1)} N vs ${tel.requiredForceN.toFixed(1)} N`],
    ];
    rows.forEach(([lbl, val], rIdx) => {
      const ry = cy + 263 + rIdx * 19;
      ctx.font = `500 11px ${FONT_SANS}`;
      ctx.fillStyle = '#64748b';
      ctx.fillText(lbl, cx + 20, ry);
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'right';
      ctx.fillText(val, cx + cardW - 20, ry);
      ctx.textAlign = 'left';
    });
  });

  return canvasToAsset(canvas, 'png');
}

const animSnapshotCache = new Map<string, TrialAnimationSnapshots>();

export async function renderTrialAnimationSequencesPngs(
  compInputs: CompetitionInputs,
): Promise<TrialAnimationSnapshots> {
  const cacheKey = JSON.stringify(compInputs);
  const cached = animSnapshotCache.get(cacheKey);
  if (cached) return cached;

  const summary = simulateAllTrials(compInputs);
  const helpersIdx = Math.max(0, summary.helpers.stages.filter((s) => s.passed).length - 1);
  const helpersStage = summary.helpers.stages[helpersIdx] ?? summary.helpers.stages[0];
  const elevIdx = Math.max(0, summary.elevation.stages.filter((s) => s.passed).length - 1);
  const elevStage = summary.elevation.stages[elevIdx] ?? summary.elevation.stages[0];

  const helpers = await drawTrialFrameShell(
    'helpers',
    summary,
    compInputs,
    `Animação Prova 4.2 — Tração "Helpers" (Carga +${helpersStage.loadKg} kg · Engate Traseiro 108 mm)`,
    `Distância oficial 2,00 m · Pontuação simulada: ${summary.helpers.points} pts (${summary.helpers.projectedRank}º lugar prev.)`,
    '#1d4ed8',
    (ctx, fx, fy, fw, fh, tel) => {
      drawRoundedRect(ctx, fx, fy, fw, fh, 5, '#f8fafc', '#e2e8f0', 1);
      const trackY = fy + fh - 34;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx + 14, trackY);
      ctx.lineTo(fx + fw - 14, trackY);
      ctx.stroke();

      // Finish line at right
      ctx.strokeStyle = '#059669';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(fx + fw - 38, fy + 24);
      ctx.lineTo(fx + fw - 38, trackY);
      ctx.stroke();
      ctx.setLineDash([]);

      const shift = tel.moveFrac * 185;
      const locoX = fx + 148 + shift;
      const wagonX = locoX - 88;
      // Vagão acoplado na traseira
      drawRoundedRect(ctx, wagonX - 30, trackY - 30, 56, 20, 2, '#fef3c7', '#b45309', 1.4);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(wagonX - 16, trackY - 8, 7, 0, Math.PI * 2);
      ctx.arc(wagonX + 12, trackY - 8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `700 10px ${FONT_MONO}`;
      ctx.fillStyle = '#78350f';
      ctx.fillText(`+${helpersStage.loadKg}kg`, wagonX - 20, trackY - 17);

      // Cabo/engate traseiro tenso
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(wagonX + 26, trackY - 18);
      ctx.lineTo(locoX - 54, trackY - 18);
      ctx.stroke();

      drawMiniLocomotiveShape(ctx, locoX, trackY - 13, tel.wheelSpinRad, false, true);

      // Seta de velocidade
      if (tel.speedMs > 0.05) {
        ctx.strokeStyle = '#1d4ed8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(locoX + 48, trackY - 26);
        ctx.lineTo(locoX + 86, trackY - 26);
        ctx.stroke();
      }
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillStyle = '#047857';
      ctx.fillText('Meta 2m', fx + fw - 60, fy + 18);
    },
  );

  const elevation = await drawTrialFrameShell(
    'elevation',
    summary,
    compInputs,
    `Animação Prova 4.3 — Elevação em Rampa (${elevStage.angleDeg}° · Subida 2,00 m)`,
    `Inclinação máx. vencida: ${summary.elevation.maxAnglePassedDeg}° · Pontuação simulada: ${summary.elevation.points} pts (${summary.elevation.projectedRank}º lugar prev.)`,
    '#6d28d9',
    (ctx, fx, fy, fw, fh, tel) => {
      drawRoundedRect(ctx, fx, fy, fw, fh, 5, '#f8fafc', '#e2e8f0', 1);
      const rad = (Math.min(24, elevStage.angleDeg) * Math.PI) / 180;
      const bx = fx + 28;
      const by = fy + fh - 26;
      const len = fw - 66;
      const tx = bx + len * Math.cos(rad);
      const ty = by - len * Math.sin(rad);

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(fx + fw - 24, by);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#5b21b6';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      const frac = Math.max(0.14, Math.min(0.86, 0.14 + tel.moveFrac * 0.72));
      const lx = bx + (tx - bx) * frac;
      const ly = by + (ty - by) * frac;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(-rad);
      drawMiniLocomotiveShape(ctx, 0, -13, tel.wheelSpinRad, false, false);
      ctx.restore();

      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillStyle = '#5b21b6';
      ctx.fillText(`θ = ${elevStage.angleDeg}°`, bx + 14, by - 8);
    },
  );

  const acceleration = await drawTrialFrameShell(
    'acceleration',
    summary,
    compInputs,
    `Animação Prova 4.4 — Aceleração (2500 mm em ${summary.acceleration.bestTimeS.toFixed(2)} s)`,
    `Velocidade pico: ${summary.acceleration.peakSpeedKmh.toFixed(1)} km/h · Pontuação simulada: ${summary.acceleration.points} pts (${summary.acceleration.projectedRank}º lugar prev.)`,
    '#0e7490',
    (ctx, fx, fy, fw, fh, tel) => {
      drawRoundedRect(ctx, fx, fy, fw, fh, 5, '#f8fafc', '#e2e8f0', 1);
      const trackY = fy + fh - 34;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx + 14, trackY);
      ctx.lineTo(fx + fw - 14, trackY);
      ctx.stroke();

      // Pórtico fotocélula 2,50m
      ctx.strokeStyle = '#0e7490';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(fx + fw - 44, trackY - 68, 12, 68);
      ctx.font = `700 10px ${FONT_MONO}`;
      ctx.fillStyle = '#0e7490';
      ctx.fillText('2,50 m', fx + fw - 56, trackY - 74);

      const locoX = fx + 64 + tel.moveFrac * (fw - 130);
      drawMiniLocomotiveShape(ctx, locoX, trackY - 13, tel.wheelSpinRad, false, false);

      // Barra velocidade no topo
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillStyle = '#0e7490';
      ctx.fillText(`v(t) = ${tel.speedKmh.toFixed(1)} km/h`, fx + 16, fy + 24);
    },
  );

  const tugOfWar = await drawTrialFrameShell(
    'tugOfWar' in summary ? 'tug-of-war' : 'tug-of-war',
    summary,
    compInputs,
    `Animação Prova 4.5 — Cabo de Guerra (Força ${summary.tugOfWar.ourForceN.toFixed(1)} N vs ${summary.tugOfWar.opponentForceN.toFixed(1)} N)`,
    `Trilho 3,00 m · Marca 1,20 m · Resultado projetado: ${summary.tugOfWar.outcome} — ${summary.tugOfWar.projectedStage} (${summary.tugOfWar.points} pts)`,
    '#b45309',
    (ctx, fx, fy, fw, fh, tel) => {
      drawRoundedRect(ctx, fx, fy, fw, fh, 5, '#f8fafc', '#e2e8f0', 1);
      const trackY = fy + fh - 34;
      const midX = fx + fw / 2;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx + 12, trackY);
      ctx.lineTo(fx + fw - 12, trackY);
      ctx.stroke();

      // Marca central + zona 1,2m
      ctx.strokeStyle = '#dc2626';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(midX, fy + 22);
      ctx.lineTo(midX, trackY);
      ctx.stroke();
      ctx.setLineDash([]);

      const shiftPx = tel.moveFrac * 68;
      const leftLocoX = midX - 88 + shiftPx;
      const rightLocoX = midX + 88 + shiftPx;

      // Cabo entre os engates traseiros
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(leftLocoX + 52, trackY - 19);
      ctx.lineTo(rightLocoX - 52, trackY - 19);
      ctx.stroke();

      // T-12 à esquerda (puxando para esquerda, frente à esquerda)
      drawMiniLocomotiveShape(ctx, leftLocoX, trackY - 13, tel.wheelSpinRad, true, true);
      // Adversária à direita
      drawRoundedRect(ctx, rightLocoX - 42, trackY - 36, 84, 24, 4, '#64748b', '#334155', 1.4);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(rightLocoX - 24, trackY - 11, 10, 0, Math.PI * 2);
      ctx.arc(rightLocoX + 24, trackY - 11, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.fillStyle = '#1d4ed8';
      ctx.fillText(`T-12 (${summary.tugOfWar.ourForceN}N)`, leftLocoX - 36, fy + 22);
      ctx.fillStyle = '#475569';
      ctx.fillText(`Adv. (${summary.tugOfWar.opponentForceN}N)`, rightLocoX - 36, fy + 22);
    },
  );

  const result = { helpers, elevation, acceleration, tugOfWar };
  if (animSnapshotCache.size >= 2) animSnapshotCache.clear();
  animSnapshotCache.set(cacheKey, result);
  return result;
}
