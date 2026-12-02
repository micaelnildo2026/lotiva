import {
  CompetitionInputs,
  CompetitionSummary,
  RegulationComparisonDatum,
  buildRegulationBarComparison,
  simulateAllTrials,
} from './competitionSim';
import {
  DrivetrainParams,
  FirmwareConfig,
  generateFirmwareCode,
} from './locomotiveMath';
import {
  BlueprintConfig,
  MdfPartSpec,
  AeroMetrics,
  computeAeroMetrics,
  getMdfPartsList,
} from './locomotiveBlueprint';
import { BannerMetadata } from './bannerRenderer';
import {
  BOM_ITEMS,
  CONSTRUCTION_PHASES,
  DIAGNOSTICS_MATRIX,
  PINOUT_CONNECTIONS,
} from '../data/locomotiveData';

export interface CompletePdfExportInput {
  drivetrainParams: DrivetrainParams;
  compInputs: CompetitionInputs;
  bannerMeta: BannerMetadata;
  firmwareConfig: FirmwareConfig;
  blueprintConfig: BlueprintConfig;
  completedChecklistSteps?: Record<string, boolean>;
  mechanismImages?: {
    cutawaySrc?: string;
    closeupSrc?: string;
  };
}

export interface PdfSectionDescriptor {
  id:
    | 'report-exec'
    | 'report-diagrams-math'
    | 'report-materials-methodology'
    | 'trials-simulation'
    | 'banner-60x90'
    | 'mechanics-3d'
    | 'electronics-pinout'
    | 'firmware-code'
    | 'construction-blueprint'
    | 'construction-bom-phases';
  title: string;
  sourceTab: string;
}

export interface PdfExportManifest {
  fileName: string;
  generatedIsoDate: string;
  sections: PdfSectionDescriptor[];
  summary: CompetitionSummary;
  barComparison: RegulationComparisonDatum[];
  aeroMetrics: AeroMetrics;
  mdfParts: MdfPartSpec[];
  firmwareLineCount: number;
  bomCount: number;
  checklistTotal: number;
  checklistDone: number;
  pinoutCount: number;
  phaseCount: number;
  diagnosticsCount: number;
}

/**
 * Converte caracteres Unicode matemáticos/setas para texto compatível com codificação WinAnsi (PDF padrão),
 * preservando integralmente acentos em português (á, é, í, ó, ú, ã, õ, ç, °, ·, ×, –).
 */
export function pdfSafeText(raw: string): string {
  return raw
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/↔/g, '<->')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≈/g, '~')
    .replace(/μ/g, 'mu')
    .replace(/µ/g, 'u')
    .replace(/θ/g, 'theta')
    .replace(/τ/g, 'tau')
    .replace(/η/g, 'eta')
    .replace(/π/g, 'pi')
    .replace(/●/g, '[OK]')
    .replace(/✖/g, '[X]')
    .replace(/▲/g, '[!]')
    .replace(/□/g, '[Quad]')
    .replace(/○/g, '[Circ]')
    .replace(/Ω/g, 'Ohm')
    .replace(/CO₂/g, 'CO2')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...');
}

export function buildPdfExportManifest(
  input: CompletePdfExportInput,
  nowDate = new Date(),
): PdfExportManifest {
  const summary = simulateAllTrials(input.compInputs);
  const barComparison = buildRegulationBarComparison(summary, input.compInputs);
  const aeroMetrics = computeAeroMetrics(input.blueprintConfig);
  const mdfParts = getMdfPartsList(input.blueprintConfig);
  const firmwareCode = generateFirmwareCode(input.firmwareConfig);
  const completedMap = input.completedChecklistSteps ?? {};

  const checklistTotal = CONSTRUCTION_PHASES.reduce(
    (sum, p) => sum + p.checklist.length,
    0,
  );
  const checklistDone = CONSTRUCTION_PHASES.reduce(
    (sum, p) =>
      sum + p.checklist.filter((_, idx) => Boolean(completedMap[`${p.id}-${idx}`])).length,
    0,
  );

  const sections: PdfSectionDescriptor[] = [
    {
      id: 'report-exec',
      title: '1. Sumário Executivo & Especificações Motor/Bateria',
      sourceTab: 'Relatório',
    },
    {
      id: 'report-diagrams-math',
      title: '2. Diagrama de Blocos do Hardware & Cálculos Visuais',
      sourceTab: 'Relatório',
    },
    {
      id: 'report-materials-methodology',
      title: '3. Metodologia de Montagem & Justificativa de Materiais',
      sourceTab: 'Relatório',
    },
    {
      id: 'trials-simulation',
      title: '4. Simulador Oficial de Provas (4.1–4.5) & Gráfico Comparativo',
      sourceTab: 'Provas 2D/3D',
    },
    {
      id: 'banner-60x90',
      title: '5. Banner Técnico Explicativo (Formato 60 × 90 cm)',
      sourceTab: 'Banner 60×90',
    },
    {
      id: 'mechanics-3d',
      title: '6. Projeto Mecânico, Cotas CAD (150 mm) & Mecanismo 3D',
      sourceTab: 'Mecânica',
    },
    {
      id: 'electronics-pinout',
      title: '7. Arquitetura Elétrica, Ponte H BTS7960 & Pinagem ESP32',
      sourceTab: 'Eletrônica',
    },
    {
      id: 'firmware-code',
      title: '8. Firmware ESP32 + Controle Bluetooth DualShock 4',
      sourceTab: 'Firmware',
    },
    {
      id: 'construction-blueprint',
      title: '9. Planta de Construção (Base MDF Laser + Carenagem 3D)',
      sourceTab: 'Planta & Obra',
    },
    {
      id: 'construction-bom-phases',
      title: '10. Lista de Materiais (BOM), 8 Fases de Obra & Diagnóstico',
      sourceTab: 'Planta & Obra',
    },
  ];

  return {
    fileName: 'locomotiva_t12_relatorio_e_todas_paginas.pdf',
    generatedIsoDate: nowDate.toISOString().slice(0, 10),
    sections,
    summary,
    barComparison,
    aeroMetrics,
    mdfParts,
    firmwareLineCount: firmwareCode.split('\n').length,
    bomCount: BOM_ITEMS.length,
    checklistTotal,
    checklistDone,
    pinoutCount: PINOUT_CONNECTIONS.length,
    phaseCount: CONSTRUCTION_PHASES.length,
    diagnosticsCount: DIAGNOSTICS_MATRIX.length,
  };
}
