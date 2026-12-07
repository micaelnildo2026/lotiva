export interface MediaAsset {
  id: string;
  title: string;
  category: 'cad-chassi' | 'cad-montagem' | 'cad-transmissao' | 'motor-real';
  src: string;
  caption: string;
  highlights: string[];
}

export interface PdfDrawing {
  id: string;
  title: string;
  fileName: string;
  href: string;
  scaleNote: string;
  dimensions: Array<{ label: string; value: string }>;
}

export interface PinoutConnection {
  esp32Pin: string;
  bts7960Pin: string;
  signalType: 'PWM' | 'Digital' | 'Analógico' | 'Alimentação';
  voltage: string;
  functionDesc: string;
}

export interface BomItem {
  id: string;
  name: string;
  category: 'Estrutura & Mecânica' | 'Tração & Transmissão' | 'Eletrônica & Potência' | 'Fixação & Consumíveis';
  specification: string;
  qty: string;
  notes: string;
}

export interface ConstructionStep {
  id: string;
  phase: number;
  title: string;
  summary: string;
  checklist: string[];
  criticalTolerance: string;
}

export interface DiagnosticItem {
  symptom: string;
  cause: string;
  solution: string;
  severity: 'Crítico' | 'Atenção' | 'Operacional';
}

export const CAD_AND_PHOTO_ASSETS: MediaAsset[] = [
  {
    id: 'carcaca-inicial-maior-cad',
    title: 'Carcaça Inicial (Modelo Maior em CAD 3D)',
    category: 'cad-chassi',
    src: '/assets/aistudio/Screenshot_20261125-171100_df2a1150.png',
    caption:
      'Modelo inicial em CAD 3D com porte maior (comprimento alongado, duas janelas laterais amplas e rasgo superior). Serviu de base geométrica antes da redução de dimensões para viabilizar o custo de impressão 3D.',
    highlights: [
      'Versão maior em CAD com nariz aerodinâmico e cabina estendida.',
      'Mantém abertura frontal/traseira e furos alinhados aos mancais de bitola 150 mm.',
    ],
  },
  {
    id: 'carcaca-reduzida-fatiamento',
    title: 'Fatiamento 3D — Modelo Reduzido por Custo (Suportes em Árvore)',
    category: 'cad-chassi',
    src: '/assets/aistudio/IMG-20261125-WA0041_2__b642669b.jpg',
    caption:
      'Por questão de custo de filamento e tempo de impressão, o modelo da carcaça foi geometricamente reduzido e posicionado na vertical no fatiador com suportes em árvore (verde) otimizados para PETG.',
    highlights: [
      'Redução dimensional economizou filamento para viabilizar o custo final de R$ 77,60 em PETG Preto.',
      'Orientação vertical com suportes em árvore preserva qualidade nas aberturas laterais e de eixo.',
    ],
  },
  {
    id: 'carcaca-reduzida-petg-preto',
    title: 'Carcaça Reduzida Impressa em 3D PETG Preto (Creality Hi)',
    category: 'cad-chassi',
    src: '/assets/aistudio/IMG-20261201-WA0007_2__44ce4740.jpg',
    caption:
      'Carcaça compacta recém-impressa em PETG Preto sobre a mesa texturizada da impressora Creality Hi, trazendo a placa lateral em relevo "EXPRESSO DO SONO — By Emanuel Paes & Micael Nildo".',
    highlights: [
      'Impressão integral em PETG Preto (250 × 200 × 180 mm — Comprimento 250 mm, Largura 200 mm, Altura 180 mm) combinando resistência térmica ao motor e baixo custo.',
      'Acabamento em peça única reduzida mantendo furação lateral dos eixos e vão interno do motor.',
    ],
  },
  {
    id: 'carenagem-aero-3d',
    title: 'Carenagem 3D Aerodinâmica — Conceito Inicial CAD',
    category: 'cad-chassi',
    src: '/assets/aistudio/IMG-20261125-WA0032_3e2c74c3.jpg',
    caption:
      'Vista isométrica complementar do modelo inicial CAD da carenagem monobloco (estilo trem-bala/avião) com frente inclinada, janelas laterais onduladas de ventilação e rasgo superior.',
    highlights: [
      'Perfil dianteiro aerodinâmico reduz arrasto e integra estética ferroviária moderna (Prova 4.1).',
      'Janelas laterais e rasgo superior dissipam calor do driver BTS7960 43A e facilitam inspeção.',
      'Recortes semicirculares inferiores permitem passagem livre dos eixos de bitola 150 mm.',
    ],
  },
  {
    id: 'montagem-isometrica',
    title: 'Montagem Completa — Isométrica Frontal',
    category: 'cad-montagem',
    src: '/assets/aistudio/Screenshot_20261123-131921_be2744b3.png',
    caption:
      'Vista isométrica limpa do conjunto montado mostrando a carcaça aerodinâmica, o motor central em laranja com pinhão frontal, mancais internos e os dois conjuntos roda-eixo com coroas de transmissão.',
    highlights: [
      'Modelo real em PETG Preto de 250 × 200 × 180 mm (C×L×A), reduzido do CAD inicial (350 × 220 × 200 mm) mantendo janelas laterais de ventilação e acesso.',
      'Motor posicionado no berço central entre o eixo dianteiro e traseiro para equilíbrio de massa.',
      'Abertura frontal ampla permitindo visualização e inspeção rápida do pinhão e eixos.',
    ],
  },
  {
    id: 'transmissao-corrente',
    title: 'Conjunto de Transmissão por Corrente',
    category: 'cad-transmissao',
    src: '/assets/aistudio/Screenshot_20261123-132010_c894acef.png',
    caption:
      'Detalhe CAD do sistema de redução primária: pinhão compacto acoplado ao eixo de saída do motor acionando corrente de rolos até a coroa maior montada no cubo do eixo motriz.',
    highlights: [
      'Acoplamento por corrente elimina deslizamento sob alto torque (60–100 N·m).',
      'Cubo prolongado na coroa maior garante alinhamento axial rígido sobre o assento Ø 17,6 mm.',
      'Permite ajuste rápido da relação de transmissão trocando apenas o pinhão ou a coroa.',
    ],
  },
  {
    id: 'vista-inferior',
    title: 'Planta Inferior — Eixos, Coroas e Alinhamento',
    category: 'cad-montagem',
    src: '/assets/aistudio/Screenshot_20261123-131937_f8cb4674.png',
    caption:
      'Projeção inferior evidenciando o vão estrutural inferior de 136 mm, a travessa longitudinal central com três apoios e o posicionamento das três coroas dentadas nos dois eixos.',
    highlights: [
      'Eixo traseiro equipado com coroas em ambos os lados para acoplamento motor e transferência 4×4.',
      'Eixo dianteiro com coroa alinhada para tração integral opcional via segunda corrente.',
      'Pinhão do motor alinhado no plano lateral direito para linha de corrente direta.',
    ],
  },
  {
    id: 'vista-inferior-inclinada',
    title: 'Perspectiva Inferior — Mancais e Berço do Motor',
    category: 'cad-montagem',
    src: '/assets/aistudio/Screenshot_20261124-174941_5e61ae17.png',
    caption:
      'Vista inferior inclinada destacando o alojamento cilíndrico do motor (destaque laranja) fixado na nervura central e as rodas com perfil de sulco côncavo R10.',
    highlights: [
      'Perfil de roda com duplo flange (Ø 60,0 mm pista / Ø 63,5 mm externo) mantém centragem no trilho.',
      'Berço central isola o conjunto motor-planetária de torções do chassi.',
    ],
  },
  {
    id: 'vista-traseira',
    title: 'Vista Traseira — Acesso ao Compartimento Interno',
    category: 'cad-montagem',
    src: '/assets/aistudio/Screenshot_20261123-131951_aead3e1b.png',
    caption:
      'Acesso traseiro total da carenagem, projetado para inserção da bateria 12V 2,0 Ah, módulo driver BTS7960 e caixa do microcontrolador ESP32.',
    highlights: [
      'Abertura retangular traseira facilita manutenção elétrica sem desmontar os rodados.',
      'Folga vertical acima do berço central acomoda o driver BTS7960 com dissipador voltado para cima.',
    ],
  },
  {
    id: 'vista-frontal-inclinada',
    title: 'Perspectiva Frontal — Detalhe da Pista R10 e Pinhão',
    category: 'cad-montagem',
    src: '/assets/aistudio/Screenshot_20261124-175122_07c08843.png',
    caption:
      'Ângulo frontal demonstrando a folga entre a carcaça e as bordas externas das rodas e o alinhamento paralelo dos eixos.',
    highlights: [
      'Recorte frontal acompanha a inclinação aerodinâmica da cabine.',
      'Mancais integrados na base garantem paralelismo entre eixos dianteiro e traseiro.',
    ],
  },
  {
    id: 'carcaca-superior',
    title: 'Carcaça Estrutural — Isométrica Superior',
    category: 'cad-chassi',
    src: '/assets/aistudio/Screenshot_20261124-174743_ebaa58b6.png',
    caption:
      'Modelo isolado da carenagem monobloco sem os componentes internos, evidenciando raios de concordância externos e recortes das janelas laterais.',
    highlights: [
      'Arestas externas boleadas reduzem concentração de tensão em impressão 3D (PETG/ABS).',
      'Janelas laterais permitem fluxo de ar natural para resfriamento do BTS7960 e motor.',
    ],
  },
  {
    id: 'carcaca-inferior',
    title: 'Carcaça Estrutural — Face Inferior e Aberturas',
    category: 'cad-chassi',
    src: '/assets/aistudio/Screenshot_20261124-174727_e3089b74.png',
    caption:
      'Vista invertida da carcaça revelando os furos transversais nos mancais e as duas janelas inferiores para passagem livre das rodas e correntes.',
    highlights: [
      'Duas janelas retangulares inferiores simétricas garantem distância livre ao solo.',
      'Furo central dos blocos de mancal dimensionado para rolamentos compatíveis com ponta Ø 13 mm.',
    ],
  },
  {
    id: 'caixa-eletronica',
    title: 'Caixa Modular Finger-Joint (Eletrônica / Bateria)',
    category: 'cad-chassi',
    src: '/assets/aistudio/Screenshot_20261123-131814_2c8688c7.png',
    caption:
      'Gabinete prismático projetado com encaixes denteados (finger-joint) para corte a laser em MDF/acrílico, contando com dois furos circulares laterais para passagem de cabos ou conectores.',
    highlights: [
      'Montagem rápida por encaixe macho-fêmea com colagem ou parafusamento.',
      'Protege o ESP32 DOIT DevKit e o conversor Buck contra poeira e contato acidental.',
    ],
  },
  {
    id: 'motor-etiqueta',
    title: 'Especificação Real — Motor Parafusadeira ALOBRAX',
    category: 'motor-real',
    src: '/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg',
    caption:
      'Registro fotográfico da placa de identificação da parafusadeira ALOBRAX de íon-lítio utilizada como unidade de força.',
    highlights: [
      'Torque nominal especificado: 60–100 N·m.',
      'Faixa de rotação: 1–1500 r/min (com caixa de redução planetária integrada).',
      'Modo Impacto: 0–3000 RPM (deve ser mecanicamente desabilitado na locomotiva).',
    ],
  },
  {
    id: 'motor-embalagem',
    title: 'Kit Original — Furadeira Multifuncional 12VF 2.0Ah',
    category: 'motor-real',
    src: '/assets/aistudio/IMG_20261125_122524076_4196c67b.jpg',
    caption:
      'Embalagem original ALOBRAX (linha OBRA-xxx) confirmando alimentação 12VF Max, bateria de 2,0 Ah, mandril de 10 mm e anel de embreagem até posição 25 + modo furação.',
    highlights: [
      'Bateria removível 12V 2,0 Ah (1x inclusa) compatível com berço de engate rápido.',
      'Anel seletor com posição de furação direta garante acoplamento rígido sem patinagem de embreagem.',
    ],
  },
  {
    id: 'prototipo-real-montado',
    title: 'Protótipo Real Montado — Carcaça PETG Preto "Expresso do Sono" & Rodas Ø 60 mm',
    category: 'motor-real',
    src: '/assets/aistudio/IMG_20261206_015956184_657a4bb8.jpg',
    caption:
      'Registro fotográfico real da locomotiva montada com carcaça compacta em PETG Preto ("Expresso do Sono", 250 × 200 × 180 mm — Comprimento 250 mm, Largura 200 mm, Altura 180 mm), motor interno posicionado no berço, engrenagens no eixo e 4 rodas metálicas de pista Ø 60 mm com porcas travantes.',
    highlights: [
      'Dimensões medidas do modelo real: Comprimento 250 mm × Largura 200 mm × Altura 180 mm (dentro do limite 360 × 220 × 330 mm).',
      'Carcaça reduzida em PETG Preto impresso em 3D com grafismo lateral em relevo "EXPRESSO DO SONO".',
      'Quatro rodas de Ø 60 mm acopladas aos eixos com porcas sextavadas travantes.',
      'Conjunto motor ALOBRAX interno interligado às coroas dentadas do sistema de transmissão.',
    ],
  },
];

