import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BLUEPRINT_CONFIG,
  getMdfPartsList,
  buildAerodynamicShellProfile,
  computeAeroMetrics,
  generateMdfLaserSvg,
} from './locomotiveBlueprint';

test('computeAeroMetrics valida dimensões dentro do Regulamento 2026 com bitola 150 mm', () => {
  const metrics = computeAeroMetrics(DEFAULT_BLUEPRINT_CONFIG);
  assert.equal(metrics.passesRegulationEnvelope, true);
  assert.ok(metrics.totalWidthMm <= 220, 'Largura deve respeitar limite <= 220 mm');
  assert.ok(metrics.totalLengthMm <= 360, 'Comprimento deve respeitar limite <= 360 mm');
  assert.ok(metrics.totalHeightAboveRailMm <= 330, 'Altura deve respeitar limite <= 330 mm');
  assert.ok(metrics.estimatedCd < 0.3, 'Coeficiente de arrasto aerodinâmico deve ser < 0.30');
  assert.ok(metrics.wheelClearanceMm > 0, 'Deve haver folga livre entre base MDF e rodas na bitola 150 mm');
});

test('buildAerodynamicShellProfile afunila nariz e integra bolha de canopy de aeronave', () => {
  const stations = buildAerodynamicShellProfile(DEFAULT_BLUEPRINT_CONFIG);
  assert.ok(stations.length >= 20);
  const nose = stations[0];
  const mid = stations[Math.floor(stations.length * 0.45)];
  assert.ok(nose.halfWidthMm < mid.halfWidthMm, 'Nariz deve ser mais estreito que a seção central');
  assert.ok(nose.roofHeightMm < mid.roofHeightMm, 'Nariz deve ter perfil baixo estilo trem-bala/avião');
  assert.ok(mid.canopyHeightMm > 5, 'Seção central frontal deve conter elevação de canopy aeronáutico');
});

test('getMdfPartsList e generateMdfLaserSvg refletem espessura do MDF e kerf configurados', () => {
  const cfg = { ...DEFAULT_BLUEPRINT_CONFIG, mdfThicknessMm: 3 as const, laserKerfMm: 0.2 };
  const parts = getMdfPartsList(cfg);
  assert.equal(parts.length, 5);
  assert.ok(parts.every((p) => p.thicknessMm === 3));

  const svg = generateMdfLaserSvg(cfg);
  assert.match(svg, /width="560mm" height="460mm"/);
  assert.match(svg, /MDF 3 mm \(KERF 0\.2 mm\)/);
  assert.match(svg, /BASE PRINCIPAL 340 × 132 mm/);
  assert.match(svg, /LONGARINA ESQUERDA/);
  assert.match(svg, /BERÇO MOTOR 1/);
  assert.match(svg, /DECK ELETRÔNICA &amp; BATERIA 185 × 118 mm/);
});
