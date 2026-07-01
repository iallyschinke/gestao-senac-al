export interface Room {
  code: string;
  name: string;
  type: string;
  note: string;
  capacity?: number;
  status: 'DISPONIVEL' | 'EM_USO' | 'INDISPONIVEL';
  block?: string;
  floor?: string;
  airConditionerControl: 'SIM' | 'NAO' | 'SOLICITADO';
  projectorControl: 'SIM' | 'NAO' | 'SOLICITADO';
}

export interface Teacher {
  id: string;
  name: string;
  registration: string;
  email: string;
  phone?: string;
  department?: string;
  status: 'ATIVO' | 'INATIVO' | 'EXCLUIDO';
  role?: 'ADMIN' | 'PROFESSOR';
  passwordOrAccessCode?: string;
  photoUrl?: string;
  faceImageBase64?: string;
  faceId?: string;
  faceEmbedding?: number[];
  hasFaceEnrollment: boolean;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FaceRecognitionResult {
  approved: boolean;
  teacherId?: string;
  teacherName?: string;
  teacherEmail?: string;
  teacherRegistration?: string;
  teacherDepartment?: string;
  teacherPhotoUrl?: string;
  confidence: number;
  confidencePercent: number;
  status:
    | 'RECONHECIDO'
    | 'NAO_RECONHECIDO'
    | 'BAIXA_CONFIANCA'
    | 'BLOQUEADO'
    | 'SEM_FACE_CADASTRADA';
  message: string;
}

export type IdentificationMethod =
  | 'RECONHECIMENTO_FACIAL'
  | 'RECONHECIMENTO_FACIAL_AUTOMATICO'
  | 'MATRICULA_SENHA'
  | 'EMAIL_CONFIRMADO'
  | 'LIBERACAO_PORTEIRO'
  | 'MANUAL'
  | 'LIBERACAO_RECEPCAO';

export type IdentityValidationStatus =
  | 'AGUARDANDO'
  | 'VALIDANDO'
  | 'APROVADO'
  | 'NEGADO'
  | 'BAIXA_CONFIANCA'
  | 'PENDENTE_EMAIL'
  | 'LIBERADO_PORTEIRO';

export interface IdentityValidationResult {
  approved: boolean;
  teacherId?: string;
  teacherName?: string;
  teacherEmail?: string;
  teacherRegistration?: string;
  method: IdentificationMethod;
  confidence?: number;
  responsibleStaff?: string;
  justification?: string;
  validatedAt: string;
}

export interface KeyUsage {
  id: string;
  teacherId: string;
  teacherName: string;
  roomId: string; // matches code of the room
  roomName: string;
  roomCode?: string; // compatibility
  pickupDate: string;
  date?: string; // compatibility
  pickupTime: string;
  returnDate?: string;
  returnTime?: string;
  status: 'CHAVE_RETIRADA' | 'CHAVE_DEVOLVIDA' | 'PENDENTE' | 'EM_USO' | 'DEVOLVIDO';
  identificationMethod: IdentificationMethod;
  recognitionConfidence?: number;
  confirmedByEmail?: boolean;
  responsibleStaff?: string;
  manualJustification?: string;
  manualReason?: string; // compatibility
  createdAt: string;
  updatedAt: string;
  hasAC?: boolean;
  hasProjector?: boolean;
  obs?: string;
}

export interface UserLog {
  id: string;
  roomCode: string;
  teacherName: string;
  timestamp: string;
  action: 'RETIRADA' | 'DEVOLUCAO' | 'CRIACAO' | 'MANUTENÇÃO' | 'ALTERACAO' | 'TENTATIVA_FACIAL' | 'BLOQUEIO_FACIAL';
  details: string;
}

export interface LoggedUser {
  id?: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'SECRETARIA' | 'PROFESSOR';
  isExternalAuth?: boolean;
}

export interface FacialRecognitionAttempt {
  id: string;
  teacherId?: string;
  teacherName?: string;
  timestamp: string;
  date: string;
  time: string;
  status:
    | 'AGUARDANDO'
    | 'ANALISANDO'
    | 'RECONHECIDO'
    | 'NAO_RECONHECIDO'
    | 'BAIXA_CONFIANCA'
    | 'BLOQUEADO'
    | 'ACESSO_LIBERADO'
    | 'VALIDACAO_MANUAL_NECESSARIA';
  confidence?: number;
  cameraSource: string;
  approved: boolean;
  failureReason?: string;
}

export interface EmailConfirmation {
  id: string;
  teacherId: string;
  teacherName: string;
  email: string;
  roomCode: string;
  roomName: string;
  code: string;
  status: 'ENVIADO' | 'CONFIRMADO' | 'EXPIRADO' | 'CANCELADO';
  createdAt: string; // "13:56" or timestamp
  expiresAt: string; // ISO or date string/timestamp
  confirmedAt?: string;
}

export interface PhysicalIdentificationProfile {
  teacherId: string;
  teacherName: string;
  registration: string;
  email?: string;
  department?: string;
  photoUrl?: string;
  method: IdentificationMethod;
  confidence?: number;
  validatedAt: string;
}