export const PDF_DRAWINGS: PdfDrawing[] = [
  {
    id: 'pdf-locomotiva',
    title: 'D-locomotiva.pdf — Desenho Técnico da Carcaça',
    fileName: 'D-locomotiva_3624b41f.pdf',
    href: '/assets/aistudio/D-locomotiva_3624b41f.pdf',
    scaleNote: 'Unidades em milímetros (mm) · Projeção ortogonal + vista isométrica',
    dimensions: [
      { label: 'Comprimento (CAD inicial → Real)', value: '350 mm → 250 mm' },
      { label: 'Largura (CAD inicial → Real)', value: '220 mm → 200 mm' },
      { label: 'Altura (CAD inicial → Real)', value: '200 mm → 180 mm' },
      { label: 'Vão interno de chassi', value: '136 mm' },
    ],
  },
  {
    id: 'pdf-roda-eixo',
    title: 'D-roda-eixo.pdf — Desenho Técnico de Roda e Eixo',
    fileName: 'D-roda-eixo_c01a7dbf.pdf',
    href: '/assets/aistudio/D-roda-eixo_c01a7dbf.pdf',
    scaleNote: 'Unidades em milímetros (mm) · Cortes A-A e B-B',
    dimensions: [
      { label: 'Ø externo da roda (flange)', value: '63,5 mm (ajuste sobre R10)' },
      { label: 'Ø da pista de rolamento', value: '60,0 mm (4 rodas · projeto atualizado)' },
      { label: 'Largura da roda / cubo', value: '14,3 mm / Ø 23,6 mm' },
      { label: 'Distância entre rodas (bitola)', value: '150 mm (centro a centro · Regulamento)' },
    ],
  },
  {
    id: 'pdf-regulamento',
    title: 'Regulamento Oficial — Cavalos de Ferro 2026 (UFSC Joinville)',
    fileName: 'Regulamento-Cavalos-de-Ferro-2026_03d893c8.pdf',
    href: '/assets/aistudio/Regulamento-Cavalos-de-Ferro-2026_03d893c8.pdf',
    scaleNote: 'Regras de Inspeção, Provas Dinâmicas (4.1 a 4.5) e Ficha de Pontuação',
    dimensions: [
      { label: 'Bitola oficial dos trilhos', value: '150 mm' },
      { label: 'Altura do engate', value: '105 – 110 mm' },
      { label: 'Limites máximos', value: '8000 g · 220 × 360 × 330 mm' },
      { label: 'Pontuação total máxima', value: '50 pts (5 provas × 10 pts)' },
    ],
  },
];

