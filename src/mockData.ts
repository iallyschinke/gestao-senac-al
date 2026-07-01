import { Room, Teacher, KeyUsage, UserLog } from './types';

export const ROOMS_DATA_VERSION = 'salas-reais-arapiraca-v1';

const room = (
  code: string,
  name: string,
  type: string,
  floor: 'Térreo' | '1º Andar' | '2º Andar',
  note = 'Ambiente real da unidade Senac Arapiraca'
): Room => ({
  code,
  name,
  type,
  note,
  status: 'DISPONIVEL',
  block: 'Unidade Arapiraca',
  floor,
  airConditionerControl: 'SOLICITADO',
  projectorControl: 'SOLICITADO'
});

export const INITIAL_ROOMS: Room[] = [
  // TÉRREO
  room('TER-EXT', 'Áreas Externas (calçada, estacionamento, espaço de convivência)', 'Serviços e áreas comuns', 'Térreo'),
  room('TER-ARQ', 'Arquivo', 'Administrativo', 'Térreo'),
  room('TER-ATE', 'Atendimento', 'Administrativo', 'Térreo'),
  room('TER-ALM', 'Almoxarifado', 'Serviços e apoio', 'Térreo'),
  room('TER-AUD', 'Auditório', 'Auditório', 'Térreo'),
  room('TER-BIB', 'Biblioteca - CIC', 'Biblioteca', 'Térreo'),
  room('TER-COR', 'Corredores', 'Serviços e áreas comuns', 'Térreo'),
  room('TER-DEP', 'Depósito', 'Serviços e apoio', 'Térreo'),
  room('TER-EST', 'Esterilização', 'Laboratório', 'Térreo'),
  room('TER-EXP', 'Expurgo', 'Laboratório', 'Térreo'),
  ...Array.from({ length: 7 }, (_, i) => room(`TER-SA-${String(i + 1).padStart(2, '0')}`, `Sala de aula ${String(i + 1).padStart(2, '0')}`, 'Sala de aula', 'Térreo')),
  room('TER-LAB-BEL', 'Laboratório de Beleza', 'Laboratório', 'Térreo'),
  room('TER-LAB-COZ', 'Laboratório de Cozinha', 'Laboratório', 'Térreo'),
  room('TER-LAB-ENF', 'Laboratório de Enfermagem', 'Laboratório', 'Térreo'),
  room('TER-LAB-PAD', 'Laboratório de Padaria', 'Laboratório', 'Térreo'),
  room('TER-LAB-SB', 'Laboratório Sala e Bar', 'Laboratório', 'Térreo'),
  room('TER-MPR', 'Multiprocedimentos', 'Laboratório', 'Térreo'),
  room('TER-OUV', 'Ouvidoria', 'Administrativo', 'Térreo'),
  room('TER-REC', 'Recepção/Portaria', 'Administrativo', 'Térreo'),
  room('TER-INT', 'Sala de Interpretação', 'Sala especializada', 'Térreo'),
  room('TER-SEG', 'Sala de Segurança', 'Administrativo', 'Térreo'),
  room('TER-SEC', 'Secretaria', 'Administrativo', 'Térreo'),
  room('TER-TMK', 'Telemarketing', 'Administrativo', 'Térreo'),
  room('TER-VF', 'Vestiário Feminino', 'Serviços e apoio', 'Térreo'),
  room('TER-VM', 'Vestiário Masculino', 'Serviços e apoio', 'Térreo'),
  room('TER-VIT', 'Vitrine Educacional', 'Sala especializada', 'Térreo'),
  room('TER-WCF', 'WC. Fem.', 'Serviços e áreas comuns', 'Térreo'),
  room('TER-WCM', 'WC. Masc.', 'Serviços e áreas comuns', 'Térreo'),
  room('TER-WCPNE', 'WC. PNE.', 'Serviços e áreas comuns', 'Térreo'),

  // 1º ANDAR
  room('P1-LAB-VAR', 'Laboratório de varejo', 'Laboratório', '1º Andar'),
  room('P1-LAB-AC', 'Laboratório de análises clínicas', 'Laboratório', '1º Andar'),
  room('P1-ADM', 'Sala do administrativo', 'Administrativo', '1º Andar'),
  room('P1-ESTAR', 'Sala de estar', 'Serviços e apoio', '1º Andar'),
  room('P1-ARQ', 'Sala do arquivo', 'Administrativo', '1º Andar'),
  ...Array.from({ length: 14 }, (_, i) => room(`P1-SA-${String(i + 1).padStart(2, '0')}`, `Sala de aula ${String(i + 1).padStart(2, '0')}`, 'Sala de aula', '1º Andar')),
  ...Array.from({ length: 6 }, (_, i) => room(`P1-LAB-SW-${String(i + 1).padStart(2, '0')}`, `Laboratório de Software ${String(i + 1).padStart(2, '0')}`, 'Laboratório de Informática', '1º Andar')),
  room('P1-LAB-HW', 'Laboratório de Hardware', 'Laboratório de Informática', '1º Andar'),
  room('P1-LAB-RED', 'Laboratório de Redes', 'Laboratório de Informática', '1º Andar'),
  room('P1-CONV', 'Área de Convivência', 'Serviços e áreas comuns', '1º Andar'),
  room('P1-COPA', 'Copa', 'Serviços e apoio', '1º Andar'),
  room('P1-COORD', 'Coordenação', 'Administrativo', '1º Andar'),
  room('P1-COORD-G', 'Coord. Geral', 'Administrativo', '1º Andar'),
  room('P1-COMP', 'Compras', 'Administrativo', '1º Andar'),
  room('P1-COR', 'Corredores', 'Serviços e áreas comuns', '1º Andar'),
  room('P1-DEP-ARQ', 'Depósito / Arquivo Morto', 'Serviços e apoio', '1º Andar'),
  room('P1-FIN', 'Financeiro', 'Administrativo', '1º Andar'),
  room('P1-GER', 'Gerência', 'Administrativo', '1º Andar'),
  room('P1-INS', 'Instrutores', 'Administrativo', '1º Andar'),
  room('P1-MKT', 'Marketing', 'Administrativo', '1º Andar'),
  room('P1-PLAN', 'Planejamento', 'Administrativo', '1º Andar'),
  room('P1-PED', 'Pedagogos', 'Administrativo', '1º Andar'),
  room('P1-RH', 'RH', 'Administrativo', '1º Andar'),
  room('P1-MULTI', 'Sala Multi-uso', 'Sala multiuso', '1º Andar'),
  room('P1-REU', 'Sala de Reuniões', 'Sala de reunião', '1º Andar'),
  room('P1-SEC', 'Secretaria', 'Administrativo', '1º Andar'),
  room('P1-SGL', 'Serv.Gerais / Manut / Logística', 'Serviços e apoio', '1º Andar'),
  room('P1-SUB', 'Sub-Gerente', 'Administrativo', '1º Andar'),
  room('P1-TI', 'TI', 'Administrativo', '1º Andar'),
  room('P1-WCF', 'WC. Fem.', 'Serviços e áreas comuns', '1º Andar'),
  room('P1-WCM', 'WC. Masc.', 'Serviços e áreas comuns', '1º Andar'),
  room('P1-WCPNE', 'WC. PNE.', 'Serviços e áreas comuns', '1º Andar'),

  // 2º ANDAR
  room('P2-ARQ-P', 'Arquivo Permanente', 'Administrativo', '2º Andar'),
  room('P2-ATL', 'Ateliê', 'Laboratório', '2º Andar'),
  room('P2-CRIVI', 'CRIVI', 'Inovação', '2º Andar'),
  room('P2-COR', 'Corredores', 'Serviços e áreas comuns', '2º Andar'),
  room('P2-DEP', 'Depósito', 'Serviços e apoio', '2º Andar'),
  room('P2-LAB-HOSP', 'Laboratório de Hospedagem', 'Laboratório', '2º Andar'),
  room('P2-LAB-MOD', 'Laboratório modelagem, estilismo e design', 'Laboratório', '2º Andar'),
  room('P2-SA-15', 'Sala de aula 15', 'Sala de aula', '2º Andar'),
  room('P2-WCF', 'WC. Fem.', 'Serviços e áreas comuns', '2º Andar'),
  room('P2-WCM', 'WC. Masc.', 'Serviços e áreas comuns', '2º Andar'),
  room('P2-WCPCD', 'WC. PCD', 'Serviços e áreas comuns', '2º Andar')
];

export const INITIAL_TEACHERS: Teacher[] = [];
export const INITIAL_KEY_USAGES: KeyUsage[] = [];
export const INITIAL_LOGS: UserLog[] = [];
