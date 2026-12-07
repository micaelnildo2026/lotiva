import { clamp } from './locomotiveMath';

export interface BlueprintConfig {
  mdfThicknessMm: 3 | 4 | 6;
  laserKerfMm: number;
  shellWallMm: number;
  trackGaugeMm: number;
  couplerHeightMm: number;
  aeroProfile: 'shinkansen-jet' | 'supersonic-wedge';
}

export interface FuselageStation {
  xMm: number; // +177 nariz até -177 cauda
  halfWidthMm: number; // até 108 mm (largura total 216 mm <= 220 mm)
  roofHeightMm: number; // acima da base inferior da carcaça
  bellyCutMm: number; // altura inferior da borda da carenagem
  canopyHeightMm: number; // saliência da cabine estilo caça/avião
}

export interface MdfPartSpec {
  id: string;
  name: string;
  qty: number;
  widthMm: number;
  heightMm: number;
  thicknessMm: number;
  role: string;
  joints: string;
}

export interface AeroMetrics {
  totalLengthMm: number;
  totalWidthMm: number;
  totalHeightAboveRailMm: number;
  wheelClearanceMm: number;
  estimatedCd: number;
  frontalAreaCm2: number;
  estimated3dPrintGrams: number;
  estimatedMdfMassGrams: number;
  passesRegulationEnvelope: boolean;
}

export const DEFAULT_BLUEPRINT_CONFIG: BlueprintConfig = {
  mdfThicknessMm: 6,
  laserKerfMm: 0.15,
  shellWallMm: 3.2,
  trackGaugeMm: 150,
  couplerHeightMm: 108,
  aeroProfile: 'shinkansen-jet',
};

// Cotas estruturais fixas compatíveis com D-locomotiva.pdf, D-roda-eixo.pdf e Regulamento 2026
export const CHASSIS_CONSTANTS = {
  baseLengthMm: 340, // Base MDF interna (carcaça externa avança até 354 mm <= 360 mm)
  baseWidthMm: 132, // Encaixa no vão interno (136 mm) entre as rodas (bitola 150 mm)
  sideRailHeightMm: 64,
  axleOffsetXMm: 105, // Entre-eixos = 210 mm
  axleCenterFromRailMm: 30.0, // Raio da pista Ø 60 mm
  wheelOuterDiaMm: 63.5, // Flange sobre pista Ø 60 mm
  wheelWidthMm: 14.3,
  bearingBoreDiaMm: 13.0, // Ponta do eixo D-roda-eixo.pdf
  baseBottomClearanceMm: 22.0, // Altura livre do fundo da placa MDF acima do trilho
  fingerWidthMm: 16.0, // Largura padrão dos dentes de encaixe finger-joint
};

export function getMdfPartsList(cfg: BlueprintConfig): MdfPartSpec[] {
  const t = cfg.mdfThicknessMm;
  return [
    {
      id: 'mdf-base',
      name: 'Placa Base Principal do Chassi',
      qty: 1,
      widthMm: 340,
      heightMm: 132,
      thicknessMm: t,
      role: 'Espinha dorsal estrutural; sustenta berço do motor, engates e fixações M4 da carcaça 3D.',
      joints: `6 rasgo-espigas laterais (16×${t} mm) + 4 rasgos de cavernas + 4 furos M4 Ø 4,2 mm`,
    },
    {
      id: 'mdf-longarina',
      name: 'Longarinas Laterais com Mancais',
      qty: 2,
      widthMm: 340,
      heightMm: 64,
      thicknessMm: t,
      role: 'Suporta rolamentos Ø 13 mm dos eixos dianteiro e traseiro garantindo bitola 150 mm.',
      joints: `Dentes inferiores macho (16×${t} mm) + 2 furos Ø 13 mm (ou Ø 22 mm p/ rolamento 6001)`,
    },
    {
      id: 'mdf-caverna',
      name: 'Cavernas Transversais (Engates Diant./Tras.)',
      qty: 2,
      widthMm: 132,
      heightMm: 64,
      thicknessMm: t,
      role: 'Travamento transversal anti-torção e suporte rígido do engate a 108 mm do trilho.',
      joints: 'Encaixe meia-madeira nas longarinas + aba inferior na placa base',
    },
    {
      id: 'mdf-berco',
      name: 'Berço Duplo do Motor ALOBRAX 12V',
      qty: 2,
      widthMm: 118,
      heightMm: 56,
      thicknessMm: t,
      role: 'Abraça a caixa planetária cilíndrica da parafusadeira mantendo alinhamento da corrente #25.',
      joints: 'Sela semicircular Ø 44 mm + espigas na base + passagens para abraçadeira inox/nylon',
    },
    {
      id: 'mdf-deck',
      name: 'Deck Superior Isolado (ESP32 + BTS7960 + Bateria)',
      qty: 1,
      widthMm: 185,
      heightMm: 118,
      thicknessMm: t,
      role: 'Segundo pavimento interno para bateria 12V 2,0Ah, driver BTS7960 43A e caixa do ESP32.',
      joints: 'Apoio sobre os ombros superiores das cavernas e berço central com travas rápidas',
    },
  ];
}