export const PINOUT_CONNECTIONS: PinoutConnection[] = [
  {
    esp32Pin: 'GPIO 25',
    bts7960Pin: 'RPWM (Pino 1)',
    signalType: 'PWM',
    voltage: '3,3 V lógico',
    functionDesc: 'Sinal PWM de aceleração no sentido Frente (20 kHz, 8 bits).',
  },
  {
    esp32Pin: 'GPIO 26',
    bts7960Pin: 'LPWM (Pino 2)',
    signalType: 'PWM',
    voltage: '3,3 V lógico',
    functionDesc: 'Sinal PWM de aceleração no sentido Ré (20 kHz, 8 bits).',
  },
  {
    esp32Pin: 'GPIO 27',
    bts7960Pin: 'R_EN (Pino 3)',
    signalType: 'Digital',
    voltage: '3,3 V lógico',
    functionDesc: 'Habilita o braço direito da ponte H (nível HIGH para operar).',
  },
  {
    esp32Pin: 'GPIO 14',
    bts7960Pin: 'L_EN (Pino 4)',
    signalType: 'Digital',
    voltage: '3,3 V lógico',
    functionDesc: 'Habilita o braço esquerdo da ponte H (nível HIGH para operar).',
  },
  {
    esp32Pin: 'GPIO 34 (ADC1)',
    bts7960Pin: 'R_IS (Pino 5)',
    signalType: 'Analógico',
    voltage: '0–3,3 V (divisor)',
    functionDesc: 'Leitura de corrente do sentido Frente via divisor resistivo 10kΩ/18kΩ.',
  },
  {
    esp32Pin: 'GPIO 35 (ADC1)',
    bts7960Pin: 'L_IS (Pino 6)',
    signalType: 'Analógico',
    voltage: '0–3,3 V (divisor)',
    functionDesc: 'Leitura de corrente do sentido Ré via divisor resistivo 10kΩ/18kΩ.',
  },
  {
    esp32Pin: 'VIN (5V Buck)',
    bts7960Pin: 'VCC (Pino 7)',
    signalType: 'Alimentação',
    voltage: '5,0 V estabilizado',
    functionDesc: 'Alimentação lógica do buffer 74HC244 do BTS7960 e do ESP32 (via Buck 12V→5V).',
  },
  {
    esp32Pin: 'GND',
    bts7960Pin: 'GND (Pino 8) / B-',
    signalType: 'Alimentação',
    voltage: '0 V (Referência comum)',
    functionDesc: 'Malha de terra comum em estrela entre bateria, driver, Buck e ESP32.',
  },
];

