import { useState } from 'react';
import { Layers, CheckCircle2 } from 'lucide-react';
import { BlueprintConfig } from '../utils/locomotiveBlueprint';
import { ResilientImage } from './ResilientImage';

interface BlueprintIllustrationProps {
  config: BlueprintConfig;
}

interface BlueprintZone {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  material: string;
  tolerance: string;
  ruleRef: string;
  image: string;
  imageAlt: string;
  detailText: string;
  accentHex: string;
  badgeBg: string;
}

const BLUEPRINT_ZONES: BlueprintZone[] = [
  {
    id: 'shell-3d',
    code: '01',
    title: 'Carcaça Aerodinâmica (Impressão 3D)',
    subtitle: 'Fuselagem estilo avião / trem-bala Shinkansen',
    material: 'PETG ou ABS (4 perímetros · 25% Gyroid)',
    tolerance: 'Modelo real: 250 × 200 × 180 mm (C×L×A) · Folga interna ≥ 8 mm',
    ruleRef: 'Item 3.d–3.f & Critério 4.1 (Estética/Criatividade)',
    image: '/assets/aistudio/Screenshot_20261124-174743_ebaa58b6.png',
    imageAlt: 'Carcaça superior CAD preparada para impressão 3D',
    detailText:
      'Nariz parabólico inspirado no Shinkansen com canopy inclinado e entradas laterais de ar para ventilar o dissipador do driver BTS7960. Cobre totalmente o trem de força para atender o Item 3.g (sem partes soltas) e maximizar a nota de projeto.',
    accentHex: '#1d4ed8',
    badgeBg: 'bg-blue-700',
  },
  {
    id: 'mdf-chassis',
    code: '02',
    title: 'Base Estrutural MDF (Encaixes Finger-Joint)',
    subtitle: 'Chassi rígido cortado a laser CO₂',
    material: 'MDF Cru 4,0 ou 6,0 mm (dentes macho-fêmea)',
    tolerance: 'Base 340 × 132 mm · Kerf compensado ±0,15 mm',
    ruleRef: 'Item 3.c (Massa ≤ 8000 g) & Item 3.a (Bitola)',
    image: '/assets/aistudio/Screenshot_20261123-131814_2c8688c7.png',
    imageAlt: 'Caixa modular em MDF com encaixes finger-joint',
    detailText:
      'Duas longarinas longitudinais travam as travessas frontal, traseira e o berço do motor por encaixes macho-fêmea colados com PVA/cianoacrilato e travados por 4 parafusos M4 na carcaça 3D. Garante esquadro perfeito com apenas ~380 g.',
    accentHex: '#b45309',
    badgeBg: 'bg-amber-700',
  },
  {
    id: 'drivetrain',
    code: '03',
    title: 'Trem de Força ALOBRAX + Correntes 1 e 2 (#25)',
    subtitle: 'Parafusadeira 12V + transferência 4×4 entre eixos',
    material: '13T (Ø 50 mm) → 18T (Ø 75 mm) + 4×4 10T/11T (Ø 40 mm)',
    tolerance: 'Redução 1,38:1 · L₁=407,8–413,8 mm · L₂=545,7 mm',
    ruleRef: 'Provas 4.2 Tração, 4.3 Elevação & 4.4 Aceleração',
    image: '/assets/aistudio/Screenshot_20261123-132010_c894acef.png',
    imageAlt: 'Vista interna CAD do motor laranja e transmissão por corrente',
    detailText:
      'Motor central com engrenagem 13T (Ø 5 cm) liga-se via Corrente 1 (413,8 mm no berço / 407,8 mm plana) à coroa traseira 18T (Ø 7,5 cm). No segundo estágio, a Corrente 2 (545,7 mm em entre-eixos 210 mm) transfere a tração pelas engrenagens 10T (traseira) e 11T (dianteira) de Ø 4 cm com seletor travado sem impacto.',
    accentHex: '#c2410c',
    badgeBg: 'bg-orange-700',
  },
  {
    id: 'axles-gauge',
    code: '04',
    title: 'Rodados R10, Eixos Aço 1045 & Bitola 150 mm',
    subtitle: 'Subsistema de rolamento e aderência no trilho',
    material: 'Eixos aço 1045 Ø 17,6/13 mm + 4 Rodas Ø 60 mm',
    tolerance: 'Bitola 150,0 mm ± 0,5 mm · Mancais com 6001ZZ',
    ruleRef: 'Item 3.a (Bitola obrigatória 150 mm)',
    image: '/assets/aistudio/Screenshot_20261123-131937_f8cb4674.png',
    imageAlt: 'Vista inferior CAD dos rodados e bitola 150 mm',
    detailText:
      'Furos usinados a laser nas longarinas MDF fixam o espaçamento entre eixos em 210 mm e alinham as 4 rodas de pista Ø 60 mm (flange Ø 63,5 mm) rigorosamente em 150 mm centro-a-centro sobre o trilho oficial.',
    accentHex: '#047857',
    badgeBg: 'bg-emerald-700',
  },
  {
    id: 'rear-hitch-bay',
    code: '05',
    title: 'Engate Traseiro (108 mm) & Acesso Elétrico',
    subtitle: 'Ponto de tração para Prova Helpers e compartimento 12V',
    material: 'Chapa de aço 3 mm / suporte traseiro parafusado M4',
    tolerance: 'Altura do pino 108 mm do trilho (faixa 105–110 mm)',
    ruleRef: 'Item 3.b (Engate) & Provas 4.2 Tração / 4.5 Cabo de Guerra',
    image: '/assets/aistudio/Screenshot_20261123-131951_aead3e1b.png',
    imageAlt: 'Vista traseira CAD com compartimento da eletrônica e acesso traseiro',
    detailText:
      'Na Prova de Tração (Helpers) e no Cabo de Guerra, a carga é acoplada diretamente no engate traseiro a 108 mm do topo do trilho, alinhado à travessa de MDF reforçada para evitar tombamento (empinar) e ruptura sob pico de força.',
    accentHex: '#6d28d9',
    badgeBg: 'bg-violet-700',
  },
  {
    id: 'power-pack',
    code: '06',
    title: 'Conjunto Motor ALOBRAX + Bateria 12V 2,0 Ah',
    subtitle: 'Energia embarcada + ESP32 + BTS7960 43A',
    material: 'Pack Li-Ion 12VF 2,0Ah (24 Wh) + Buck 5V 470 µF',
    tolerance: 'Corrente máx. contínua ≤ 35 A (BTS7960 até 43 A)',
    ruleRef: 'Item 3.h (Proibido fonte/tomada externa) & 3.i (Fotos)',
    image: '/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg',
    imageAlt: 'Foto real da placa técnica do motor ALOBRAX 12V 60-100 N.m',
    detailText:
      'Bateria removível embarcada dentro da baia traseira de MDF alimenta o barramento 12 AWG (chave geral 30 A + fusível 35 A) até o BTS7960 e o conversor Buck 5V dedicado ao ESP32 pareado via Bluetooth ao controle PS4.',
    accentHex: '#be123c',
    badgeBg: 'bg-rose-700',
  },
];