/**
 * Gera estações longitudinais (mm) definindo o perfil aerodinâmico avião + trem-bala (Shinkansen).
 * xMm vai de +177 mm (ponta do nariz) até -177 mm (cauda com difusor/turbinas).
 */
export function buildAerodynamicShellProfile(cfg: BlueprintConfig): FuselageStation[] {
  const stations: FuselageStation[] = [];
  const count = 24;
  const halfLen = 177; // 354 mm total (<= 360 mm)
  const wedgeFactor = cfg.aeroProfile === 'supersonic-wedge' ? 1.25 : 1.0;

  for (let i = 0; i <= count; i++) {
    const u = i / count; // 0 (nariz) -> 1 (cauda)
    const xMm = halfLen - u * (2 * halfLen);

    // Largura aerodinâmica estilo fuselagem: nariz afunilado até largura máxima 216 mm (halfWidth=108 mm)
    let widthRatio: number;
    if (u < 0.32) {
      widthRatio = Math.pow(u / 0.32, 0.52);
    } else if (u < 0.85) {
      widthRatio = 1.0;
    } else {
      // Leve estreitamento aerodinâmico de saída (boat-tail) na cauda
      const tailT = (u - 0.85) / 0.15;
      widthRatio = 1.0 - 0.12 * tailT * tailT;
    }
    const halfWidthMm = Number((clamp(14 + 94 * widthRatio, 14, 108)).toFixed(2));

    // Curva dorsal contínua tipo bico de pato Shinkansen + cabine de avião
    let roofBase: number;
    if (u < 0.48) {
      const noseU = u / 0.48;
      roofBase = 24 + 104 * Math.pow(Math.sin((noseU * Math.PI) / 2), 0.78 * wedgeFactor);
    } else {
      const aftU = (u - 0.48) / 0.52;
      roofBase = 128 - 10 * Math.pow(aftU, 1.8);
    }

    // Bolha do canopy de aeronave (entre u=0.20 e u=0.62)
    let canopyHeightMm = 0;
    if (u >= 0.18 && u <= 0.62) {
      const cu = (u - 0.18) / (0.62 - 0.18);
      canopyHeightMm = 26 * Math.sin(cu * Math.PI);
    }

    const roofHeightMm = Number((roofBase + canopyHeightMm).toFixed(2));
    // Recorte inferior acompanha base MDF (y=22mm sobre trilho), levantando suavemente no nariz tipo splitter
    const bellyCutMm = u < 0.12 ? Number((14 * (1 - u / 0.12)).toFixed(2)) : 0;

    stations.push({
      xMm: Number(xMm.toFixed(2)),
      halfWidthMm,
      roofHeightMm,
      bellyCutMm,
      canopyHeightMm: Number(canopyHeightMm.toFixed(2)),
    });
  }

  return stations;
}