export const BOM_ITEMS: BomItem[] = [
  {
    id: 'bom-1',
    name: 'Carcaça Principal da Locomotiva',
    category: 'Estrutura & Mecânica',
    specification: 'Modelo real: 250 × 200 × 180 mm (C×L×A, reduzida do CAD inicial 350 × 220 × 200 mm em D-locomotiva.pdf), PETG Preto',
    qty: '1 un.',
    notes: 'Impressa em peça única na mesa Creality Hi em PETG Preto (R$ 77,60).',
  },
  {
    id: 'bom-2',
    name: 'Rodas Ferroviárias com Sulco R10',
    category: 'Estrutura & Mecânica',
    specification: 'Ø 60,0 mm pista / Ø 63,5 mm flange / furo Ø 17,6 mm (4 rodas ajustadas)',
    qty: '4 un.',
    notes: 'Usinadas em alumínio/nylon ou impressas em PETG maciço com anel de borracha.',
  },
  {
    id: 'bom-3',
    name: 'Eixos Escalonados Dianteiro e Traseiro',
    category: 'Estrutura & Mecânica',
    specification: 'Bitola 150 mm entre centro das rodas, assentos Ø 17,6 mm, pontas Ø 13 mm (aço 1045)',
    qty: '2 un.',
    notes: 'Prever chaveta ou parafuso prisioneiro M4 para travar rodas e coroas.',
  },
  {
    id: 'bom-4',
    name: 'Rolamentos de Mancal',
    category: 'Estrutura & Mecânica',
    specification: 'Série 6001/6201 adaptados ou bucha bronze Ø 13 mm interno nos mancais da base',
    qty: '4 un.',
    notes: 'Verificar folga radial antes da colagem/fixação nos blocos internos.',
  },
  {
    id: 'bom-5',
    name: 'Caixa Modular Finger-Joint',
    category: 'Estrutura & Mecânica',
    specification: 'MDF 3 mm ou Acrílico cortado a laser com furos laterais de passagem',
    qty: '1 un.',
    notes: 'Acomoda ESP32, módulo Buck 5V e bornes de proteção.',
  },
  {
    id: 'bom-6',
    name: 'Motor + Caixa Planetária ALOBRAX 12V',
    category: 'Tração & Transmissão',
    specification: '60–100 N·m, 1–1500 rpm (extraído da parafusadeira mantendo redução planetária)',
    qty: '1 un.',
    notes: 'Travar anel de embreagem no modo furação sem impacto.',
  },
  {
    id: 'bom-7',
    name: 'Engrenagens Motor, Eixo Traseiro e Transferência 4×4',
    category: 'Tração & Transmissão',
    specification: 'Motor 13T (Ø 50 mm) + Receptora traseira 18T (Ø 75 mm) + 4×4 10T/11T (Ø 40 mm)',
    qty: '4 un.',
    notes: 'Estágio 1 (13T→18T, i₁ = 1,38:1) no eixo traseiro; Estágio 2 (10T→11T) transferindo tração às rodas dianteiras.',
  },
  {
    id: 'bom-8',
    name: 'Correntes de Rolos Passo #25 (Corrente 1 + Corrente 2)',
    category: 'Tração & Transmissão',
    specification: 'Corrente 1: 407,8–413,8 mm (motor↔eixo) · Corrente 2: 545,7 mm (4×4)',
    qty: '1,05 m',
    notes: 'Total teórico fechado ~960 mm (L₁ + L₂); comprar 1,05 m + 2 emendas rápidas (clip) e tensor ajustável.',
  },
  {
    id: 'bom-9',
    name: 'Bateria Li-Ion ALOBRAX 12V 2,0 Ah + Berço',
    category: 'Eletrônica & Potência',
    specification: '12VF (3S Li-Ion, ~12,6 V plena carga), 2,0 Ah, descarga contínua ≥ 20 A',
    qty: '1 un.',
    notes: 'Manter BMS interno da bateria funcional ou utilizar berço impresso com contatos latão.',
  },
  {
    id: 'bom-10',
    name: 'Módulo Driver Ponte H BTS7960 43A',
    category: 'Eletrônica & Potência',
    specification: 'Dupla meia-ponte BTS7960B, 6–27 V, 43 A pico, isolação lógica 74HC244',
    qty: '1 un.',
    notes: 'Fixar com pasta térmica e garantir circulação de ar pelas janelas laterais.',
  },
  {
    id: 'bom-11',
    name: 'DOIT ESP32 DevKit V1 (30 Pinos)',
    category: 'Eletrônica & Potência',
    specification: 'ESP32-WROOM-32, Wi-Fi + Bluetooth Clássico (BR/EDR) para DualShock 4',
    qty: '1 un.',
    notes: 'Usar versão 30 pinos com regulador AMS1117 alimentado por 5V estável no pino VIN.',
  },
  {
    id: 'bom-12',
    name: 'Controle PlayStation 4 (DualShock 4)',
    category: 'Eletrônica & Potência',
    specification: 'Bluetooth Clássico (MAC clonado no firmware ou gravado via SixaxisPairTool)',
    qty: '1 un.',
    notes: 'Gatilhos analógicos R2/L2 controlam aceleração proporcional frente/ré.',
  },
  {
    id: 'bom-13',
    name: 'Conversor Buck DC-DC 12V → 5V (3A) + Proteções',
    category: 'Eletrônica & Potência',
    specification: 'LM2596/MP1584 + capacitor 470 µF/25V + fusível lâmina 35 A + chave geral 30 A',
    qty: '1 kit',
    notes: 'Essencial para evitar reinicialização (brownout) do ESP32 no pico de partida.',
  },
  {
    id: 'bom-14',
    name: 'Cabos de Potência, Sinais e Bornes',
    category: 'Fixação & Consumíveis',
    specification: 'Cabo silicone 12 AWG (potência motor/bateria), jumpers 22 AWG, parafusos M4/M5',
    qty: '1 kit',
    notes: 'Soldar terminais olhal/forquilha nos cabos de 12 AWG conectados aos bornes B+/B-/M+/M-.',
  },
];

