import { CompetitionInputs, CompetitionSummary } from './competitionSim';
import { calculateChainAndTransferMetrics } from './locomotiveMath';

export interface BannerMetadata {
  teamName: string;
  institution: string;
  captainName: string;
}

export const DEFAULT_BANNER_METADATA: BannerMetadata = {
  teamName: 'Equipe Engenharia Ferroviária T-12',
  institution: 'Desafio Cavalos de Ferro 2026 · UFSC Joinville',
  captainName: 'Capitão / Integrantes da Equipe',
};

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Renderiza o banner técnico oficial 60 × 90 cm em alta resolução (1800 × 2700 px)
 * e retorna o Data URL PNG pronto para download ou incorporação em PDF.
 */
export async function renderBannerToDataUrl(
  meta: BannerMetadata,
  inputs: CompetitionInputs,
  summary: CompetitionSummary,
): Promise<string> {
  const W = 1800;
  const H = 2700;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const chainMetrics = calculateChainAndTransferMetrics(inputs.drivetrain);
  const zp = inputs.drivetrain.motorPinionTeeth;
  const zc = inputs.drivetrain.axleSprocketTeeth;
  const ztRear = inputs.drivetrain.transferRearTeeth ?? 10;
  const ztFront = inputs.drivetrain.transferFrontTeeth ?? 11;

  // Fundo claro limpo
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, W, H);

  // Faixa de Cabeçalho Azul/Grafite
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, 330);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 330, W, 18);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText(meta.institution.toUpperCase(), 72, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('LOCOMOTIVA T-12 · 12V / ESP32', 72, 184);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 34px "IBM Plex Sans", sans-serif';
  ctx.fillText(`${meta.teamName}  ·  ${meta.captainName}`, 72, 260);

  // Bloco 1: Imagens CAD e Motor Real
  const [cadIso, cadChain, motorPhoto] = await Promise.all([
    loadImg('/assets/aistudio/Screenshot_20261123-131921_be2744b3.png'),
    loadImg('/assets/aistudio/Screenshot_20261123-132010_c894acef.png'),
    loadImg('/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg'),
  ]);

  const drawCard = (x: number, y: number, w: number, h: number, title: string) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y, w, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, x + 24, y + 38);
  };

  // Hero Isométrica CAD + Cards Mecânicos
  drawCard(72, 396, 1020, 660, '01. PROJETO MECÂNICO & CHASSI CAD (350 × 220 × 200 MM)');
  if (cadIso) {
    ctx.drawImage(cadIso, 110, 470, 940, 560);
  }

  drawCard(1124, 396, 604, 315, '02. MOTOR ALOBRAX 12V');
  if (motorPhoto) {
    ctx.drawImage(motorPhoto, 1144, 466, 260, 225);
  }
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText('60 – 100 N·m', 1425, 518);
  ctx.fillStyle = '#334155';
  ctx.font = '500 22px "IBM Plex Sans", sans-serif';
  ctx.fillText('1 – 1500 rpm (sem impacto)', 1425, 558);
  ctx.fillText(`Est.1: ${zp}T(Ø5cm)→${zc}T(Ø7,5cm)`, 1425, 595);
  ctx.fillText(`4×4: ${ztRear}T→${ztFront}T (Ø4 cm)`, 1425, 632);
  ctx.fillText(`C1:${chainMetrics.chain1LengthCradleMm.toFixed(0)}mm · C2:${chainMetrics.chain2LengthMm.toFixed(0)}mm`, 1425, 669);

  drawCard(1124, 741, 604, 315, '03. BITOLA & RODADOS R10');
  if (cadChain) {
    ctx.drawImage(cadChain, 1144, 810, 260, 225);
  }
  ctx.fillStyle = '#1d4ed8';
  ctx.font = '800 38px "JetBrains Mono", monospace';
  ctx.fillText('BITOLA 150 mm', 1425, 868);
  ctx.fillStyle = '#334155';
  ctx.font = '500 22px "IBM Plex Sans", sans-serif';
  ctx.fillText('Pista Ø 69,91 mm (R10)', 1425, 912);
  ctx.fillText('Flange Ø 73,4 mm', 1425, 948);
  ctx.fillText(`Engate ${inputs.inspection.couplerHeightMm} mm`, 1425, 984);
  ctx.fillText(`Massa ${inputs.inspection.massGrams} g (≤ 8000 g)`, 1425, 1020);

  // Bloco 2: Arquitetura Eletrônica e Controle
  drawCard(72, 1096, 1656, 460, '04. ARQUITETURA DE CONTROLE E POTÊNCIA (ESP32 + BTS7960 + PS4)');
  const blocks = [
    { x: 112, t: 'CONTROLE PS4', s1: 'DualShock 4', s2: 'Bluetooth BR/EDR', s3: 'R2/L2 + Emergência', c: '#eff6ff' },
    { x: 526, t: 'DOIT ESP32 30P', s1: 'ESP32-WROOM-32', s2: 'PWM 20 kHz · Slew', s3: 'Failsafe < 350 ms', c: '#eff6ff' },
    { x: 940, t: 'DRIVER BTS7960', s1: 'Ponte H 43 A Máx.', s2: 'GPIO 25/26/27/14', s3: 'Dissipação Lateral', c: '#fef2f2' },
    { x: 1354, t: 'BATERIA + MOTOR', s1: 'Li-Ion 12V 2,0 Ah', s2: 'Buck 5V (470 µF)', s3: 'Motor ALOBRAX 12V', c: '#fffbeb' },
  ];
  blocks.forEach((b, idx) => {
    ctx.fillStyle = b.c;
    ctx.fillRect(b.x, 1210, 350, 260);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x, 1210, 350, 260);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(b.t, b.x + 24, 1264);
    ctx.fillStyle = '#334155';
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText(b.s1, b.x + 24, 1322);
    ctx.fillText(b.s2, b.x + 24, 1368);
    ctx.fillText(b.s3, b.x + 24, 1414);

    if (idx < blocks.length - 1) {
      ctx.fillStyle = '#1d4ed8';
      ctx.font = '800 42px sans-serif';
      ctx.fillText('→', b.x + 366, 1354);
    }
  });

  // Bloco 3: Simulação de Desempenho nas Provas (Regulamento)
  drawCard(72, 1596, 1656, 560, '05. DESEMPENHO VERIFICADO NAS PROVAS DO REGULAMENTO 2026');
  const trialCards = [
    { x: 112, t: '4.1 PROJETO', v: `${summary.projectScore.toFixed(1)} pts`, d: 'CAD + Memória + Telemetria' },
    { x: 434, t: '4.2 HELPERS', v: `+${summary.helpers.maxLoadPassedKg} kg`, d: `${summary.helpers.points} pts (${summary.helpers.projectedRank}º prev.)` },
    { x: 756, t: '4.3 ELEVAÇÃO', v: `${summary.elevation.maxAnglePassedDeg}°`, d: `${summary.elevation.points} pts (Rampa 2 m)` },
    { x: 1078, t: '4.4 ACELERAÇÃO', v: `${summary.acceleration.bestTimeS.toFixed(2)} s`, d: `${summary.acceleration.points} pts (2500 mm)` },
    { x: 1400, t: '4.5 CABO GUERRA', v: summary.tugOfWar.outcome, d: `${summary.tugOfWar.points} pts (${summary.tugOfWar.projectedStage})` },
  ];
  trialCards.forEach((tc) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(tc.x, 1696, 294, 240);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(tc.x, 1696, 294, 240);

    ctx.fillStyle = '#475569';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(tc.t, tc.x + 20, 1744);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '800 42px "JetBrains Mono", monospace';
    ctx.fillText(tc.v, tc.x + 20, 1816);
    ctx.fillStyle = '#334155';
    ctx.font = '500 20px "IBM Plex Sans", sans-serif';
    const lines = wrapTextLines(ctx, tc.d, 254);
    lines.forEach((ln, li) => ctx.fillText(ln, tc.x + 20, 1866 + li * 28));
  });

  // Faixa de Pontuação Total dentro do bloco
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(112, 1974, 1582, 134);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '700 26px "IBM Plex Sans", sans-serif';
  ctx.fillText('PONTUAÇÃO TOTAL SIMULADA (FICHA 2 · MÁXIMO 50 PTS)', 148, 2028);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 48px "JetBrains Mono", monospace';
  ctx.fillText(
    `${summary.totalScore.toFixed(1)} / 50,0 PTS   ·   F_tração: ${summary.effectiveTractiveN} N   ·   Inspeção: ${summary.inspection.passed ? 'APROVADA (BITOLA 150 MM)' : 'VERIFICAR'}`,
    148,
    2082,
  );

  // Bloco 4: Segurança e Metodologia de Oficina
  drawCard(72, 2196, 1656, 360, '06. METODOLOGIA CONSTRUTIVA & SEGURANÇA OPERACIONAL');
  const notes = [
    '• Travamento mecânico do seletor ALOBRAX em furação direta: modo impacto (0–3000 RPM) desabilitado na operação ferroviária.',
    '• Proteção do barramento 12V com chave geral 30 A, fusível 35 A e conversor Buck 5V com capacitor 470 µF anti-brownout.',
    '• Eixos usinados conforme D-roda-eixo.pdf ajustados rigorosamente para bitola de 150 mm entre centros das rodas (pista Ø 69,91 mm).',
    '• Firmware ESP32 com rampa suave (slew-rate), PWM 20 kHz silencioso no BTS7960 e failsafe automático < 350 ms via DualShock 4.',
  ];
  ctx.fillStyle = '#1e293b';
  ctx.font = '500 25px "IBM Plex Sans", sans-serif';
  notes.forEach((n, i) => {
    ctx.fillText(n, 108, 2306 + i * 58);
  });

  // Rodapé técnico do Banner
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 2600, W, 100);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(
    `PLOTAGEM 60 × 90 CM · EST.1 ${zp}T:${zc}T · 4×4 ${ztRear}T:${ztFront}T · C1=${chainMetrics.chain1LengthCradleMm.toFixed(1)} mm · C2=${chainMetrics.chain2LengthMm.toFixed(1)} mm`,
    72,
    2660,
  );

  return canvas.toDataURL('image/png');
}