export function computeAeroMetrics(cfg: BlueprintConfig): AeroMetrics {
  const stations = buildAerodynamicShellProfile(cfg);
  const maxHalfW = Math.max(...stations.map((s) => s.halfWidthMm));
  const maxRoof = Math.max(...stations.map((s) => s.roofHeightMm));
  const totalWidthMm = Number((maxHalfW * 2).toFixed(1));
  const totalLengthMm = 354;
  // Base da carcaça encaixa na base MDF a 32 mm do trilho -> topo máximo ~ 32 + 154 = 186 mm (<= 330 mm)
  const totalHeightAboveRailMm = Number((32 + maxRoof).toFixed(1));
  const wheelClearanceMm = Number(((cfg.trackGaugeMm - 132) / 2 - 7.15).toFixed(2));
  const estimatedCd = cfg.aeroProfile === 'supersonic-wedge' ? 0.21 : 0.24;
  const frontalAreaCm2 = Number(((totalWidthMm * totalHeightAboveRailMm * 0.72) / 100).toFixed(1));

  // Estimativa de filamento PETG/ABS (parede configurada + 25% infill interno reforço)
  const shellVolCm3 = (35.4 * 21.6 * 1.45) * (cfg.shellWallMm / 3.2) * 0.42;
  const estimated3dPrintGrams = Number((shellVolCm3 * 1.24).toFixed(0));

  // Massa aproximada das chapas de MDF (densidade ~0.75 g/cm³)
  const mdfAreaCm2 = 34 * 13.2 + 2 * (34 * 6.4) + 2 * (13.2 * 6.4) + 2 * (11.8 * 5.6) + 18.5 * 11.8;
  const estimatedMdfMassGrams = Number((mdfAreaCm2 * (cfg.mdfThicknessMm / 10) * 0.75).toFixed(0));

  const passesRegulationEnvelope =
    totalWidthMm <= 220 &&
    totalLengthMm <= 360 &&
    totalHeightAboveRailMm <= 330 &&
    Math.abs(cfg.trackGaugeMm - 150) <= 1.5 &&
    cfg.couplerHeightMm >= 105 &&
    cfg.couplerHeightMm <= 110;

  return {
    totalLengthMm,
    totalWidthMm,
    totalHeightAboveRailMm,
    wheelClearanceMm,
    estimatedCd,
    frontalAreaCm2,
    estimated3dPrintGrams,
    estimatedMdfMassGrams,
    passesRegulationEnvelope,
  };
}

/**
 * Gera prancha SVG 1:1 em milímetros para corte a laser direto do chassi de MDF com encaixes finger-joint.
 * Camada vermelha (#dc2626): corte passante | Camada azul (#1d4ed8): gravação/identificação.
 */
