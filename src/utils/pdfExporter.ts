import { jsPDF } from 'jspdf';
import {
  calculateChainAndTransferMetrics,
  calculateDrivetrainPerformance,
  generateFirmwareCode,
} from './locomotiveMath';
import {
  CHASSIS_CONSTANTS,
  generateMdfLaserSvg,
} from './locomotiveBlueprint';
import {
  BOM_ITEMS,
  CAD_AND_PHOTO_ASSETS,
  CONSTRUCTION_PHASES,
  DIAGNOSTICS_MATRIX,
  PDF_DRAWINGS,
  PINOUT_CONNECTIONS,
} from '../data/locomotiveData';
import { renderBannerToDataUrl } from './bannerRenderer';
import {
  CompletePdfExportInput,
  buildPdfExportManifest,
  pdfSafeText,
} from './pdfExportManifest';

interface LoadedImageInfo {
  dataUrl: string;
  width: number;
  height: number;
}

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const MAX_Y = 278;

async function loadImageForPdf(src?: string, maxW = 1100): Promise<LoadedImageInfo | null> {
  if (!src) return null;
  try {
    if (typeof createImageBitmap === 'function' && !src.startsWith('data:')) {
      const resp = await fetch(src);
      if (resp.ok) {
        const blob = await resp.blob();
        let bmp: ImageBitmap;
        try {
          bmp = await createImageBitmap(blob, {
            resizeWidth: maxW,
            resizeQuality: 'high',
          });
        } catch {
          bmp = await createImageBitmap(blob);
        }
        const scale = bmp.width > maxW ? maxW / bmp.width : 1;
        const w = Math.max(1, Math.round(bmp.width * scale));
        const h = Math.max(1, Math.round(bmp.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(bmp, 0, 0, w, h);
          bmp.close();
          return {
            dataUrl: canvas.toDataURL('image/jpeg', 0.86),
            width: w,
            height: h,
          };
        }
        bmp.close();
      }
    }
  } catch {
    // Fallback para Image abaixo
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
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
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.88),
          width: w,
          height: h,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function svgStringToPngForPdf(
  svgMarkup: string,
  pixelW = 1400,
  pixelH = 1150,
): Promise<LoadedImageInfo | null> {
  return new Promise((resolve) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = pixelW;
        canvas.height = pixelH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pixelW, pixelH);
        ctx.drawImage(img, 0, 0, pixelW, pixelH);
        URL.revokeObjectURL(url);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width: pixelW,
          height: pixelH,
        });
      } catch {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function drawFittedImage(
  doc: jsPDF,
  img: LoadedImageInfo | null,
  x: number,
  y: number,
  boxW: number,
  boxH: number,
  caption?: string,
) {
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.rect(x, y, boxW, boxH, 'FD');

  if (img) {
    const pad = 2;
    const availW = boxW - pad * 2;
    const availH = boxH - pad * 2 - (caption ? 5 : 0);
    const ratio = Math.min(availW / img.width, availH / img.height);
    const drawW = img.width * ratio;
    const drawH = img.height * ratio;
    const dx = x + (boxW - drawW) / 2;
    const dy = y + pad + (availH - drawH) / 2;
    doc.addImage(img.dataUrl, img.dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG', dx, dy, drawW, drawH);
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Imagem técnica indisponível offline', x + boxW / 2, y + boxH / 2, {
      align: 'center',
    });
  }

  if (caption) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(pdfSafeText(caption), x + 2.5, y + boxH - 2);
  }
}

