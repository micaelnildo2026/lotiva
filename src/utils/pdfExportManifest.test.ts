import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPdfExportManifest, pdfSafeText } from './pdfExportManifest';
import { DEFAULT_DRIVETRAIN_PARAMS } from './locomotiveMath';
import { DEFAULT_COMPETITION_INPUTS } from './competitionSim';
import { DEFAULT_BLUEPRINT_CONFIG } from './locomotiveBlueprint';
import { DEFAULT_BANNER_METADATA } from './bannerRenderer';

test('buildPdfExportManifest inclui relatório e todas as 7 abas da plataforma', () => {
  const manifest = buildPdfExportManifest({
    drivetrainParams: DEFAULT_DRIVETRAIN_PARAMS,
    compInputs: DEFAULT_COMPETITION_INPUTS,
    bannerMeta: DEFAULT_BANNER_METADATA,
    firmwareConfig: {
      ps4MacAddress: '1A:2B:3C:4D:5E:6F',
      pwmFrequencyHz: 20000,
      deadzone: 15,
      slewStepPerCycle: 8,
      failsafeTimeoutMs: 300,
    },
    blueprintConfig: DEFAULT_BLUEPRINT_CONFIG,
    completedChecklistSteps: { 'fase-1-0': true, 'fase-2-1': true },
  });

  assert.equal(manifest.sections.length, 10);
  const tabsCovered = new Set(manifest.sections.map((s) => s.sourceTab));
  assert.ok(tabsCovered.has('Relatório'));
  assert.ok(tabsCovered.has('Provas 2D/3D'));
  assert.ok(tabsCovered.has('Banner 60×90'));
  assert.ok(tabsCovered.has('Mecânica'));
  assert.ok(tabsCovered.has('Eletrônica'));
  assert.ok(tabsCovered.has('Firmware'));
  assert.ok(tabsCovered.has('Planta & Obra'));

  assert.equal(manifest.checklistDone, 2);
  assert.ok(manifest.bomCount >= 14);
  assert.ok(manifest.firmwareLineCount > 100);
  assert.ok(manifest.barComparison.length === 6);
});

test('pdfSafeText converte símbolos matemáticos preservando acentuação em português', () => {
  const converted = pdfSafeText('Tração μ=0,34 · θ≤15° → Aprovado ● 10kΩ CO₂');
  assert.ok(converted.includes('Tração'));
  assert.ok(converted.includes('mu=0,34'));
  assert.ok(converted.includes('theta<=15°'));
  assert.ok(converted.includes('-> Aprovado [OK]'));
  assert.ok(converted.includes('10kOhm CO2'));
});