export const CONSTRUCTION_PHASES: ConstructionStep[] = [
  {
    id: 'fase-1',
    phase: 1,
    title: 'Fabricação da Carcaça e Caixa de Eletrônica',
    summary:
      'Imprima a carcaça do modelo real (250 × 200 × 180 mm — Comprimento 250 mm, Largura 200 mm, Altura 180 mm) em PETG Preto na Creality Hi.',
    checklist: [
      'Validar o vão interno de 136 mm e a altura dos dois blocos de mancal antes da remoção dos suportes.',
      'Rebaixar ou escarear os furos dos mancais para assentamento sem folga dos rolamentos Ø 13 mm.',
      'Montar a caixa finger-joint verificando passagem livre dos chicotes pelos furos circulares laterais.',
    ],
    criticalTolerance: 'Tolerância de paralelismo entre furos dos mancais dianteiro e traseiro ≤ 0,3 mm.',
  },
  {
    id: 'fase-2',
    phase: 2,
    title: 'Usinagem/Montagem de Rodas, Eixos e Coroas',
    summary:
      'Prepare os dois conjuntos roda-eixo seguindo exatamente as cotas de D-roda-eixo.pdf.',
    checklist: [
      'Conferir diâmetro de pista 60,0 mm (sulco R10) e flange 63,5 mm nas 4 rodas.',
      'Inserir as coroas dentadas nos assentos Ø 17,6 mm antes de prensar as rodas nas extremidades.',
      'Travar as coroas com parafusos prisioneiros M4 ou chaveta no eixo para suportar picos de até 100 N·m.',
    ],
    criticalTolerance: 'Batimento radial da roda no eixo ≤ 0,25 mm para evitar vibração da corrente.',
  },
  {
    id: 'fase-3',
    phase: 3,
    title: 'Adaptação do Motor ALOBRAX 12V',
    summary:
      'Desmonte a carcaça plástica da parafusadeira preservando intacta a caixa de redução planetária e o motor DC.',
    checklist: [
      'Remover o gatilho eletrônico original e desconectar o módulo MOSFET do punho.',
      'Soldar dois cabos flexíveis 12 AWG (vermelho e preto) diretamente nos terminais positivo e negativo da carcaça do motor.',
      'Travar o anel seletor de torque na posição de perfuração direta (ícone de broca) e desativar o modo impacto.',
    ],
    criticalTolerance: 'Nunca operar com impacto ativo (0–3000 RPM): choques axiais quebram os dentes do pinhão.',
  },
  {
    id: 'fase-4',
    phase: 4,
    title: 'Alinhamento da Transmissão por Corrente',
    summary:
      'Instale o motor no berço central laranja e ajuste o alinhamento coplanar entre pinhão e coroa motriz.',
    checklist: [
      'Fixar a engrenagem motora de 13 dentes (Ø 5 cm) no eixo/mandril e a receptora de 18 dentes (Ø 7,5 cm) no eixo traseiro.',
      'Instalar a Corrente 1 (L₁ ≈ 413,8 mm no berço / 407,8 mm plana) no Estágio 1 e a Corrente 2 (L₂ ≈ 545,7 mm) entre as engrenagens 10T traseira e 11T dianteira (Ø 4 cm).',
      'Ajustar a folga de ambas as correntes deixando cerca de 3 a 5 mm de deflexão no vão livre.',
    ],
    criticalTolerance: 'Desalinhamento axial entre pinhão e coroa ≤ 0,5 mm para evitar queda da corrente.',
  },
  {
    id: 'fase-5',
    phase: 5,
    title: 'Montagem do Barramento de Potência 12V e BTS7960',
    summary:
      'Implemente a alimentação principal isolando claramente as trilhas de alta corrente (até 43 A) da lógica de 5V/3,3V.',
    checklist: [
      'Conectar Bateria 12V 2,0 Ah → Chave Geral 30 A → Fusível Automotivo 35 A → Bornes B+ / B- do BTS7960.',
      'Conectar os cabos 12 AWG do motor ALOBRAX nos bornes M+ e M- do módulo BTS7960.',
      'Derivar 12V pós-fusível para a entrada do conversor Buck DC-DC ajustado rigorosamente para 5,00 V.',
    ],
    criticalTolerance: 'Medir 5,00 V ± 0,10 V na saída do Buck com multímetro antes de conectar o ESP32.',
  },
  {
    id: 'fase-6',
    phase: 6,
    title: 'Cabeamento Lógico ESP32 DOIT 30 Pinos ↔ BTS7960',
    summary:
      'Ligue os sinais PWM, Enable e leitura de corrente seguindo o esquema de pinagem validado.',
    checklist: [
      'Conectar GPIO 25 → RPWM, GPIO 26 → LPWM, GPIO 27 → R_EN e GPIO 14 → L_EN.',
      'Instalar divisor resistivo (10 kΩ série / 18 kΩ para GND) se utilizar R_IS (GPIO 34) e L_IS (GPIO 35).',
      'Interligar VCC do BTS7960 e VIN do ESP32 à saída de 5V com capacitor de 470 µF próximo ao ESP32.',
    ],
    criticalTolerance: 'Referência GND unificada em ponto único (estrela) no borne negativo B- do driver.',
  },
  {
    id: 'fase-7',
    phase: 7,
    title: 'Pareamento Bluetooth PS4 e Gravação do Firmware',
    summary:
      'Configure o endereço MAC Bluetooth esperado pelo controle DualShock 4 e carregue o código no ESP32.',
    checklist: [
      'Conectar o controle PS4 ao PC via USB e ler/gravar o endereço MAC Bluetooth usando SixaxisPairTool.',
      'Inserir o mesmo endereço MAC na constante PS4_MAC_ADDR da aba Firmware e compilar na Arduino IDE.',
      'Pressionar o botão PS do DualShock 4 com o ESP32 ligado e confirmar LED onboard sólido.',
    ],
    criticalTolerance: 'Biblioteca PS4Controller requer partição padrão e endereço MAC idêntico em maiúsculas/minúsculas.',
  },
  {
    id: 'fase-8',
    phase: 8,
    title: 'Bancada de Testes, Calibração e Comissionamento',
    summary:
      'Execute os testes progressivos com a locomotiva apoiada sobre cavaletes antes de colocá-la nos trilhos.',
    checklist: [
      'Elevar as rodas (teste a vazio) e acionar R2 suavemente verificando rotação correta para frente.',
      'Simular perda de sinal desligando o controle ou afastando-o: confirmar parada total em < 350 ms.',
      'Rodar em carga por 5 minutos e inspecionar temperatura do dissipador do BTS7960 (< 65 °C).',
    ],
    criticalTolerance: 'Corrente em vazio deve permanecer abaixo de 4,5 A; picos de partida < 35 A.',
  },
];

