import React, { useState, useEffect } from 'react';
import { Room, Teacher, KeyUsage, IdentificationMethod, FaceRecognitionResult, LoggedUser } from '../types';
import PickupValidation from './PickupValidation';
import TeacherRecognitionResult from './TeacherRecognitionResult';
import { 
  Key, 
  DoorOpen, 
  Search, 
  Check, 
  ArrowRight, 
  ShieldCheck, 
  Thermometer, 
  Video, 
  Layers, 
  Lock, 
  Users, 
  Info, 
  FileText,
  Clock,
  Calendar,
  AlertCircle
} from 'lucide-react';

interface KeyPickupProps {
  rooms: Room[];
  teachers: Teacher[];
  onAddKeyUsage: (usage: Omit<KeyUsage, 'id'>) => void;
  onRegisterFacialAttempt?: (attempt: any) => void;
  currentUser?: LoggedUser | null;
  onFlowComplete?: () => void;
}

type Steps = 'FACE_SCAN' | 'RESULT_CARD' | 'ALT_VALIDATION' | 'ROOM_SELECT' | 'CONFIRM';

export default function KeyPickup({ 
  rooms, 
  teachers, 
  onAddKeyUsage, 
  onRegisterFacialAttempt,
  currentUser,
  onFlowComplete 
}: KeyPickupProps) {
  const availableTeachers = currentUser?.role === 'PROFESSOR'
    ? teachers.filter((teacher) => teacher.id === currentUser.id)
    : teachers.filter((teacher) => teacher.status === 'ATIVO');

  // New Step Flow states
  const [currentStep, setCurrentStep] = useState<Steps>('FACE_SCAN');

  // Active validation states
  const [identifiedTeacher, setIdentifiedTeacher] = useState<Teacher | null>(null);
  const [recognitionResult, setRecognitionResult] = useState<FaceRecognitionResult | null>(null);
  const [validationMethod, setValidationMethod] = useState<IdentificationMethod>('RECONHECIMENTO_FACIAL');
  const [staffName, setStaffName] = useState<string | undefined>(undefined);
  const [justification, setJustification] = useState<string | undefined>(undefined);

  // Classroom selection states
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [hasAC, setHasAC] = useState(false);
  const [hasProjector, setHasProjector] = useState(false);
  const [obs, setObs] = useState('');

  // Clock metadata
  const [currentDateString, setCurrentDateString] = useState('09/06/2026');
  const [currentTimeString, setCurrentTimeString] = useState('12:24');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [successTimestamp, setSuccessTimestamp] = useState<{ date: string; time: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Search/Filters for Classroom selection tab
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('TODOS');

  // Sync Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentDateString(now.toLocaleDateString('pt-BR'));
      setCurrentTimeString(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  // Filter categories
  const categories = ['TODOS', 'SALA DE AULA', 'LABORATÓRIO', 'AUDITÓRIO', 'INOVAÇÃO', 'BIBLIOTECA', 'ADMINISTRATIVO', 'SERVIÇOS'];

  // Categorize helper
  const getRoomCategory = (type: string): string => {
    const t = type.toUpperCase();
    if (t.includes('AUDITÓRIO')) return 'AUDITÓRIO';
    if (t.includes('LABORATÓRIO') || t.includes('INFORMÁTICA')) return 'LABORATÓRIO';
    if (t.includes('BIBLIOTECA') || t.includes('LEITURA')) return 'BIBLIOTECA';
    if (t.includes('INOVAÇÃO') || t.includes('CRIVI')) return 'INOVAÇÃO';
    if (t.includes('ADMINISTRATIVO')) return 'ADMINISTRATIVO';
    if (t.includes('SERVIÇOS') || t.includes('ÁREAS COMUNS') || t.includes('APOIO')) return 'SERVIÇOS';
    return 'SALA DE AULA';
  };

  const filteredRooms = rooms.filter(room => {
    const matchesSearch = 
      room.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      room.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      room.type.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (activeCategory === 'TODOS') return matchesSearch;
    return matchesSearch && getRoomCategory(room.type) === activeCategory;
  });

  // Action callbacks
  const handleFacialRecognized = (result: FaceRecognitionResult, teacher: Teacher) => {
    setIdentifiedTeacher(teacher);
    setRecognitionResult(result);
    setValidationMethod('RECONHECIMENTO_FACIAL');
    setStaffName(undefined);
    setJustification(undefined);
    setCurrentStep('RESULT_CARD');
  };

  const handleAltValidationSuccess = (result: {
    teacher: Teacher;
    method: IdentificationMethod;
    confidence?: number;
    staffName?: string;
    justification?: string;
  }) => {
    setIdentifiedTeacher(result.teacher);
    setValidationMethod(result.method);
    setStaffName(result.staffName);
    setJustification(result.justification);
    
    // Create an equivalent FaceRecognitionResult for result card compatibility
    const recognitionObj: FaceRecognitionResult = {
      approved: true,
      teacherId: result.teacher.id,
      teacherName: result.teacher.name,
      teacherEmail: result.teacher.email,
      teacherRegistration: result.teacher.registration,
      teacherDepartment: result.teacher.department,
      teacherPhotoUrl: result.teacher.photoUrl,
      confidence: result.confidence || 1.0,
      confidencePercent: Math.round((result.confidence || 1.0) * 100),
      status: 'RECONHECIDO',
      message: 'Identidade validada com sucesso.',
    };
    setRecognitionResult(recognitionObj);
    setCurrentStep('ROOM_SELECT');
  };

  const handleConfirmRoom = (room: Room) => {
    if (room.status !== 'DISPONIVEL') return;
    setSelectedRoom(room);
    setCurrentStep('CONFIRM');
  };

  const handleFinalCheckout = () => {
    if (!selectedRoom || !identifiedTeacher) return;

    setIsSubmitting(true);
    
    // Save current date hour for final printout
    const finalDate = currentDateString;
    const finalTime = currentTimeString;

    setTimeout(() => {
      onAddKeyUsage({
        roomId: selectedRoom.code,
        roomCode: selectedRoom.code,
        roomName: selectedRoom.name,
        teacherId: identifiedTeacher.id,
        teacherName: identifiedTeacher.name,
        pickupDate: finalDate,
        date: finalDate, // compatibility
        pickupTime: finalTime,
        status: 'CHAVE_RETIRADA',
        identificationMethod: validationMethod,
        recognitionConfidence: recognitionResult?.confidence,
        confirmedByEmail: validationMethod === 'EMAIL_CONFIRMADO',
        responsibleStaff: staffName || 'Porteiro da Guarita',
        manualJustification: justification,
        manualReason: justification, // compatibility
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        hasAC,
        hasProjector,
        obs
      });

      setIsSubmitting(false);
      setSuccessTimestamp({ date: finalDate, time: finalTime });
      setSubmitSuccess(true);

      // Back to initial step after display duration
      setTimeout(() => {
        if (onFlowComplete) {
          onFlowComplete();
          return;
        }
        setCurrentStep('FACE_SCAN');
        setIdentifiedTeacher(null);
        setRecognitionResult(null);
        setSelectedRoom(null);
        setHasAC(false);
        setHasProjector(false);
        setObs('');
        setSubmitSuccess(false);
        setSuccessTimestamp(null);
      }, 4000);

    }, 1200);
  };

  const resetFlow = () => {
    setCurrentStep('FACE_SCAN');
    setIdentifiedTeacher(null);
    setRecognitionResult(null);
    setSelectedRoom(null);
    setHasAC(false);
    setHasProjector(false);
    setObs('');
  };

  const getMethodBadgeLabel = (method: IdentificationMethod) => {
    switch (method) {
      case 'RECONHECIMENTO_FACIAL':
        return 'Reconhecimento Facial';
      case 'MATRICULA_SENHA':
        return 'Matrícula e Senha Pessoal';
      case 'EMAIL_CONFIRMADO':
        return 'Confirmação OTP por E-mail';
      case 'LIBERACAO_PORTEIRO':
        return 'Bypass Manual pelo Porteiro';
      default:
        return 'Controle Credenciado';
    }
  };

  return (
    <div id="expanded-key-pickup-wizard" className="space-y-6 max-w-5xl mx-auto text-slate-800">
      
      {!currentUser && (
        <div className="bg-[#ecf5fe] border border-[#d2e4ff] text-[#003e6e] rounded-xl p-3 text-xs font-bold">
          Modo Portaria: identifique-se por reconhecimento facial ou matrícula/token. Nenhum login de professor é necessário.
        </div>
      )}

      {currentUser?.role === 'PROFESSOR' && (
        <div className="bg-[#ecf5fe] border border-[#d2e4ff] text-[#003e6e] rounded-xl p-3 text-xs font-bold">
          Você está acessando como professor. A retirada será vinculada apenas à sua própria conta.
        </div>
      )}

      {/* Wizard Progress Stepper Indicator */}
      <div className="bg-white rounded-2xl border border-[#c1c7d2]/40 shadow-xs px-6 py-4 flex justify-between items-center relative overflow-hidden">
        <div className="flex items-center gap-2 sm:gap-6 z-10 w-full justify-around sm:justify-start">
          
          {/* Step 1: Face scan */}
          <div className="flex items-center gap-2">
            <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              currentStep === 'FACE_SCAN' || currentStep === 'ALT_VALIDATION'
                ? 'bg-[#005595] text-white ring-4 ring-blue-100' 
                : 'bg-green-700 text-white' 
            }`}>
              {identifiedTeacher ? <Check className="w-4 h-4" /> : '1'}
            </span>
            <span className={`text-xs font-bold hidden sm:inline ${currentStep === 'FACE_SCAN' || currentStep === 'ALT_VALIDATION' ? 'text-[#003e6e]' : 'text-slate-505'}`}>
              Identificação Biométrica
            </span>
          </div>

          <span className="h-0.5 bg-slate-200 w-12 hidden sm:block" />

          {/* Step 2: Recognized result & welcome */}
          <div className="flex items-center gap-2">
            <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              currentStep === 'RESULT_CARD' 
                ? 'bg-[#005595] text-white ring-4 ring-blue-100' 
                : currentStep === 'ROOM_SELECT' || currentStep === 'CONFIRM' 
                  ? 'bg-green-700 text-white' 
                  : 'bg-slate-100 text-slate-400'
            }`}>
              {identifiedTeacher && currentStep !== 'RESULT_CARD' ? <Check className="w-4 h-4" /> : '2'}
            </span>
            <span className={`text-xs font-bold hidden sm:inline ${currentStep === 'RESULT_CARD' ? 'text-[#003e6e]' : 'text-slate-500'}`}>
              Confirmação de Perfil
            </span>
          </div>

          <span className="h-0.5 bg-slate-200 w-12 hidden sm:block" />

          {/* Step 3: Choose key */}
          <div className="flex items-center gap-2">
            <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              currentStep === 'ROOM_SELECT' 
                ? 'bg-[#005595] text-white ring-4 ring-blue-100' 
                : currentStep === 'CONFIRM'
                  ? 'bg-green-700 text-white'
                  : 'bg-slate-100 text-slate-400'
            }`}>
              {selectedRoom ? <Check className="w-4 h-4" /> : '3'}
            </span>
            <span className={`text-xs font-bold hidden sm:inline ${currentStep === 'ROOM_SELECT' ? 'text-[#003e6e]' : 'text-slate-505'}`}>
              Escolha da Chave
            </span>
          </div>

          <span className="h-0.5 bg-slate-200 w-12 hidden sm:block" />

          {/* Step 4: Checkout */}
          <div className="flex items-center gap-2">
            <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              currentStep === 'CONFIRM' 
                ? 'bg-[#005595] text-white ring-4 ring-blue-100' 
                : 'bg-slate-100 text-slate-400'
            }`}>
              4
            </span>
            <span className={`text-xs font-bold hidden sm:inline ${currentStep === 'CONFIRM' ? 'text-[#003e6e]' : 'text-slate-500'}`}>
              Confirmar Retirada
            </span>
          </div>

        </div>

        {/* Clock display */}
        <div className="hidden md:flex items-center gap-4 text-xs font-mono font-bold text-slate-500 border-l border-slate-200 pl-4">
          <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {currentDateString}</span>
          <span className="flex items-center gap-1 text-[#005595]"><Clock className="w-3.5 h-3.5" /> {currentTimeString}</span>
        </div>
      </div>

      {/* STEP 1: AUTOMATIC FACE ACQUISITION WITH PROFILE PRE-FILL */}
      {currentStep === 'FACE_SCAN' && (
        <div className="animate-fade-in" id="wizard-facial-scan">
          <PickupValidation 
            teachers={availableTeachers}
            onValidationSuccess={handleAltValidationSuccess}
            onCancel={resetFlow}
            onRegisterAttempt={onRegisterFacialAttempt ? onRegisterFacialAttempt : () => {}}
          />
        </div>
      )}

      {/* STEP 3: IDENTIFIED PROFILE DISPLAY */}
      {currentStep === 'RESULT_CARD' && identifiedTeacher && recognitionResult && (
        <div className="space-y-4 animate-fade-in" id="wizard-result-card">
          <div className="max-w-xl mx-auto text-center space-y-1">
            <h3 className="font-title text-base font-black text-slate-800 uppercase tracking-wide">
              Bem-vindo, {identifiedTeacher.name}.
            </h3>
            <p className="text-xs text-slate-500">
              Sua identidade foi verificada de forma segura pelo leitor eletrônico da guarita.
            </p>
          </div>

          <TeacherRecognitionResult 
            teacher={identifiedTeacher}
            result={recognitionResult}
            onContinue={() => setCurrentStep('ROOM_SELECT')}
            onCancel={resetFlow}
          />
        </div>
      )}

      {/* STEP 4: CLASSROOM SELECTION LIST */}
      {currentStep === 'ROOM_SELECT' && identifiedTeacher && (
        <div className="space-y-4 animate-fade-in" id="wizard-room-selection">
          
          {/* Header block for Classroom selection */}
          <div className="bg-white rounded-2xl border border-[#c1c7d2]/40 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
              <div>
                <h3 className="font-title text-bbase sm:text-base font-black text-[#003e6e] flex items-center gap-2 uppercase tracking-wide">
                  <Key className="w-5 h-5 text-[#005595]" />
                  Escolha a chave que deseja retirar
                </h3>
                <p className="text-xs text-slate-400">
                  Professor identificado: <strong className="text-slate-80
                  ">{identifiedTeacher.name}</strong>. Selecione um espaço acadêmico habilitado.
                </p>
              </div>

              {/* Classroom filter input */}
              <div className="relative flex items-center bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 w-full sm:w-72 focus-within:ring-2 focus-within:ring-[#005595]">
                <Search className="w-4 h-4 text-[#005595] mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder="Pesquisar por sala ou código..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent border-none text-xs text-slate-800 placeholder-slate-405 focus:ring-0 outline-none w-full font-medium"
                />
              </div>
            </div>

            {/* Quick Categories Filter */}
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-[#005595] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Grid list block */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="rooms-step3-active">
            {filteredRooms.map((room) => {
              const category = getRoomCategory(room.type);
              const isAvailable = room.status === 'DISPONIVEL';
              const isInUse = room.status === 'EM_USO';
              const isLocked = room.status === 'INDISPONIVEL';

              return (
                <div 
                  key={room.code}
                  className={`p-4.5 rounded-2xl border transition-all flex flex-col justify-between h-44 ${
                    isAvailable 
                      ? 'bg-white border-[#c1c7d2]/40 hover:border-[#005595] hover:shadow-md hover:scale-[1.01] cursor-pointer'
                      : 'bg-slate-50 border-slate-200 opacity-75'
                  }`}
                  onClick={() => isAvailable && handleConfirmRoom(room)}
                >
                  <div className="space-y-1.5">
                    
                    {/* Headers status line */}
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] uppercase tracking-wider bg-[#ecf5fe] text-[#003e6e] px-2 py-0.5 rounded font-bold">
                        {category}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isAvailable 
                          ? 'bg-green-50 text-green-700' 
                          : isInUse 
                            ? 'bg-amber-50 text-amber-700' 
                            : 'bg-red-50 text-red-700'
                      }`}>
                        {room.status === 'DISPONIVEL' ? 'Disponível' : room.status === 'EM_USO' ? 'Em uso' : 'Indisponível'}
                      </span>
                    </div>

                    {/* Alocator Info details */}
                    <div className="space-y-0.5 pt-1">
                      <h4 className="font-title text-base font-black text-slate-800 leading-tight flex items-center gap-1.5">
                        <Key className={`w-4 h-4 ${isAvailable ? 'text-[#005595]' : 'text-slate-400'}`} />
                        {room.name}
                      </h4>
                      <p className="text-[11px] text-slate-500 font-mono font-bold uppercase">{room.code}</p>
                    </div>

                    <p className="text-[10px] text-slate-400 font-medium">
                      {room.type} {room.capacity ? `• Suporta ${room.capacity} alunos` : ''}
                    </p>
                  </div>

                  {/* Actions alocations */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-450 font-bold">SENAC_SEC</span>
                    
                    {isAvailable ? (
                      <button
                        type="button"
                        className="px-3.5 py-1.5 bg-[#005595] hover:bg-[#003e6e] text-white text-[11px] font-black rounded-lg flex items-center gap-1 duration-100 cursor-pointer shadow-2xs"
                      >
                        Selecionar chave
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                        {isInUse ? 'Chave em uso' : 'Bloqueada'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredRooms.length === 0 && (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 italic">
                Nenhum local ativo encontrado com a busca.
              </div>
            )}
          </div>

          {/* Back trigger */}
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={resetFlow}
              className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer"
            >
              Reiniciar Identificação
            </button>
          </div>

        </div>
      )}

      {/* STEP 5: FINAL CHECKOUT CONFIRMATION AND SUMMARY */}
      {currentStep === 'CONFIRM' && selectedRoom && identifiedTeacher && (
        <div className="space-y-6 animate-fade-in" id="wizard-confirm-checkout">
          
          <div className="bg-white border border-[#c1c7d2]/40 rounded-2xl p-5 shadow-xs relative">
            <h4 className="font-title text-base sm:text-lg font-black text-[#003e6e] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-green-600 animate-bounce" />
              Confirme a retirada da chave
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Por favor, confirme as configurações do local para destravar física do chaveiro Senac.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Summary Details sheet */}
            <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5">
              
              <div className="flex justify-between items-center border-b border-slate-150 pb-2">
                <span className="font-bold text-xs text-[#003e6e] uppercase tracking-wider">
                  Resumo de Autorização de Saída
                </span>
                <span className="bg-[#ecf5fe] border border-[#d2e4ff]/80 font-bold text-[9.5px] text-[#003e6e] px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Método: {getMethodBadgeLabel(validationMethod)}
                </span>
              </div>

              {/* Grid content */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Professor Info card */}
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex gap-3 items-center min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-slate-200 overflow-hidden shrink-0">
                    {identifiedTeacher.photoUrl ? (
                      <img src={identifiedTeacher.photoUrl} alt="Foto cadastrada" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-slate-400 bg-slate-100">
                        {identifiedTeacher.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 text-xs">
                    <span className="block text-[9px] font-bold text-slate-400 uppercase">Professor Autorizado</span>
                    <strong className="block text-slate-800 truncate" title={identifiedTeacher.name}>
                      {identifiedTeacher.name}
                    </strong>
                    <span className="block text-[10px] text-slate-500 font-mono">REG: {identifiedTeacher.registration || 'S/M'}</span>
                  </div>
                </div>

                {/* Classroom Info card */}
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex gap-3 items-center min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-[#ecf5fe] text-[#005595] flex items-center justify-center shrink-0">
                    <Key className="w-6 h-6 shrink-0" />
                  </div>
                  <div className="min-w-0 flex-1 text-xs">
                    <span className="block text-[9px] font-bold text-slate-400 uppercase">Sala Selecionada</span>
                    <strong className="block text-[#005595] truncate">
                      {selectedRoom.name}
                    </strong>
                    <span className="block text-[10px] text-slate-500 font-mono">Código: {selectedRoom.code}</span>
                  </div>
                </div>

              </div>

              {/* Clock automatic details */}
              <div className="grid grid-cols-2 gap-4 bg-[#f6faff]/60 p-3.5 rounded-xl border border-[#c1c7d2]/30 text-xs">
                <div>
                  <span className="block text-[9px] text-slate-400 font-bold uppercase">Data de Retirada</span>
                  <strong className="block text-slate-800 flex items-center gap-1 mt-0.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {currentDateString}
                  </strong>
                </div>
                <div>
                  <span className="block text-[9px] text-slate-400 font-bold uppercase">Hora de Retirada</span>
                  <strong className="block text-slate-850 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-[#005595]" />
                    {currentTimeString}
                  </strong>
                </div>
              </div>

              {/* Optional Supports parameters */}
              <div className="bg-[#f0f7ff]/40 p-4 rounded-xl border border-[#d2e4ff] space-y-3">
                <span className="text-[11px] font-bold text-[#003e6e] uppercase tracking-wider block">
                  Controles de Acessórios Alocados (Simulação):
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer select-none transition-colors ${
                    hasAC ? 'bg-white border-[#005595] shadow-2xs' : 'bg-white/80 border-slate-200 hover:bg-slate-50'
                  }`}>
                    <input
                      type="checkbox"
                      checked={hasAC}
                      onChange={(e) => setHasAC(e.target.checked)}
                      className="rounded text-[#005595] focus:ring-[#005595] w-4 h-4 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Thermometer className="w-3.5 h-3.5 text-sky-505" /> Ar Condicionado
                    </span>
                  </label>

                  <label className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer select-none transition-colors ${
                    hasProjector ? 'bg-white border-[#005595] shadow-2xs' : 'bg-white/80 border-slate-200 hover:bg-slate-50'
                  }`}>
                    <input
                      type="checkbox"
                      checked={hasProjector}
                      onChange={(e) => setHasProjector(e.target.checked)}
                      className="rounded text-[#005595] focus:ring-[#005595] w-4 h-4 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Video className="w-3.5 h-3.5 text-indigo-505" /> Projetor Multimídia
                    </span>
                  </label>
                </div>
              </div>

              {/* Comments */}
              <div className="space-y-1.5 text-xs">
                <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1" htmlFor="obs-final">
                  <FileText className="w-4 h-4 text-[#005595]" /> Observações Finais de Liberação:
                </label>
                <textarea
                  id="obs-final"
                  value={obs}
                  onChange={(e) => setObs(e.target.value)}
                  placeholder="Ex: Pegou caneta de quadro extra..."
                  rows={2}
                  className="w-full border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-1 focus:ring-[#005595] resize-none text-xs bg-slate-50"
                />
              </div>

            </div>

            {/* Actions triggers column */}
            <div className="md:col-span-5 space-y-4">
              
              <div className="bg-slate-55 rounded-2xl border border-slate-200 p-6 text-center flex flex-col justify-between h-full min-h-[260px] shadow-inner">
                
                {submitSuccess && successTimestamp ? (
                  <div className="py-6 space-y-4 animate-scale-up" id="success-message-checkout">
                    <div className="w-16 h-16 bg-green-55 rounded-full border border-green-200 text-green-700 mx-auto flex items-center justify-center shadow-md animate-pulse">
                      <Check className="w-9 h-9 font-black" />
                    </div>
                    <div className="space-y-2">
                      <strong className="block text-slate-800 text-sm">Registro Automatizado!</strong>
                      <p className="text-xs text-green-800 leading-normal font-medium bg-green-50 p-3 rounded-xl border border-green-200 max-w-xs mx-auto">
                        Chave retirada com sucesso. Registro realizado às <strong>{successTimestamp.time}</strong> do dia <strong>{successTimestamp.date}</strong>.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4 py-4">
                      <div className="w-12 h-12 bg-[#005595]/10 text-[#005595] rounded-full mx-auto flex items-center justify-center border border-[#d2e4ff] shadow-xs">
                        <Key className="w-6 h-6" />
                      </div>
                      <div className="space-y-1.5">
                        <strong className="block text-sm text-slate-800 font-black uppercase tracking-wide">
                          Segurança Senac
                        </strong>
                        <p className="text-xs text-slate-550 leading-relaxed max-w-xs mx-auto font-medium">
                          Ao clicar em confirmar, o sistema registrará a alocação e atualizará a sala para "Em uso".
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 pt-4 border-t border-slate-200/50">
                      <button
                        type="button"
                        onClick={handleFinalCheckout}
                        disabled={isSubmitting}
                        className="w-full py-3 bg-green-700 hover:bg-green-800 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 duration-100 cursor-pointer disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <>
                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                            Destravando Chaveiro...
                          </>
                        ) : (
                          <>
                            <Check className="w-4.5 h-4.5" />
                            Confirmar retirada da chave
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setCurrentStep('ROOM_SELECT')}
                        disabled={isSubmitting}
                        className="w-full py-2 text-slate-500 hover:text-slate-800 font-bold text-xs text-center border-none bg-transparent cursor-pointer"
                      >
                        Voltar para Salas
                      </button>
                    </div>
                  </>
                )}

              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