export async function exportCompleteLocomotivePdf(
  input: CompletePdfExportInput,
): Promise<{ pageCount: number; fileName: string }> {
  const manifest = buildPdfExportManifest(input);
  const perf = calculateDrivetrainPerformance(input.drivetrainParams);
  const chainMetrics = calculateChainAndTransferMetrics(input.drivetrainParams);
  const { summary, barComparison, aeroMetrics, mdfParts } = manifest;

  // Pré-carrega imagens CAD + banner 60x90 + prancha laser SVG
  const [
    imgCadIso,
    imgCadChain,
    imgCadBottom,
    imgCadRear,
    imgCadBox,
    imgCadShell,
    imgMechCutaway,
    imgMechCloseup,
    bannerDataUrl,
    mdfSvgImg,
  ] = await Promise.all([
    loadImageForPdf('/assets/aistudio/Screenshot_20261123-131921_be2744b3.png'),
    loadImageForPdf('/assets/aistudio/Screenshot_20261123-132010_c894acef.png'),
    loadImageForPdf('/assets/aistudio/Screenshot_20261123-131937_f8cb4674.png'),
    loadImageForPdf('/assets/aistudio/Screenshot_20261123-131951_aead3e1b.png'),
    loadImageForPdf('/assets/aistudio/Screenshot_20261123-131814_2c8688c7.png'),
    loadImageForPdf('/assets/aistudio/Screenshot_20261124-174743_ebaa58b6.png'),
    loadImageForPdf(input.mechanismImages?.cutawaySrc),
    loadImageForPdf(input.mechanismImages?.closeupSrc),
    renderBannerToDataUrl(input.bannerMeta, input.compInputs, summary),
    svgStringToPngForPdf(generateMdfLaserSvg(input.blueprintConfig), 1400, 1150),
  ]);
  const imgShellInitialCad = await loadImageForPdf('/assets/aistudio/Screenshot_20261125-171100_df2a1150.png', 900);
  const imgShellSlicerPetg = await loadImageForPdf('/assets/aistudio/IMG-20261125-WA0041_2__b642669b.jpg', 900);
  const imgShellPrintedPetg = await loadImageForPdf('/assets/aistudio/IMG-20261201-WA0007_2__44ce4740.jpg', 900);
  const imgMotorLabel = await loadImageForPdf('/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg', 900);
  const imgMotorKit = await loadImageForPdf('/assets/aistudio/IMG_20261125_122524076_4196c67b.jpg', 900);
  const imgPrototypeReal = await loadImageForPdf('/assets/aistudio/IMG_20261206_015956184_657a4bb8.jpg', 900);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  let y = MARGIN;

  const drawPageChrome = (sectionSubtitle: string) => {
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, PAGE_W, 10, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.line(MARGIN, 10, PAGE_W - MARGIN, 10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(30, 58, 138);
    doc.text('LOCOMOTIVA T-12 · RELATÓRIO TÉCNICO & DOSSIÊ COMPLETO', MARGIN, 6.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(pdfSafeText(sectionSubtitle), PAGE_W - MARGIN, 6.8, { align: 'right' });
  };

  const startNewPage = (sectionSubtitle: string) => {
    doc.addPage();
    drawPageChrome(sectionSubtitle);
    y = 16;
  };

  const ensureSpace = (neededMm: number, sectionSubtitle: string) => {
    if (y + neededMm > MAX_Y) {
      startNewPage(sectionSubtitle);
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(16, title);
    doc.setFillColor(29, 78, 216);
    doc.rect(MARGIN, y, 3, 7.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafeText(title), MARGIN + 5.5, y + 5.4);
    y += 9;
    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      doc.setTextColor(71, 85, 105);
      const lines = doc.splitTextToSize(pdfSafeText(subtitle), CONTENT_W);
      doc.text(lines, MARGIN, y);
      y += lines.length * 3.8 + 2;
    }
  };

  const drawParagraph = (text: string, fontSize = 8.8, color: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(pdfSafeText(text), CONTENT_W);
    ensureSpace(lines.length * (fontSize * 0.45) + 3, 'Relatório Técnico');
    doc.text(lines, MARGIN, y);
    y += lines.length * (fontSize * 0.45) + 2.5;
  };

  const drawTable = (
    headers: string[],
    widths: number[],
    rows: string[][],
    sectionSubtitle: string,
    rowFontSize = 7.4,
  ) => {
    const drawHeaderRow = () => {
      doc.setFillColor(15, 23, 42);
      doc.rect(MARGIN, y, CONTENT_W, 6.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(255, 255, 255);
      let cx = MARGIN + 2;
      headers.forEach((h, i) => {
        doc.text(pdfSafeText(h), cx, y + 4.4);
        cx += widths[i];
      });
      y += 6.5;
    };

    ensureSpace(14, sectionSubtitle);
    drawHeaderRow();

    rows.forEach((row, rIdx) => {
      const wrappedCells = row.map((cell, ci) =>
        doc.splitTextToSize(pdfSafeText(cell), Math.max(8, widths[ci] - 3.5)),
      );
      const maxLines = Math.max(1, ...wrappedCells.map((c) => c.length));
      const rowH = Math.max(5.5, maxLines * 3.4 + 2.4);

      if (y + rowH > MAX_Y) {
        startNewPage(sectionSubtitle);
        drawHeaderRow();
      }

      doc.setFillColor(rIdx % 2 === 0 ? 255 : 248, rIdx % 2 === 0 ? 255 : 250, rIdx % 2 === 0 ? 255 : 252);
      doc.setDrawColor(226, 232, 240);
      doc.rect(MARGIN, y, CONTENT_W, rowH, 'FD');

      let cx = MARGIN + 2;
      wrappedCells.forEach((cellLines, ci) => {
        doc.setFont('helvetica', ci === 0 ? 'bold' : 'normal');
        doc.setFontSize(rowFontSize);
        doc.setTextColor(ci === 0 ? 15 : 51, ci === 0 ? 23 : 65, ci === 0 ? 42 : 85);
        doc.text(cellLines, cx, y + 4.0);
        cx += widths[ci];
      });
      y += rowH;
    });
    y += 4;
  };

  // ============================================================================
  // PÁGINA 1: CAPA / SUMÁRIO EXECUTIVO + ESPECIFICAÇÕES TÉCNICAS
  // ============================================================================
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, PAGE_W, 38, 'F');
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 38, PAGE_W, 2.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(147, 197, 253);
  doc.text(pdfSafeText(input.bannerMeta.institution.toUpperCase()), MARGIN, 11);

  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('Locomotiva T-12 · Dossiê Completo & Relatório Técnico', MARGIN, 21);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    pdfSafeText(
      `${input.bannerMeta.teamName} · Bitola ${input.compInputs.inspection.trackGaugeMm} mm · Engate Traseiro ${input.compInputs.inspection.couplerHeightMm} mm · Exportado em ${manifest.generatedIsoDate}`,
    ),
    MARGIN,
    29,
  );
  doc.text(
    pdfSafeText(`Relatório Técnico + Todas as 7 Páginas Consolidadas (Simulação: ${summary.totalScore.toFixed(1)} / 50 pts)`),
    MARGIN,
    34.5,
  );

  y = 46;

  // Índice rápido das páginas incluídas neste PDF
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.rect(MARGIN, y, CONTENT_W, 22, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 58, 138);
  doc.text('Conteúdo Consolidado Neste PDF (Relatório + Todas as Páginas):', MARGIN + 3, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(30, 41, 59);
  const indexLeft = manifest.sections.slice(0, 5).map((s) => `${s.title} [${s.sourceTab}]`);
  const indexRight = manifest.sections.slice(5, 10).map((s) => `${s.title} [${s.sourceTab}]`);
  indexLeft.forEach((line, i) => doc.text(pdfSafeText(line), MARGIN + 3, y + 9.2 + i * 2.8));
  indexRight.forEach((line, i) => doc.text(pdfSafeText(line), MARGIN + CONTENT_W / 2 + 2, y + 9.2 + i * 2.8));
  y += 26;

  // KPI strip
  const kpis = [
    { label: 'Motor ALOBRAX 12V', val: '60-100 N·m', sub: '1-1500 rpm (sem impacto)' },
    { label: 'Bateria Li-Ion 12VF', val: '12,0 V · 2,0 Ah', sub: '24,0 Wh embarcados' },
    { label: 'Ponte H + ESP32', val: 'BTS7960 43 A', sub: 'ESP32 30P + DualShock 4' },
    { label: 'Placar Simulado 2026', val: `${summary.totalScore.toFixed(1)} / 50 pts`, sub: `Bitola ${input.compInputs.inspection.trackGaugeMm} mm` },
  ];
  const cardW = (CONTENT_W - 9) / 4;
  kpis.forEach((k, idx) => {
    const kx = MARGIN + idx * (cardW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(kx, y, cardW, 16, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(pdfSafeText(k.label), kx + 2.5, y + 4.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafeText(k.val), kx + 2.5, y + 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(71, 85, 105);
    doc.text(pdfSafeText(k.sub), kx + 2.5, y + 14);
  });
  y += 21;

  drawSectionHeading('1. Sumário Executivo do Projeto');
  drawParagraph(
    `Este documento consolida o relatório técnico estruturado e todas as pranchas da Locomotiva T-12 para o Desafio Cavalos de Ferro 2026 (UFSC Joinville — Hall do Bloco U). O protótipo adota carcaça reduzida por custo impressa em 3D PETG Preto com dimensões reais de ${input.compInputs.inspection.lengthMm.toFixed(0)} × ${input.compInputs.inspection.widthMm.toFixed(0)} × ${input.compInputs.inspection.heightMm.toFixed(0)} mm (Comprimento ${input.compInputs.inspection.lengthMm.toFixed(0)} mm × Largura ${input.compInputs.inspection.widthMm.toFixed(0)} mm × Altura ${input.compInputs.inspection.heightMm.toFixed(0)} mm <= limite de 360 × 220 × 330 mm), bitola oficial de ${input.compInputs.inspection.trackGaugeMm} mm entre centros das rodas (4 rodas de pista R10 Ø ${input.drivetrainParams.wheelDiameterMm.toFixed(1).replace('.0', '')} mm), engate traseiro rígido a ${input.compInputs.inspection.couplerHeightMm} mm, motor ALOBRAX 12V (60–100 N·m) com transmissão em 2 estágios (${input.drivetrainParams.motorPinionTeeth}T Ø ${input.drivetrainParams.motorGearDiameterMm ?? 50} mm -> ${input.drivetrainParams.axleSprocketTeeth}T Ø ${input.drivetrainParams.axleGearDiameterMm ?? 75} mm via Corrente 1 = ${chainMetrics.chain1LengthFlatMm.toFixed(1)}–${chainMetrics.chain1LengthCradleMm.toFixed(1)} mm; transferência 4x4 ${input.drivetrainParams.transferRearTeeth ?? 10}T -> ${input.drivetrainParams.transferFrontTeeth ?? 11}T Ø ${input.drivetrainParams.transferRearDiameterMm ?? 40} mm via Corrente 2 = ${chainMetrics.chain2LengthMm.toFixed(1)} mm), ponte H BTS7960 43A e controle Bluetooth via DOIT ESP32 (30 pinos) + DualShock 4.`,
  );

  // Galeria inicial: Carcaça Inicial 3D -> Reduzida PETG Preto + Protótipo Real + Fotos ALOBRAX
  const imgBoxW = (CONTENT_W - 9) / 4;
  drawFittedImage(doc, imgShellInitialCad, MARGIN, y, imgBoxW, 31, 'Fig. 01 Carcaça Inicial 3D');
  drawFittedImage(doc, imgShellSlicerPetg, MARGIN + imgBoxW + 3, y, imgBoxW, 31, 'Fig. 02 Reduzida Fatiador');
  drawFittedImage(doc, imgShellPrintedPetg, MARGIN + (imgBoxW + 3) * 2, y, imgBoxW, 31, 'Fig. 03 PETG Preto (R$77,60)');
  drawFittedImage(doc, imgPrototypeReal, MARGIN + (imgBoxW + 3) * 3, y, imgBoxW, 31, 'Fig. 04 Protótipo Montado');
  y += 33.5;
  const imgRow2W = (CONTENT_W - 6) / 3;
  drawFittedImage(doc, imgCadIso, MARGIN, y, imgRow2W, 28, 'Fig. 05 CAD Montagem Geral');
  drawFittedImage(doc, imgMotorLabel, MARGIN + imgRow2W + 3, y, imgRow2W, 28, 'Fig. 06 Etiqueta ALOBRAX');
  drawFittedImage(doc, imgMotorKit, MARGIN + (imgRow2W + 3) * 2, y, imgRow2W, 28, 'Fig. 07 Kit 12VF 2,0 Ah');
  y += 32;

  drawSectionHeading('2. Tabela de Especificações Técnicas (Motor, Bateria e Potência)');
  drawTable(
    ['Subsistema', 'Parâmetro', 'Especificação', 'Nota de Engenharia'],
    [44, 34, 34, CONTENT_W - 112],
    [
      ['Motor ALOBRAX 12V', 'Torque Nominal', '60 – 100 N·m', 'Caixa planetária preservada (travar em perfuração sem impacto).'],
      ['Motor ALOBRAX 12V', 'Rotação / Impacto', '1–1500 rpm / 0–3000', 'Desabilitar mecanicamente modo impacto na operação ferroviária.'],
      ['Bateria ALOBRAX', 'Tensão / Capacidade', '12,0 V · 2,0 Ah (24 Wh)', 'Pack Li-Ion 3S embarcado conforme Item 3.h do regulamento.'],
      ['Driver BTS7960', 'Corrente / PWM', '43 A Máx. · 20 kHz', 'Ponte H bidirecional (RPWM/LPWM) com buffer isolador 74HC244.'],
      ['ESP32 + DualShock 4', 'Placa / Rádio', 'DOIT 30P · BT Clássico', 'Rampa slew-rate, modo 50%, freio emergência e failsafe < 350 ms.'],
      [
        `Ponto Atual (${input.drivetrainParams.pwmDutyPercent}% PWM)`,
        'Desempenho Sim.',
        `${perf.linearSpeedKmh.toFixed(2)} km/h · ${perf.estimatedCurrentA.toFixed(1)} A`,
        `Est.1 ${perf.gearRatio.toFixed(2)}:1 | L1=${chainMetrics.chain1LengthCradleMm.toFixed(1)} mm | L2=${chainMetrics.chain2LengthMm.toFixed(1)} mm | Torque ${perf.wheelTorqueNm.toFixed(1)} N·m`,
      ],
    ],
    '1–2. Sumário & Especificações',
  );

  // Alerta modo impacto
  ensureSpace(14, '1–2. Sumário & Especificações');
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(251, 191, 36);
  doc.rect(MARGIN, y, CONTENT_W, 12, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(146, 64, 14);
  doc.text('Restrição Operacional: Travamento do Modo Impacto (0–3000 RPM)', MARGIN + 3, y + 4.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(51, 65, 85);
  doc.text(
    'O anel seletor deve ficar travado em perfuração direta sem impacto para proteger dentes de pinhão, corrente #25 e o BTS7960.',
    MARGIN + 3,
    y + 9.2,
  );

  // ============================================================================
  // PÁGINA 2: DIAGRAMA DE BLOCOS DO HARDWARE & CÁLCULOS VISUAIS
  // ============================================================================
  startNewPage('3. Diagrama de Blocos & Cálculos Visuais');

  drawSectionHeading(
    '3. Diagrama de Blocos do Hardware (ESP32, BTS7960, Bateria e Motor)',
    'Separação entre barramento de potência 12V (até 43 A) e barramento lógico estabilizado de 5V com capacitor anti-brownout.',
  );

  // Diagrama Vetorial Limpo
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(MARGIN, y, CONTENT_W, 56, 'FD');

  const drawDiagramBlock = (
    bx: number,
    by: number,
    bw: number,
    bh: number,
    title: string,
    lines: string[],
    fillRgb: [number, number, number],
    borderRgb: [number, number, number],
  ) => {
    doc.setFillColor(fillRgb[0], fillRgb[1], fillRgb[2]);
    doc.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
    doc.rect(bx, by, bw, bh, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafeText(title), bx + bw / 2, by + 5.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.7);
    doc.setTextColor(51, 65, 85);
    lines.forEach((ln, idx) => {
      doc.text(pdfSafeText(ln), bx + bw / 2, by + 10.5 + idx * 4.2, { align: 'center' });
    });
  };

  // Linha superior (Potência 12V)
  drawDiagramBlock(MARGIN + 5, y + 5, 48, 20, 'Bateria 12V 2,0Ah', ['Li-Ion 3S (24 Wh)', 'Chave 30A + Fusível 35A'], [255, 255, 255], [15, 23, 42]);
  drawDiagramBlock(MARGIN + 67, y + 5, 52, 20, 'Driver Ponte H BTS7960', ['Capacidade 43A · 20 kHz', 'B+/B- -> M+/M- | RPWM/LPWM'], [254, 242, 242], [185, 28, 28]);
  drawDiagramBlock(MARGIN + 131, y + 5, 46, 20, 'Motor ALOBRAX 12V', ['60–100 N·m · 1–1500 rpm', 'Pinhão + Corrente #25'], [255, 251, 235], [180, 83, 9]);

  // Linha inferior (Lógica 5V & BT)
  drawDiagramBlock(MARGIN + 5, y + 32, 48, 19, 'Conversor Buck 5V', ['12V -> 5,00V (3A)', 'Capacitor 470 uF'], [255, 255, 255], [71, 85, 105]);
  drawDiagramBlock(MARGIN + 67, y + 32, 52, 19, 'DOIT ESP32 (30 Pinos)', ['GPIO 25/26 PWM · 27/14 EN', 'Failsafe Bluetooth < 350 ms'], [239, 246, 255], [29, 78, 216]);
  drawDiagramBlock(MARGIN + 131, y + 32, 46, 19, 'Controle DualShock 4', ['Bluetooth Clássico BR/EDR', 'R2/L2 + Modo 50% + Emerg.'], [248, 250, 252], [100, 116, 139]);

  // Conexões entre blocos
  doc.setDrawColor(220, 38, 38);
  doc.setLineWidth(0.7);
  doc.line(MARGIN + 53, y + 15, MARGIN + 67, y + 15); // Bat -> BTS
  doc.line(MARGIN + 119, y + 15, MARGIN + 131, y + 15); // BTS -> Motor
  doc.line(MARGIN + 29, y + 25, MARGIN + 29, y + 32); // Bat -> Buck
  doc.setDrawColor(217, 119, 6);
  doc.line(MARGIN + 53, y + 41.5, MARGIN + 67, y + 41.5); // Buck -> ESP32
  doc.setDrawColor(29, 78, 216);
  doc.line(MARGIN + 93, y + 32, MARGIN + 93, y + 25); // ESP32 -> BTS7960 PWM
  doc.line(MARGIN + 119, y + 41.5, MARGIN + 131, y + 41.5); // ESP32 <-> PS4
  doc.setLineWidth(0.2);

  doc.setFontSize(6.2);
  doc.setTextColor(185, 28, 28);
  doc.text('12V (12AWG)', MARGIN + 60, y + 13.5, { align: 'center' });
  doc.text('M+ / M-', MARGIN + 125, y + 13.5, { align: 'center' });
  doc.setTextColor(29, 78, 216);
  doc.text('PWM / EN', MARGIN + 95, y + 29.5);
  doc.text('Bluetooth', MARGIN + 125, y + 39.8, { align: 'center' });
  y += 61;

  drawSectionHeading(
    '4. Cálculos e Fórmulas Visuais de Engenharia (Com Legenda de Cada Letra)',
    `Valores ao vivo: Est.1 Zp=${input.drivetrainParams.motorPinionTeeth}T (Ø${input.drivetrainParams.motorGearDiameterMm ?? 50}mm)->Zc=${input.drivetrainParams.axleSprocketTeeth}T (Ø${input.drivetrainParams.axleGearDiameterMm ?? 75}mm), Est.2 ${input.drivetrainParams.transferRearTeeth ?? 10}T->${input.drivetrainParams.transferFrontTeeth ?? 11}T (Ø${input.drivetrainParams.transferRearDiameterMm ?? 40}mm), PWM D=${input.drivetrainParams.pwmDutyPercent}%, m=${input.compInputs.inspection.massGrams}g, mu=${input.compInputs.wheelFrictionMu.toFixed(2)}.`,
  );

  const locoMassKg = input.compInputs.inspection.massGrams / 1000;
  const maxSlopeDeg = ((Math.atan(input.compInputs.wheelFrictionMu) * 180) / Math.PI).toFixed(1);
  const ramp15N = (locoMassKg * 9.81 * (Math.sin((15 * Math.PI) / 180) + 0.02 * Math.cos((15 * Math.PI) / 180))).toFixed(1);

  const formulaCards = [
    {
      title: '01. Redução Estágio 1 & Rotação na Roda Traseira',
      eq: `i1 = Zc / Zp = ${input.drivetrainParams.axleSprocketTeeth}/${input.drivetrainParams.motorPinionTeeth} = ${perf.gearRatio.toFixed(2)}:1  |  nr = (Nm × D) / i1 = ${perf.wheelRpm.toFixed(0)} rpm`,
      legend: `i1: relação Estágio 1 | Zc: dentes receptora traseira (${input.drivetrainParams.axleSprocketTeeth}T Ø${input.drivetrainParams.axleGearDiameterMm ?? 75}mm) | Zp: dentes motora (${input.drivetrainParams.motorPinionTeeth}T Ø${input.drivetrainParams.motorGearDiameterMm ?? 50}mm) | Nm: rot. motor | D: PWM | nr: rot. traseira`,
    },
    {
      title: '02. Velocidade Linear no Trilho',
      eq: `v = (nr / 60) × pi × Dr = ${perf.linearSpeedMs.toFixed(2)} m/s  |  V = v × 3,6 = ${perf.linearSpeedKmh.toFixed(2)} km/h`,
      legend: `v: veloc. linear (m/s) | nr: rot. roda | Dr: diâm. pista roda (${(input.drivetrainParams.wheelDiameterMm / 1000).toFixed(4)} m) | V: velocidade em km/h`,
    },
    {
      title: '03. Torque Multiplicado no Eixo',
      eq: `tau_e = tau_m × i1 × eta = ${input.drivetrainParams.motorTorqueNm} × ${perf.gearRatio.toFixed(2)} × ${input.drivetrainParams.drivetrainEfficiency.toFixed(2)} = ${perf.wheelTorqueNm.toFixed(1)} N·m`,
      legend: `tau_e: torque útil no eixo | tau_m: torque motor (${input.drivetrainParams.motorTorqueNm} N·m) | i1: redução Estágio 1 | eta: eficiência corrente #25 (${(input.drivetrainParams.drivetrainEfficiency * 100).toFixed(0)}%)`,
    },
    {
      title: '04. Força do Motor vs. Aderência (trilho)',
      eq: `Fm = tau_e / rr = ${perf.tractiveForceN.toFixed(0)} N  |  Fatr = mu × m × g = ${input.compInputs.wheelFrictionMu.toFixed(2)} × ${locoMassKg.toFixed(2)} × 9,81 = ${summary.adhesionMaxN} N`,
      legend: `Fm: força teórica motor | rr: raio roda (${(input.drivetrainParams.wheelDiameterMm / 2000).toFixed(4)} m) | Fatr: tração útil limite | mu: atrito | m: massa | g: 9,81 m/s²`,
    },
    {
      title: '05. Subida em Rampa & Ângulo Limite (Prova 4.3)',
      eq: `Fr(15°) = m·g·(sen theta + 0,02·cos theta) = ${ramp15N} N  |  theta_máx ≈ arctan(mu) = ${maxSlopeDeg}°`,
      legend: `Fr: força para vencer rampa | theta: ângulo rampa (5°–25°) | fr: atrito rolamento (0,02) | theta_máx: inclinação máx. sem patinar`,
    },
    {
      title: '06. Corrente BTS7960 & Autonomia Bateria',
      eq: `I = Pe / Vb = ${perf.electricalPowerW.toFixed(1)} / ${input.drivetrainParams.batteryVoltageV.toFixed(1)} = ${perf.estimatedCurrentA.toFixed(1)} A (<= 43 A)  |  t_aut ≈ (0,85 × C / I) × 60 = ~${perf.estimatedAutonomyMin.toFixed(0)} min`,
      legend: `I: corrente drenada | Pe: potência elétrica (W) | Vb: tensão bateria (${input.drivetrainParams.batteryVoltageV}V) | C: capacidade (${input.drivetrainParams.batteryCapacityAh} Ah) | t_aut: autonomia`,
    },
    {
      title: '07. Comprimentos da Corrente 1 e Corrente 2 + Transferência 4×4',
      eq: `L1 = ${chainMetrics.chain1LengthFlatMm.toFixed(1)}–${chainMetrics.chain1LengthCradleMm.toFixed(1)} mm (C1=105/108 mm)  |  L2 = ${chainMetrics.chain2LengthMm.toFixed(1)} mm (C2=210 mm)  |  nd = ${chainMetrics.frontWheelRpm.toFixed(0)} rpm (${chainMetrics.axleSpeedMismatchPct.toFixed(1)}% dif.)`,
      legend: `L1: comp. Corrente 1 (D1=${input.drivetrainParams.motorGearDiameterMm ?? 50}mm, D2=${input.drivetrainParams.axleGearDiameterMm ?? 75}mm) | L2: comp. Corrente 2 (D3=D4=${input.drivetrainParams.transferRearDiameterMm ?? 40}mm) | i2=${input.drivetrainParams.transferFrontTeeth ?? 11}/${input.drivetrainParams.transferRearTeeth ?? 10}=${chainMetrics.transferRatioStage2Teeth.toFixed(2)}:1 | Atenção: 10T vs 11T gera ${chainMetrics.axleSpeedMismatchPct.toFixed(1)}% diferença entre eixos (recomendado par igual ou roda livre).`,
    },
  ];

  formulaCards.forEach((fc) => {
    const legLines = doc.splitTextToSize(pdfSafeText(fc.legend), CONTENT_W - 6);
    const boxH = 11.5 + legLines.length * 3.3;
    ensureSpace(boxH + 3, '4. Cálculos & Fórmulas Visuais');
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(MARGIN, y, CONTENT_W, boxH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(30, 58, 138);
    doc.text(pdfSafeText(fc.title), MARGIN + 3, y + 4.5);

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(15, 23, 42);
    doc.text(pdfSafeText(fc.eq), MARGIN + 3, y + 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.0);
    doc.setTextColor(71, 85, 105);
    doc.text(legLines, MARGIN + 3, y + 13);
    y += boxH + 2.5;
  });

  // ============================================================================
  // PÁGINA 3: METODOLOGIA DE MONTAGEM & JUSTIFICATIVA DOS MATERIAIS
  // ============================================================================
  startNewPage('5–6. Metodologia & Justificativa de Materiais');

  drawSectionHeading('5. Metodologia de Montagem Mecânica e Elétrica');
  drawTable(
    ['Frente', 'Etapa', 'Procedimento Técnico Validado em Bancada'],
    [32, 42, CONTENT_W - 74],
    [
      ['Mecânica', '1. Chassi & Carcaça', 'Imprimir carenagem monobloco/Aero-Trem (PETG/ABS) e cortar base/caixa finger-joint em MDF com encaixes rígidos.'],
      ['Mecânica', '2. Rodados (150 mm)', 'Montar coroas nos assentos Ø 17,6 mm e prensar 4 rodas (pista Ø 60,0 / flange Ø 63,5 mm) rigorosamente em bitola 150 mm, pontas Ø 13 mm.'],
      ['Mecânica', '3. Adaptação ALOBRAX', 'Remover gatilho original preservando caixa planetária; soldar cabos 12 AWG direto no motor e travar anel sem impacto.'],
      ['Mecânica', '4. Corrente #25 & Engate', 'Alinhar pinhão ao eixo traseiro (folga 3–5 mm) e instalar engate traseiro metálico a 108 mm para Prova Helpers e Cabo de Guerra.'],
      ['Elétrica', '1. Potência 12V', 'Bateria 12V 2,0 Ah -> Chave Geral 30A -> Fusível 35A -> BTS7960 B+/B- e motor em M+/M- usando silicone 12 AWG.'],
      ['Elétrica', '2. Lógica Anti-Brownout', 'Derivação pós-fusível para Buck DC-DC 5,00V com capacitor 470 uF no VIN do ESP32 e VCC do driver.'],
      ['Elétrica', '3. Sinais & GND Estrela', 'GPIO 25->RPWM, 26->LPWM, 27->R_EN, 14->L_EN; terra comum em estrela no borne B- do BTS7960.'],
      ['Elétrica', '4. Firmware & PS4', 'Gravar MAC no DualShock 4 (SixaxisPairTool), carregar sketch 20 kHz + slew-rate + failsafe e validar em cavalete.'],
    ],
    '5. Metodologia de Montagem',
  );

  drawSectionHeading(
    '6. Justificativa dos Materiais e Componentes Segundo o Regulamento 2026',
    'Como cada material selecionado (MDF, Impressão 3D PETG/ABS, Motor ALOBRAX, Bateria Li-Ion, ESP32/PS4 e Aço 1045) atende aos critérios do desafio.',
  );

  drawTable(
    ['Material / Componente', 'Item do Regulamento', 'Justificativa Técnica'],
    [48, 38, CONTENT_W - 86],
    [
      ['Chassi MDF Finger-Joint (Laser CO2)', '3.a Bitola 150 mm, 3.c Massa <= 8kg', 'Corte ±0,15 mm garante paralelismo absoluto dos mancais em 150 mm, baixo peso estrutural (~450g) liberando orçamento para lastro metálico.'],
      ['Carenagem 3D PETG Preto (Modelo Real)', '3.d–3.g Envelope & Prova 4.1', 'Versão compactada por custo (250×200×180 mm: Comp. 250 mm, Larg. 200 mm, Alt. 180 mm) protege fiação sem peças soltas e resiste ao calor do BTS7960.'],
      ['Motor ALOBRAX 12V (60–100 N·m)', 'Provas 4.2, 4.3, 4.4 e 4.5', `Redução planetária + Estágio 1 (${input.drivetrainParams.motorPinionTeeth}T:${input.drivetrainParams.axleSprocketTeeth}T = ${perf.gearRatio.toFixed(2)}:1) gera ${perf.tractiveForceN.toFixed(0)} N teóricos na roda, com reserva ampla para +20 kg, rampas e 4×4.`],
      ['Bateria Li-Ion 12V 2,0Ah Embarcada', 'Item 3.h (Sem tomada externa)', 'Total autonomia embarcada na baia traseira (centro de gravidade baixo), suportando picos de partida da Ponte H e Buck 5V.'],
      ['ESP32 DOIT 30P + DualShock 4 (PS4)', 'Controle de Patinação (4.2 / 4.4)', 'Gatilhos analógicos R2/L2 permitem dosagem fina de PWM 20 kHz com slew-rate evitando patinagem na arrancada, com failsafe < 350 ms.'],
      ['BTS7960 43A + Eixos Aço 1045 + Engate', 'Item 3.b (Engate 105–110 mm)', 'Driver 43 A evita desarme térmico; eixos aço Ø17,6/13 mm + engate traseiro 108 mm resistem ao cisalhamento no Cabo de Guerra e Helpers.'],
    ],
    '6. Justificativa dos Materiais',
  );

  // ============================================================================
  // PÁGINA 4: SIMULAÇÃO OFICIAL DE PROVAS, INSPEÇÃO & GRÁFICO RECHARTS VETORIAL
  // ============================================================================
  startNewPage('7. Simulação de Provas & Gráfico Comparativo');

  drawSectionHeading(
    '7. Simulador Oficial de Provas (4.1–4.5), Inspeção Técnica e Gráfico Comparativo',
    `Pontuação total simulada: ${summary.totalScore.toFixed(1)} / 50,0 pts · Tração efetiva: ${summary.effectiveTractiveN} N · Limite motor: ${summary.motorMaxForceN} N`,
  );

  // Placar em 6 blocos
  const scoreCards = [
    { t: 'TOTAL FICHA 2', v: `${summary.totalScore.toFixed(1)} / 50`, dark: true },
    { t: '4.1 PROJETO', v: `${summary.projectScore.toFixed(1)} pts`, dark: false },
    { t: '4.2 HELPERS', v: `${summary.helpers.points} pts (+${summary.helpers.maxLoadPassedKg}kg)`, dark: false },
    { t: '4.3 ELEVAÇÃO', v: `${summary.elevation.points} pts (${summary.elevation.maxAnglePassedDeg}°)`, dark: false },
    { t: '4.4 ACELERAÇÃO', v: `${summary.acceleration.points} pts (${summary.acceleration.bestTimeS.toFixed(2)}s)`, dark: false },
    { t: '4.5 CABO GUERRA', v: `${summary.tugOfWar.points} pts (${summary.tugOfWar.outcome})`, dark: false },
  ];
  const scW = (CONTENT_W - 10) / 6;
  scoreCards.forEach((sc, i) => {
    const sx = MARGIN + i * (scW + 2);
    doc.setFillColor(sc.dark ? 15 : 248, sc.dark ? 23 : 250, sc.dark ? 42 : 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(sx, y, scW, 14, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(sc.dark ? 147 : 100, sc.dark ? 197 : 116, sc.dark ? 253 : 139);
    doc.text(pdfSafeText(sc.t), sx + 2, y + 4.5);
    doc.setFontSize(7.6);
    doc.setTextColor(sc.dark ? 255 : 15, sc.dark ? 255 : 23, sc.dark ? 255 : 42);
    doc.text(pdfSafeText(sc.v), sx + 2, y + 10.5);
  });
  y += 18;

  // Tabela Inspeção
  drawTable(
    ['Requisito Inspeção (Item 3)', 'Medido T-12', 'Regulamento 2026', 'Status'],
    [72, 34, 46, CONTENT_W - 152],
    summary.inspection.checks.map((c) => [
      c.label,
      c.measured,
      c.limit,
      c.passed ? '[OK] Aprovado' : `[X] ${c.penaltyNote}`,
    ]),
    '7. Simulação & Inspeção',
  );

  // Gráfico de Barras Comparativo Vetorial (reproduz fielmente RegulationBarChart)
  ensureSpace(78, '7. Simulação & Gráfico Comparativo');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Gráfico Comparativo: Desempenho Simulado T-12 vs. Limite Mínimo Exigido (100%)', MARGIN, y + 4);
  y += 7;

  const chartBoxH = 66;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(MARGIN, y, CONTENT_W, chartBoxH, 'FD');

  const plotL = MARGIN + 12;
  const plotB = y + 50;
  const plotT = y + 8;
  const plotH = plotB - plotT;
  const plotW = CONTENT_W - 20;
  const maxPct = Math.max(250, ...barComparison.map((d) => d.locoPct));

  // Grade horizontal e linha de corte 100%
  [0, 100, 200, 300, 400].forEach((tick) => {
    if (tick > maxPct) return;
    const ty = plotB - (tick / maxPct) * plotH;
    doc.setDrawColor(tick === 100 ? 234 : 226, tick === 100 ? 88 : 232, tick === 100 ? 12 : 240);
    doc.setLineWidth(tick === 100 ? 0.55 : 0.2);
    doc.line(plotL, ty, plotL + plotW, ty);
    doc.setFont('helvetica', tick === 100 ? 'bold' : 'normal');
    doc.setFontSize(6.4);
    doc.setTextColor(tick === 100 ? 194 : 100, tick === 100 ? 65 : 116, tick === 100 ? 12 : 139);
    doc.text(`${tick}%`, plotL - 2, ty + 1.5, { align: 'right' });
  });
  doc.setLineWidth(0.2);

  // Barras azuis / vermelhas
  const slotW = plotW / barComparison.length;
  const barW = Math.min(18, slotW * 0.52);
  barComparison.forEach((d, idx) => {
    const bx = plotL + idx * slotW + (slotW - barW) / 2;
    const bh = Math.max(1.5, (Math.min(d.locoPct, maxPct) / maxPct) * plotH);
    const by = plotB - bh;
    if (d.passedMinimum) {
      doc.setFillColor(29, 78, 216);
    } else {
      doc.setFillColor(225, 29, 72);
    }
    doc.rect(bx, by, barW, bh, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(15, 23, 42);
    doc.text(`${d.locoPct}%`, bx + barW / 2, by - 1.2, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.text(pdfSafeText(d.trial), bx + barW / 2, plotB + 4.2, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(71, 85, 105);
    const shortDisplay = d.locoDisplay.length > 18 ? `${d.locoDisplay.slice(0, 17)}...` : d.locoDisplay;
    doc.text(pdfSafeText(shortDisplay), bx + barW / 2, plotB + 8.0, { align: 'center' });
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(194, 65, 12);
  doc.text('Linha laranja em 100% = Limite Mínimo Obrigatório do Regulamento 2026 | Barras azuis = Desempenho T-12', MARGIN + 4, y + chartBoxH - 2.5);
  y += chartBoxH + 5;

  // ============================================================================
  // PÁGINA 5: DETALHAMENTO DAS PROVAS + DIAGRAMA 2D DAS PROVAS
  // ============================================================================
  startNewPage('8. Tabelas das Provas & Esquema 2D');

  drawSectionHeading(
    '8. Desempenho Detalhado nas Provas Dinâmicas (4.2, 4.3, 4.4 e 4.5)',
    'Prova 4.2 com vagão acoplado ao engate traseiro a 108 mm; Prova 4.3 em rampa 5°–25°; 4.4 em 2500 mm; 4.5 Cabo de Guerra.',
  );

  // Esquema 2D Vetorial das 3 Provas Principais
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(MARGIN, y, CONTENT_W, 38, 'FD');
  const subW = CONTENT_W / 3;

  // 4.2 Tração Helpers (Engate Traseiro)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(30, 58, 138);
  doc.text('4.2 Tração Helpers (Engate Traseiro)', MARGIN + 3, y + 5);
  doc.setDrawColor(71, 85, 105);
  doc.line(MARGIN + 4, y + 30, MARGIN + subW - 4, y + 30);
  doc.setFillColor(226, 232, 240);
  doc.rect(MARGIN + 7, y + 20, 16, 8, 'FD'); // Vagão
  doc.setFillColor(219, 234, 254);
  doc.rect(MARGIN + 28, y + 17, 22, 11, 'FD'); // T-12
  doc.setDrawColor(220, 38, 38);
  doc.line(MARGIN + 23, y + 23, MARGIN + 28, y + 23); // Engate traseiro
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(51, 65, 85);
  doc.text('Vagão (0..+20kg) <-> Engate 108mm <-> T-12 ->', MARGIN + 3, y + 35);

  // 4.3 Rampa
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(109, 40, 217);
  doc.text('4.3 Rampa de Elevação (5°–25°)', MARGIN + subW + 3, y + 5);
  doc.setDrawColor(109, 40, 217);
  doc.line(MARGIN + subW + 6, y + 30, MARGIN + subW * 2 - 6, y + 14);
  doc.setDrawColor(148, 163, 184);
  doc.line(MARGIN + subW + 6, y + 30, MARGIN + subW * 2 - 6, y + 30);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(51, 65, 85);
  doc.text(`Máx. superado: ${summary.elevation.maxAnglePassedDeg}° (2,00 m subida)`, MARGIN + subW + 3, y + 35);

  // 4.5 Cabo de Guerra
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(185, 28, 28);
  doc.text('4.5 Cabo de Guerra (1,2 m vitória)', MARGIN + subW * 2 + 3, y + 5);
  doc.setDrawColor(71, 85, 105);
  doc.line(MARGIN + subW * 2 + 4, y + 30, MARGIN + CONTENT_W - 4, y + 30);
  doc.setFillColor(219, 234, 254);
  doc.rect(MARGIN + subW * 2 + 7, y + 18, 16, 10, 'FD');
  doc.setFillColor(254, 226, 226);
  doc.rect(MARGIN + subW * 2 + 35, y + 18, 16, 10, 'FD');
  doc.setDrawColor(15, 23, 42);
  doc.line(MARGIN + subW * 2 + 23, y + 23, MARGIN + subW * 2 + 35, y + 23);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(51, 65, 85);
  doc.text(`Nossa F=${summary.tugOfWar.ourForceN}N vs Adv=${summary.tugOfWar.opponentForceN}N`, MARGIN + subW * 2 + 3, y + 35);
  y += 43;

  // Tabela Helpers
  drawTable(
    ['Prova 4.2 Helpers', 'Força Exigida', 'Força Disponível', 'Corrente', 'Tempo 2 m', 'Resultado'],
    [32, 26, 28, 24, 24, CONTENT_W - 134],
    summary.helpers.stages.map((st) => [
      st.loadKg === 0 ? 'Vagão vazio' : `+${st.loadKg} kg`,
      `${st.requiredForceN} N`,
      `${st.availableForceN} N`,
      `${st.currentA} A`,
      st.passed ? `${st.estimatedTimeS.toFixed(2)} s` : '--',
      st.passed ? '[OK] Aprovado' : `[X] ${st.limitingFactor}`,
    ]),
    '8. Provas Dinâmicas',
  );

  // Tabela Elevação
  drawTable(
    ['Prova 4.3 Rampa', 'Força Rampa', 'Força Disponível', 'Corrente', 'Tempo 2 m', 'Resultado'],
    [32, 26, 28, 24, 24, CONTENT_W - 134],
    summary.elevation.stages.map((st) => [
      `${st.angleDeg}°`,
      `${st.requiredForceN} N`,
      `${st.availableForceN} N`,
      `${st.currentA} A`,
      st.passed ? `${st.estimatedTimeS.toFixed(2)} s` : '--',
      st.passed ? '[OK] Superado' : `[X] ${st.limitingFactor}`,
    ]),
    '8. Provas Dinâmicas',
  );

  drawParagraph(
    `Resumo 4.4 Aceleração (2500 mm): Tempo ${summary.acceleration.bestTimeS.toFixed(2)} s · Velocidade máxima ${summary.acceleration.peakSpeedKmh.toFixed(1)} km/h · Classificação prevista ${summary.acceleration.projectedRank}º (${summary.acceleration.points} pts).`,
  );
  drawParagraph(
    `Resumo 4.5 Cabo de Guerra: Tração T-12 ${summary.tugOfWar.ourForceN} N vs. adversária ${summary.tugOfWar.opponentForceN} N (massa ${input.compInputs.opponentMassKg} kg) -> ${summary.tugOfWar.outcome} (${summary.tugOfWar.projectedStage}, ${summary.tugOfWar.points} pts).`,
  );

  // ============================================================================
  // PÁGINA 6: BANNER TÉCNICO 60 × 90 CM
  // ============================================================================
  startNewPage('9. Banner Técnico 60 × 90 cm');
  drawSectionHeading(
    '9. Banner Técnico Explicativo da Locomotiva (Formato Original 60 × 90 cm)',
    `Equipe: ${input.bannerMeta.teamName} · Evento: ${input.bannerMeta.institution} · Integrantes: ${input.bannerMeta.captainName}`,
  );

  if (bannerDataUrl) {
    // Aspect ratio 2:3 -> 160 mm × 240 mm cabe exatamente na folha A4 (210 × 297 mm)
    const bW = 160;
    const bH = 240;
    const bx = (PAGE_W - bW) / 2;
    doc.setDrawColor(148, 163, 184);
    doc.rect(bx - 0.5, y - 0.5, bW + 1, bH + 1);
    doc.addImage(bannerDataUrl, 'PNG', bx, y, bW, bH);
  } else {
    drawParagraph('Banner 60x90 cm não pôde ser rasterizado neste dispositivo.');
  }

  // ============================================================================
  // PÁGINA 7: PROJETO MECÂNICO, COTAS CAD & DESENHO REALISTA DE IMPRESSÃO 3D
  // ============================================================================
  startNewPage('10. Mecânica, Cotas & Mecanismo 3D');

  drawSectionHeading(
    '10. Projeto Mecânico, Pranchas CAD e Mecanismo Interno em Impressão 3D',
    'Dimensões oficiais extraídas de D-locomotiva.pdf e D-roda-eixo.pdf com bitola corrigida para 150 mm e detalhamento do trem de força.',
  );

  drawTable(
    ['Documento Técnico', 'Escala / Nota', 'Principais Cotas e Requisitos'],
    [54, 48, CONTENT_W - 102],
    PDF_DRAWINGS.map((d) => [
      d.title,
      d.scaleNote,
      d.dimensions.map((dim) => `${dim.label}: ${dim.value}`).join(' | '),
    ]),
    '10. Projeto Mecânico',
  );

  // Imagens Realistas de Impressão 3D (Cutaway + Close-up)
  const mechW = (CONTENT_W - 4) / 2;
  drawFittedImage(doc, imgMechCutaway, MARGIN, y, mechW, 54, 'Corte 3D Realista: Motor, Engrenagens, Corrente 1/2, Eixos e Rodas');
  drawFittedImage(doc, imgMechCloseup, MARGIN + mechW + 4, y, mechW, 54, `Close-up 3D: Est.1 ${input.drivetrainParams.motorPinionTeeth}T/${input.drivetrainParams.axleSprocketTeeth}T + 4x4 ${input.drivetrainParams.transferRearTeeth ?? 10}T/${input.drivetrainParams.transferFrontTeeth ?? 11}T`);
  y += 58;

  drawTable(
    ['Marc.', 'Componente do Mecanismo', 'Especificação', 'Função no Conjunto'],
    [12, 48, 44, CONTENT_W - 104],
    [
      ['01', 'Motor ALOBRAX 12V', '60–100 N·m · 1–1500 rpm', 'Berço central da carcaça 3D; entrega alto torque controlado por PWM 20 kHz.'],
      ['02', 'Engrenagens (Est. 1 & 4x4)', `${input.drivetrainParams.motorPinionTeeth}T(Ø5cm)->${input.drivetrainParams.axleSprocketTeeth}T(Ø7,5cm) · ${input.drivetrainParams.transferRearTeeth ?? 10}T->${input.drivetrainParams.transferFrontTeeth ?? 11}T`, `Redução primária ${perf.gearRatio.toFixed(2)}:1 no eixo traseiro + transferência 4x4 (Ø 4 cm).`],
      ['03', 'Correntes 1 e 2 (#25)', `L1=${chainMetrics.chain1LengthFlatMm.toFixed(1)}–${chainMetrics.chain1LengthCradleMm.toFixed(1)}mm | L2=${chainMetrics.chain2LengthMm.toFixed(1)}mm`, 'C1 conecta motor ao eixo traseiro; C2 transfere tração 4x4 ao eixo dianteiro.'],
      ['04', 'Eixos Aço 1045 + Mancais', 'Ø 17,6 mm / pontas Ø 13 mm', 'Apoiados em rolamentos 6001ZZ com entre-eixos de 210 mm.'],
      ['05', 'Rodas Perfil R10', `Pista Ø ${input.drivetrainParams.wheelDiameterMm.toFixed(1).replace('.0', '')} · Flange Ø 63,5`, `4 rodas centradas exatamente em bitola ${input.compInputs.inspection.trackGaugeMm} mm no trilho oficial UFSC.`],
      ['06', 'Carcaça Impressão 3D', 'PETG Preto · 250×200×180 mm', 'Modelo real compacto (Comp. 250 · Larg. 200 · Alt. 180 mm) encapsulando eletrônica e transmissão.'],
    ],
    '10. Mecanismo 3D',
  );

  // Miniaturas CAD originais Onshape
  ensureSpace(40, '10. Vistas CAD');
  const cadW = (CONTENT_W - 6) / 3;
  drawFittedImage(doc, imgCadChain, MARGIN, y, cadW, 35, 'CAD Onshape · Transmissão por Corrente');
  drawFittedImage(doc, imgCadBottom, MARGIN + cadW + 3, y, cadW, 35, 'CAD Onshape · Planta Inferior (150 mm)');
  drawFittedImage(doc, imgCadRear, MARGIN + (cadW + 3) * 2, y, cadW, 35, 'CAD Onshape · Compartimento Traseiro 12V');

  // ============================================================================
  // PÁGINA 8: ELETRÔNICA, ESQUEMÁTICO & PINAGEM ESP32 ↔ BTS7960
  // ============================================================================
  startNewPage('11. Eletrônica, BTS7960 & Pinagem ESP32');

  drawSectionHeading(
    '11. Arquitetura Elétrica, Ponte H BTS7960, Pinagem ESP32 e Controle DualShock 4',
    'Esquema de ligação entre bateria 12V 2,0 Ah, conversor Buck 5V (capacitor 470 uF), módulo ESP32 DOIT 30 pinos e ponte H de 43 A.',
  );

  drawTable(
    ['ESP32 DOIT (30P)', 'Módulo BTS7960', 'Tipo', 'Tensão', 'Função no Sistema'],
    [32, 34, 22, 32, CONTENT_W - 120],
    PINOUT_CONNECTIONS.map((p) => [p.esp32Pin, p.bts7960Pin, p.signalType, p.voltage, p.functionDesc]),
    '11. Pinagem Eletrônica',
  );

  drawSectionHeading('Mapeamento de Comandos Wireless (Controle PlayStation 4 -> Ponte H)');
  drawTable(
    ['Comando DualShock 4', 'Ação no Firmware ESP32', 'Segurança & Limitação'],
    [46, 62, CONTENT_W - 108],
    [
      ['Gatilho Analógico R2', 'Aceleração proporcional à frente (RPWM)', `Zona morta <= ${input.firmwareConfig.deadzone}; rampa slew-rate ${input.firmwareConfig.slewStepPerCycle}/ciclo.`],
      ['Gatilho Analógico L2', 'Marcha à ré proporcional (LPWM)', 'Bloqueio anti-reversão: impede inversão brusca enquanto R2 > 0.'],
      ['Botão Quadrado [Quad]', 'Alterna Modo Manobra (50% potência máx.)', 'Ideal para acoplamento no engate traseiro sem choque mecânico.'],
      ['Botão Círculo [Circ]', 'Freio Dinâmico / Parada de Emergência', 'Zera PWM mantendo R_EN/L_EN ativos para frenagem imediata.'],
      ['Perda de Sinal BT', 'Failsafe Automático', `Zera saída e desabilita ponte H em <= ${input.firmwareConfig.failsafeTimeoutMs} ms.`],
    ],
    '11. Mapeamento DualShock 4',
  );

  // ============================================================================
  // PÁGINA 9+: FIRMWARE ESP32 (ARDUINO / C++)
  // ============================================================================
  startNewPage('12. Firmware ESP32 + DualShock 4');

  drawSectionHeading(
    '12. Código-Fonte Completo do Firmware ESP32 (Arduino / PlatformIO)',
    `MAC PS4: ${input.firmwareConfig.ps4MacAddress} · PWM: ${input.firmwareConfig.pwmFrequencyHz} Hz · Zona morta: ${input.firmwareConfig.deadzone} · Slew: ${input.firmwareConfig.slewStepPerCycle} · Failsafe: ${input.firmwareConfig.failsafeTimeoutMs} ms`,
  );

  const fwLines = generateFirmwareCode(input.firmwareConfig).split('\n');
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(15, 23, 42);

  fwLines.forEach((rawLine, idx) => {
    const lineText = pdfSafeText(`${String(idx + 1).padStart(3, '0')} | ${rawLine}`);
    const wrapped = doc.splitTextToSize(lineText, CONTENT_W - 4);
    if (y + wrapped.length * 3.1 > MAX_Y) {
      startNewPage('12. Firmware ESP32 (cont.)');
      doc.setFont('courier', 'normal');
      doc.setFontSize(6.6);
      doc.setTextColor(15, 23, 42);
    }
    doc.setFillColor(248, 250, 252);
    doc.rect(MARGIN, y - 2.4, CONTENT_W, wrapped.length * 3.1 + 0.6, 'F');
    doc.text(wrapped, MARGIN + 2, y);
    y += wrapped.length * 3.1 + 0.6;
  });

  // ============================================================================
  // PÁGINA 10: PLANTA DE CONSTRUÇÃO (MDF + CARENAGEM 3D AERO-TREM)
  // ============================================================================
  startNewPage('13. Planta de Construção MDF + 3D');

  drawSectionHeading(
    '13. Planta de Construção Executiva (Base MDF Finger-Joint + Carcaça 3D Avião / Trem-Bala)',
    `Perfil: ${input.blueprintConfig.aeroProfile} · Chapa MDF: ${input.blueprintConfig.mdfThicknessMm} mm (Kerf ${input.blueprintConfig.laserKerfMm} mm) · Parede 3D: ${input.blueprintConfig.shellWallMm} mm`,
  );

  drawParagraph(
    `Envelope final: ${aeroMetrics.totalLengthMm} × ${aeroMetrics.totalWidthMm} × ${aeroMetrics.totalHeightAboveRailMm} mm (Regulamento <= 360 × 220 × 330 mm) | Arrasto estimado Cd ~ ${aeroMetrics.estimatedCd.toFixed(2)} (Área frontal ${aeroMetrics.frontalAreaCm2} cm²) | Massas estruturais estimadas: MDF ${aeroMetrics.estimatedMdfMassGrams} g + Impressão 3D PETG/ABS ${aeroMetrics.estimated3dPrintGrams} g | Base MDF ${CHASSIS_CONSTANTS.baseLengthMm} × ${CHASSIS_CONSTANTS.baseWidthMm} mm com entre-eixos ${CHASSIS_CONSTANTS.axleOffsetXMm * 2} mm.`,
  );

  // Prancha Laser MDF + Vistas da Planta
  const bpW = (CONTENT_W - 4) / 2;
  drawFittedImage(doc, mdfSvgImg, MARGIN, y, bpW, 68, `Prancha Corte a Laser MDF ${input.blueprintConfig.mdfThicknessMm} mm (Escala proporc.)`);
  drawFittedImage(doc, imgCadShell, MARGIN + bpW + 4, y, bpW, 32.5, 'Carenagem 3D Aerodinâmica (PETG/ABS · 4x M4)');
  drawFittedImage(doc, imgCadBox, MARGIN + bpW + 4, y + 35.5, bpW, 32.5, 'Encaixes Finger-Joint em MDF Corte Laser CO2');
  y += 73;

  drawTable(
    ['Peça Estrutural MDF', 'Qtd', 'Dimensões (mm)', 'Encaixes e Função'],
    [46, 12, 34, CONTENT_W - 92],
    mdfParts.map((mp) => [
      mp.name,
      `${mp.qty}x`,
      `${mp.widthMm}×${mp.heightMm}×${mp.thicknessMm}`,
      `${mp.joints} — ${mp.role}`,
    ]),
    '13. Planta de Construção',
  );

  // ============================================================================
  // PÁGINA 11+: BOM COMPLETA, 8 FASES DE OBRA & DIAGNÓSTICO
  // ============================================================================
  startNewPage('14. BOM, 8 Fases & Diagnóstico');

  drawSectionHeading(
    `14. Lista de Materiais (BOM), 8 Fases de Obra (${manifest.checklistDone}/${manifest.checklistTotal} concluídas) & Diagnóstico`,
  );

  drawTable(
    ['Componente (BOM)', 'Categoria', 'Especificação', 'Qtd', 'Notas de Oficina'],
    [40, 28, 48, 14, CONTENT_W - 130],
    BOM_ITEMS.map((item) => [item.name, item.category, item.specification, item.qty, item.notes]),
    '14. Lista de Materiais (BOM)',
    6.9,
  );

  drawSectionHeading('Checklist Completo de Construção e Comissionamento (8 Fases)');
  const phaseRows: string[][] = [];
  const completedSteps = input.completedChecklistSteps ?? {};
  CONSTRUCTION_PHASES.forEach((ph) => {
    const checksText = ph.checklist
      .map((step, idx) => `${completedSteps[`${ph.id}-${idx}`] ? '[OK]' : '[ ]'} ${step}`)
      .join(' | ');
    phaseRows.push([
      `Fase 0${ph.phase}: ${ph.title}`,
      checksText,
      ph.criticalTolerance,
    ]);
  });

  drawTable(
    ['Fase de Construção', 'Verificações de Bancada', 'Tolerância Crítica'],
    [44, 92, CONTENT_W - 136],
    phaseRows,
    '14. Fases de Montagem',
    6.8,
  );

  drawSectionHeading('Matriz de Diagnóstico de Falhas em Bancada');
  drawTable(
    ['Sintoma Observado', 'Sev.', 'Causa Provável', 'Ação Corretiva'],
    [46, 16, 54, CONTENT_W - 116],
    DIAGNOSTICS_MATRIX.map((d) => [d.symptom, d.severity, d.cause, d.solution]),
    '14. Matriz de Diagnóstico',
    6.9,
  );

  // Rodapé com numeração em todas as páginas
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(MARGIN, PAGE_H - 12, PAGE_W - MARGIN, PAGE_H - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      pdfSafeText(
        `Locomotiva T-12 · Cavalos de Ferro 2026 (UFSC Joinville) · Bitola ${input.compInputs.inspection.trackGaugeMm} mm`,
      ),
      MARGIN,
      PAGE_H - 7,
    );
    doc.text(`Página ${p} de ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 7, { align: 'right' });
  }

  // Referência ao índice de CAD no manifesto (garantindo uso completo de assets se necessário)
  void CAD_AND_PHOTO_ASSETS;

  doc.save(manifest.fileName);
  return {
    pageCount: totalPages,
    fileName: manifest.fileName,
  };
}