export const DIAGNOSTICS_MATRIX: DiagnosticItem[] = [
  {
    symptom: 'ESP32 reinicia ou desconecta o controle PS4 ao acelerar bruscamente',
    cause: 'Queda de tensão (brownout) nos 12V durante pico de partida do motor da parafusadeira.',
    solution: 'Adicionar capacitor eletrolítico 470–1000 µF na saída 5V do Buck, diodo Schottky na entrada do Buck e aumentar o slew-rate limiter no firmware.',
    severity: 'Crítico',
  },
  {
    symptom: 'Driver BTS7960 aquece acima de 70 °C após 2 minutos de operação',
    cause: 'Frequência PWM inadequada, atrito excessivo na corrente ou relação de transmissão muito longa.',
    solution: 'Manter PWM entre 15–20 kHz, afrouxar levemente a corrente (folga 3–5 mm) ou usar coroa maior (ex.: 40T).',
    severity: 'Crítico',
  },
  {
    symptom: 'Motor gira, mas o eixo das rodas patina ou faz estalos metálicos',
    cause: 'Anel de torque da parafusadeira ficou na posição de embreagem (1–25) ou modo impacto ativo.',
    solution: 'Girar o anel seletor totalmente até o ícone de broca (perfuração direta) e travar mecanicamente.',
    severity: 'Atenção',
  },
  {
    symptom: 'Controle DualShock 4 pisca branco/azul e não pareia com o ESP32',
    cause: 'Endereço MAC armazenado no controle PS4 difere da constante PS4_MAC_ADDR no código.',
    solution: 'Regravar o MAC no controle via SixaxisPairTool ou consultar o MAC BT base do ESP32 via esp_read_mac().',
    severity: 'Operacional',
  },
  {
    symptom: 'Locomotiva anda no sentido inverso ao pressionar R2',
    cause: 'Polaridade do motor invertida nos bornes M+/M- ou pinos RPWM/LPWM trocados.',
    solution: 'Inverter os fios M+ e M- nos bornes do módulo BTS7960 (mais rápido que alterar código).',
    severity: 'Operacional',
  },
];