export function BlueprintIllustration({ config }: BlueprintIllustrationProps) {
  const [selectedId, setSelectedId] = useState<string>('shell-3d');
  const activeZone = BLUEPRINT_ZONES.find((z) => z.id === selectedId) ?? BLUEPRINT_ZONES[0];

  return (
    <div className="border border-slate-300 rounded-lg overflow-hidden bg-slate-950 text-white">
      {/* Cabeçalho Técnico da Prancha Ilustrada */}
      <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white">
              Ilustração Funcional da Planta de Construção (Imagens CAD & Hardware Real)
            </h2>
            <p className="text-xs text-slate-400">
              Clique em qualquer módulo ao redor da montagem principal para inspecionar encaixes, materiais e conformidade com o regulamento.
            </p>
          </div>
        </div>
        <div className="text-xs font-mono tabular-nums text-blue-300 bg-slate-950 border border-slate-700 px-3 py-1 rounded-md whitespace-nowrap shrink-0">
          MDF {config.mdfThicknessMm} mm · Bitola {config.trackGaugeMm} mm · Engate Traseiro {config.couplerHeightMm} mm
        </div>
      </div>

      {/* Quadro Arquitetural Interativo com Grade Blueprint */}
      <div
        className="p-4 sm:p-6 relative"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(30, 58, 138, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(30, 58, 138, 0.22) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Coluna Esquerda: 3 Subsistemas */}
          <div className="lg:col-span-3 flex flex-col gap-3">
            {BLUEPRINT_ZONES.slice(0, 3).map((zone) => {
              const isSelected = zone.id === activeZone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setSelectedId(zone.id)}
                  data-testid={`blueprint-zone-${zone.id}`}
                  className={`text-left rounded-md border p-3 transition-all flex gap-3 items-center ${
                    isSelected
                      ? 'bg-slate-900 border-blue-400 ring-1 ring-blue-400'
                      : 'bg-slate-900/80 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <div className="w-16 h-14 rounded-sm overflow-hidden bg-white shrink-0 border border-slate-700">
                    <ResilientImage
                      src={zone.image}
                      alt={zone.imageAlt}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold text-white rounded-sm ${zone.badgeBg}`}
                      >
                        {zone.code}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 truncate">
                        {zone.ruleRef.split('&')[0]}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white mt-1 leading-tight">{zone.title}</p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{zone.material}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Centro: Montagem Isométrica Principal com Linhas de Chamada */}
          <div className="lg:col-span-6 bg-slate-900/90 border border-slate-700 rounded-md p-4 flex flex-col justify-between relative">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pb-2 border-b border-slate-800">
              <span>CONJUNTO HÍBRIDO T-12 · MODELO REAL 250 × 200 × 180 MM (C×L×A)</span>
              <span className="text-emerald-400 font-semibold">ESC. 1:1 CAD</span>
            </div>

            <div className="relative my-3 bg-white rounded-md overflow-hidden border border-slate-600 aspect-16/9">
              <ResilientImage
                src="/assets/aistudio/Screenshot_20261123-131921_be2744b3.png"
                alt="Montagem isométrica completa da locomotiva T-12 sobre o chassi e rodados"
                className="w-full h-full object-contain p-2"
              />

              {/* Marcadores clicáveis numerados sobre as regiões anatômicas da montagem CAD */}
              {[
                { id: 'shell-3d', code: '01', top: '25%', left: '47%', bg: 'bg-blue-700' },
                { id: 'mdf-chassis', code: '02', top: '70%', left: '53%', bg: 'bg-amber-700' },
                { id: 'drivetrain', code: '03', top: '54%', left: '48%', bg: 'bg-orange-700' },
                { id: 'axles-gauge', code: '04', top: '76%', left: '39%', bg: 'bg-emerald-700' },
                { id: 'rear-hitch-bay', code: '05', top: '38%', left: '66%', bg: 'bg-violet-700' },
                { id: 'power-pack', code: '06', top: '47%', left: '58%', bg: 'bg-rose-700' },
              ].map((pin) => {
                const selected = pin.id === activeZone.id;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    aria-label={`Inspecionar módulo ${pin.code}`}
                    onClick={() => setSelectedId(pin.id)}
                    style={{ top: pin.top, left: pin.left }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full font-mono text-xs font-bold text-white border-2 transition-transform shadow-md ${pin.bg} ${
                      selected ? 'border-yellow-300 scale-115 ring-2 ring-yellow-300/70' : 'border-white hover:scale-110'
                    }`}
                  >
                    {pin.code}
                  </button>
                );
              })}

              {/* Faixa de Cota Dimensional Sobreposta na Base do Quadro */}
              <div className="absolute bottom-2 left-2 right-2 bg-slate-950/90 text-white px-3 py-1.5 rounded-sm flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span>BITOLA: {config.trackGaugeMm} mm</span>
                <span>ENGATE TRASEIRO (TRAÇÃO): {config.couplerHeightMm} mm</span>
                <span>CHASSI MDF: {config.mdfThicknessMm} mm</span>
              </div>
            </div>

            {/* Painel de Inspeção do Subsistema Ativo */}
            <div className="bg-slate-950 border border-slate-700 rounded-md p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 text-xs font-mono font-bold text-white rounded-sm ${activeZone.badgeBg}`}>
                    {activeZone.code}
                  </span>
                  <h3 className="text-sm font-bold text-white">{activeZone.title}</h3>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {activeZone.ruleRef}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{activeZone.detailText}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-800 text-[11px] font-mono">
                <div>
                  <span className="text-slate-400">Material: </span>
                  <span className="text-amber-300">{activeZone.material}</span>
                </div>
                <div>
                  <span className="text-slate-400">Tolerância: </span>
                  <span className="text-blue-300">{activeZone.tolerance}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Coluna Direita: 3 Subsistemas */}
          <div className="lg:col-span-3 flex flex-col gap-3">
            {BLUEPRINT_ZONES.slice(3, 6).map((zone) => {
              const isSelected = zone.id === activeZone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setSelectedId(zone.id)}
                  data-testid={`blueprint-zone-${zone.id}`}
                  className={`text-left rounded-md border p-3 transition-all flex gap-3 items-center ${
                    isSelected
                      ? 'bg-slate-900 border-blue-400 ring-1 ring-blue-400'
                      : 'bg-slate-900/80 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <div className="w-16 h-14 rounded-sm overflow-hidden bg-white shrink-0 border border-slate-700">
                    <ResilientImage
                      src={zone.image}
                      alt={zone.imageAlt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold text-white rounded-sm ${zone.badgeBg}`}
                      >
                        {zone.code}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 truncate">
                        {zone.ruleRef.split('&')[0]}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white mt-1 leading-tight">{zone.title}</p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{zone.material}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Faixa de Fluxo de Montagem com Miniaturas Reais da Bateria & Carenagem */}
        <div className="mt-5 pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-3">
          {[
            {
              step: 'Etapa A · Corte MDF',
              img: '/assets/aistudio/Screenshot_20261123-131814_2c8688c7.png',
              caption: 'Base + longarinas finger-joint travam bitola 150 mm e berço do engate traseiro.',
            },
            {
              step: 'Etapa B · Trem de Força',
              img: '/assets/aistudio/Screenshot_20261123-132010_c894acef.png',
              caption: 'Eixos aço 1045, rodas R10, corrente #25 e motor ALOBRAX central travado.',
            },
            {
              step: 'Etapa C · Energia 12V',
              img: '/assets/aistudio/IMG_20261125_122524076_4196c67b.jpg',
              caption: 'Bateria 12VF 2,0 Ah embarcada + BTS7960 43A + ESP32/PS4 na baia traseira.',
            },
            {
              step: 'Etapa D · Carenagem Aero',
              img: '/assets/aistudio/Screenshot_20261124-174743_ebaa58b6.png',
              caption: 'Fuselagem 3D em PETG/ABS fixada por 4× M4 fechando o envelope ≤ 360×220×330 mm.',
            },
          ].map((card) => (
            <div
              key={card.step}
              className="bg-slate-900/80 border border-slate-800 rounded-md p-2.5 flex items-center gap-3"
            >
              <div className="w-14 h-12 rounded-sm overflow-hidden bg-white shrink-0 border border-slate-700">
                <ResilientImage src={card.img} alt={card.step} className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-mono font-bold text-blue-300">{card.step}</p>
                <p className="text-[11px] text-slate-300 leading-snug line-clamp-2 mt-0.5">{card.caption}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
