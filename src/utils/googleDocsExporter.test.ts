import assert from 'node:assert/strict';
import test from 'node:test';
import { Packer } from 'docx';
import { DEFAULT_FIRMWARE_CONFIG } from '../components/FirmwareSection';
import { DEFAULT_BANNER_METADATA } from './bannerRenderer';
import { DEFAULT_COMPETITION_INPUTS } from './competitionSim';
import { DEFAULT_BLUEPRINT_CONFIG } from './locomotiveBlueprint';
import { DEFAULT_DRIVETRAIN_PARAMS } from './locomotiveMath';
import {
  DEFAULT_GOOGLE_DOCS_META,
  buildUfscReportContent,
  createUfscDocxDocument,
  sortMembersAlphabetically,
} from './googleDocsExporter';

const SAMPLE_INPUT = {
  drivetrainParams: DEFAULT_DRIVETRAIN_PARAMS,
  compInputs: DEFAULT_COMPETITION_INPUTS,
  bannerMeta: DEFAULT_BANNER_METADATA,
  firmwareConfig: DEFAULT_FIRMWARE_CONFIG,
  blueprintConfig: DEFAULT_BLUEPRINT_CONFIG,
  completedChecklistSteps: {},
};

test('buildUfscReportContent segue estrutura integral do Modelo UFSC sem textos em vermelho residuais', () => {
  const customMeta = {
    ...DEFAULT_GOOGLE_DOCS_META,
    groupName: 'Grupo Ferroviário T-12',
    members: [
      { matricula: '241002', turma: 'B', nome: 'Zélia Martins' },
      { matricula: '241001', turma: 'B', nome: 'André Luiz' },
      { matricula: '241003', turma: 'B', nome: 'Mariana Costa' },
    ],
  };

  const content = buildUfscReportContent(SAMPLE_INPUT, customMeta);

  // Ordenação alfabética dos estudantes conforme cabeçalho do modelo
  assert.deepEqual(
    content.sortedMembers.map((m) => m.nome),
    ['André Luiz', 'Mariana Costa', 'Zélia Martins'],
  );

  // 4 palavras-chave obrigatórias na Introdução
  assert.equal(content.keywords.length, 4);

  // Todas as 14 figuras presentes (incluindo carcaça inicial CAD, redução PETG Preto, protótipo físico, cálculos coloridos e animações)
  assert.equal(content.figures.length, 14);
  assert.ok(content.figures[0].imageKeys.includes('carenagemInicialCad'));
  assert.ok(content.figures[1].imageKeys.includes('shellSlicerPetg'));
  assert.ok(content.figures[1].imageKeys.includes('shellPrintedPetg'));
  assert.ok(content.figures.some((f) => f.imageKeys.includes('prototypeReal')));
  assert.ok(content.figures.some((f) => f.imageKeys.includes('calcBoard1')));
  assert.ok(content.figures.some((f) => f.imageKeys.includes('calcBoard3')));
  assert.ok(content.figures.some((f) => f.imageKeys.includes('animHelpers')));
  assert.ok(content.figures.some((f) => f.imageKeys.includes('animTugOfWar')));
  assert.ok(!content.figures.some((f) => f.imageKeys.includes('mdfBlueprint')));

  // Sem nenhuma referência a Chassi em MDF no Google Docs; inclui narrativa da carcaça inicial -> redução PETG Preto
  const flatText = JSON.stringify(content);
  assert.ok(!flatText.toLowerCase().includes('mdf'), 'Google Docs não deve conter referências a MDF');
  assert.ok(flatText.includes('Carcaça inicial'));
  assert.ok(flatText.includes('PETG Preto'));
  assert.ok(flatText.includes('Expresso do Sono'));
  assert.ok(flatText.includes('250 × 200 × 180 mm'));
  assert.ok(flatText.includes('Comprimento 250 mm'));
  assert.ok(flatText.includes('Largura 200 mm'));
  assert.ok(flatText.includes('Altura 180 mm'));
  assert.ok(flatText.includes('Ø 60 mm'));
  assert.ok(flatText.includes('413.8'));
  assert.ok(flatText.includes('545.7'));
  assert.ok(flatText.includes('108'));
  assert.ok(flatText.includes('150'));
  // Tabela 4 de custos com os itens informados e comprovantes das imagens
  assert.ok(content.costsTableRows.length >= 10);
  assert.equal(content.costTotals.totalPaidBrl, 276.31);
  assert.ok(flatText.includes('Módulo Driver Ponte H - 43A - BTS7960 Motor'));
  assert.ok(flatText.includes('ESP32 30 Pinos DOIT DevKit com ESP32-WROOM-32'));
  assert.ok(flatText.includes('Furadeira e Parafusadeira Sem Fio 48V Kit Completo'));
  assert.ok(flatText.includes('R$ 77,60'));
  assert.ok(flatText.includes('R$ 59,50'));
  assert.ok(flatText.includes('R$ 41,98'));
  assert.ok(flatText.includes('R$ 35,84'));
  assert.ok(flatText.includes('R$ 29,50'));
  assert.ok(flatText.includes('R$ 25,90'));
  assert.ok(flatText.includes('R$ 5,99'));
  assert.ok(flatText.includes('R$ 276,31'));
});

test('createUfscDocxDocument gera arquivo OOXML ZIP válido pronto para Google Docs', async () => {
  const content = buildUfscReportContent(SAMPLE_INPUT, DEFAULT_GOOGLE_DOCS_META);
  // PNG 1x1 mínimo para testar ImageRun no Node sem canvas DOM
  const tinyPng = Uint8Array.from([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0,
    0, 0, 144, 119, 83, 222, 0, 0, 0, 12, 73, 68, 65, 84, 8, 215, 99, 248, 207, 192, 0, 0, 3, 1, 1,
    0, 24, 221, 141, 176, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
  ]);
  const tinyAsset = { format: 'png' as const, data: tinyPng, dataUrl: 'data:image/png;base64,', width: 100, height: 100 };

  const doc = createUfscDocxDocument(content, {
    ufscLogo: tinyAsset,
    carenagemInicialCad: tinyAsset,
    shellSlicerPetg: tinyAsset,
    shellPrintedPetg: tinyAsset,
    calcBoard1: tinyAsset,
    animHelpers: tinyAsset,
  });

  const buf = await Packer.toBuffer(doc);
  assert.ok(buf.byteLength > 3000, 'Arquivo .docx gerado deve ter conteúdo substancial');
  // Verifica assinatura mágica ZIP ('PK') exigida pelo Google Docs / OOXML
  assert.equal(buf[0], 0x50);
  assert.equal(buf[1], 0x4b);
});

test('sortMembersAlphabetically ordena considerando acentos em pt-BR', () => {
  const sorted = sortMembersAlphabetically([
    { matricula: '2', turma: 'A', nome: 'Érica' },
    { matricula: '1', turma: 'A', nome: 'Amanda' },
  ]);
  assert.equal(sorted[0].nome, 'Amanda');
});