export function generateMdfLaserSvg(cfg: BlueprintConfig): string {
  const t = cfg.mdfThicknessMm;
  const k = clamp(cfg.laserKerfMm, 0, 0.4);
  const slotW = Number((t - k).toFixed(2));
  const tabSpan = 16;

  // Slots de encaixe ao longo da base 340 x 132 mm (y=12 e y=120 dentro de placa 132 mm de altura)
  const slotXs = [35, 95, 162, 228, 288];
  const baseSlotsSvg = slotXs
    .map(
      (sx) =>
        `<rect x="${20 + sx}" y="${20 + 6}" width="${tabSpan}" height="${slotW}" fill="none" stroke="#dc2626" stroke-width="0.25"/>` +
        `<rect x="${20 + sx}" y="${20 + 132 - 6 - slotW}" width="${tabSpan}" height="${slotW}" fill="none" stroke="#dc2626" stroke-width="0.25"/>`,
    )
    .join('\n    ');

  // Recortes para as 4 rodas (pista Ø 60 mm / flange Ø 63,5 mm em bitola 150 mm -> x = 190 ± 105 mm -> 85 mm e 295 mm relativo à placa)
  const wheelCutoutsSvg = [65, 275]
    .map(
      (wx) =>
        `<rect x="${20 + wx - 42}" y="20" width="84" height="16" fill="none" stroke="#dc2626" stroke-width="0.25"/>` +
        `<rect x="${20 + wx - 42}" y="${20 + 132 - 16}" width="84" height="16" fill="none" stroke="#dc2626" stroke-width="0.25"/>`,
    )
    .join('\n    ');

  // Furos M4 de fixação da carcaça 3D
  const m4HolesSvg = [
    [55, 28],
    [55, 104],
    [285, 28],
    [285, 104],
  ]
    .map(
      ([hx, hy]) =>
        `<circle cx="${20 + hx}" cy="${20 + hy}" r="2.1" fill="none" stroke="#dc2626" stroke-width="0.25"/>`,
    )
    .join('\n    ');

  // Longarinas 340 x 64 mm (2 peças abaixo da base com dentes finger-joint contínuos em contorno único)
  const railSvg = (offsetY: number, label: string) => {
    const reversedTabs = [...slotXs]
      .reverse()
      .map(
        (sx) =>
          `L ${20 + sx + tabSpan} ${offsetY + 64} L ${20 + sx + tabSpan} ${offsetY + 64 + t} L ${20 + sx} ${offsetY + 64 + t} L ${20 + sx} ${offsetY + 64}`,
      )
      .join(' ');
    return `
    <path d="M 20 ${offsetY} L 360 ${offsetY} L 360 ${offsetY + 64} ${reversedTabs} L 20 ${offsetY + 64} Z" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <!-- Mancais Ø 13 mm (ou alojamento 22 mm rolamento) nos dois eixos (entre-eixos 210 mm) -->
    <circle cx="${20 + 65}" cy="${offsetY + 46}" r="6.5" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <circle cx="${20 + 275}" cy="${offsetY + 46}" r="6.5" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <!-- Encaixes das cavernas transversais -->
    <rect x="${20 + 18}" y="${offsetY}" width="${slotW}" height="32" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <rect x="${20 + 322 - slotW}" y="${offsetY}" width="${slotW}" height="32" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <text x="190" y="${offsetY + 28}" text-anchor="middle" font-family="monospace" font-size="6" fill="#1d4ed8">${label} (340×64 mm · MDF ${t}mm)</text>`;
  };

  // Cavernas transversais (132 x 64 mm) e Berço ALOBRAX (118 x 56 mm) à direita
  const bulkheadSvg = (ox: number, oy: number, label: string) => `
    <rect x="${ox}" y="${oy}" width="132" height="64" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <rect x="${ox + 6}" y="${oy + 32}" width="${slotW}" height="32" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <rect x="${ox + 132 - 6 - slotW}" y="${oy + 32}" width="${slotW}" height="32" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <circle cx="${ox + 66}" cy="${oy + 22}" r="3.2" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <text x="${ox + 66}" y="${oy + 45}" text-anchor="middle" font-family="monospace" font-size="5" fill="#1d4ed8">${label} (Engate 108mm)</text>`;

  const cradleSvg = (ox: number, oy: number, label: string) => `
    <path d="M ${ox} ${oy} L ${ox + 36} ${oy} A 23 23 0 0 0 ${ox + 82} ${oy} L ${ox + 118} ${oy} L ${ox + 118} ${oy + 56} L ${ox} ${oy + 56} Z" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <text x="${ox + 59}" y="${oy + 42}" text-anchor="middle" font-family="monospace" font-size="5" fill="#1d4ed8">${label} (Motor ALOBRAX Ø44)</text>`;

  const deckSvg = (ox: number, oy: number) => `
    <rect x="${ox}" y="${oy}" width="185" height="118" rx="4" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <circle cx="${ox + 16}" cy="${oy + 16}" r="2.1" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <circle cx="${ox + 169}" cy="${oy + 16}" r="2.1" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <circle cx="${ox + 16}" cy="${oy + 102}" r="2.1" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <circle cx="${ox + 169}" cy="${oy + 102}" r="2.1" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <rect x="${ox + 72}" y="${oy + 44}" width="42" height="16" rx="2" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <text x="${ox + 92}" y="${oy + 84}" text-anchor="middle" font-family="monospace" font-size="5.5" fill="#1d4ed8">DECK ELETRÔNICA &amp; BATERIA 185 × 118 mm (MDF ${t}mm)</text>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="560mm" height="460mm" viewBox="0 0 560 460">
  <title>Planta Corte a Laser MDF ${t}mm — Locomotiva T-12 (Bitola 150mm)</title>
  <rect x="0" y="0" width="560" height="460" fill="#ffffff"/>
  <g id="legenda">
    <text x="20" y="12" font-family="monospace" font-size="6.5" fill="#1d4ed8">CHASSI MDF ${t} mm (KERF ${k} mm) | BITOLA 150 mm | CORTE: VERMELHO | GRAVAÇÃO: AZUL</text>
  </g>
  <g id="placa-base">
    <rect x="20" y="20" width="340" height="132" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    ${baseSlotsSvg}
    ${wheelCutoutsSvg}
    ${m4HolesSvg}
    <!-- Abertura central passagem corrente e motor -->
    <rect x="135" y="42" width="110" height="88" rx="4" fill="none" stroke="#dc2626" stroke-width="0.25"/>
    <text x="190" y="88" text-anchor="middle" font-family="monospace" font-size="6" fill="#1d4ed8">BASE PRINCIPAL 340 × 132 mm (MDF ${t}mm)</text>
  </g>
  <g id="longarinas">
    ${railSvg(172, 'LONGARINA ESQUERDA')}
    ${railSvg(262, 'LONGARINA DIREITA')}
  </g>
  <g id="deck-eletronica">
    ${deckSvg(20, 332)}
  </g>
  <g id="cavernas-e-bercos">
    ${bulkheadSvg(395, 20, 'CAVERNA DIANTEIRA')}
    ${bulkheadSvg(395, 102, 'CAVERNA TRASEIRA')}
    ${cradleSvg(395, 184, 'BERÇO MOTOR 1')}
    ${cradleSvg(395, 256, 'BERÇO MOTOR 2')}
  </g>
</svg>`;
}
