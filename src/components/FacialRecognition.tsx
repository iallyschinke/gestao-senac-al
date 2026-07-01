import React, { useState, useEffect } from 'react';
import { Room, Teacher, FacialRecognitionAttempt } from '../types';
import { Camera, ShieldAlert, Play, RefreshCw, RefreshCw as LoopIcon, Smile, User, AlertTriangle, ChevronRight, UserX, DoorOpen, ShieldCheck, HelpCircle } from 'lucide-react';
import WebcamCapture from './WebcamCapture';
import { findBestFaceMatch, validateFaceCapture, MIN_FACE_CONFIDENCE } from '../utils/faceRecognition';

interface FacialRecognitionProps {
  rooms: Room[];
  teachers: Teacher[];
  onSuccessfulVerification: (teacher: Teacher, roomCode: string, trackingMethod: 'RECONHECIMENTO_FACIAL' | 'EMAIL_CONFIRMADO', confidence?: number) => void;
  onInitiateManualId: () => void;
  logAttempt: (attempt: FacialRecognitionAttempt) => void;
  staffUser: { name: string; role: string } | null;
}

export default function FacialRecognition({
  rooms,
  teachers,
  onSuccessfulVerification,
  onInitiateManualId,
  logAttempt,
  staffUser,
}: FacialRecognitionProps) {
  const [realCapturedBase64, setRealCapturedBase64] = useState<string | null>(null);
  const [recognitionState, setRecognitionState] = useState<'IDLE' | 'ANALYZING' | 'RECOGNIZED' | 'LOW_CONFIDENCE' | 'FAILED' | 'BLOCKED_INACTIVE'>('IDLE');
  const [cameraSource] = useState('Webcam Principal - Guarita Norte');
  const [selectedRoomCode, setSelectedRoomCode] = useState('');
  
  // Scanned professor state
  const [detectedTeacher, setDetectedTeacher] = useState<Teacher | null>(null);
  const [confidence, setConfidence] = useState<number>(0);
  const [errorStatus, setErrorStatus] = useState('');
  const [showRoomSelection, setShowRoomSelection] = useState(false);
  const [candidatesCount, setCandidatesCount] = useState(0);

  const handleCapture = async (img: string) => {
    setRealCapturedBase64(img);
    setErrorStatus('');
    setRecognitionState('ANALYZING');
    setDetectedTeacher(null);
    setShowRoomSelection(false);

    // Filter active enrolled teachers just to see count for reporting
    const enrolledActiveCount = teachers.filter(t => t.status === 'ATIVO' && t.hasFaceEnrollment).length;
    setCandidatesCount(enrolledActiveCount);

    // Let user see scanning animation for 1000ms
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR');

    try {
      // 1. Validate image properties for camera blocks, hands, lights etc.
      const valResult = await validateFaceCapture(img);
      if (!valResult.valid) {
        setRecognitionState('FAILED');
        const isDarkOrCovered = valResult.reason?.includes('escuro') || valResult.reason?.includes('coberta') || valResult.reason?.includes('iluminação');
        const errorMsg = isDarkOrCovered 
          ? 'Não foi possível detectar um rosto válido. Verifique a iluminação e tente novamente.' 
          : 'Imagem inválida. Posicione o rosto corretamente diante da câmera.';
        
        setErrorStatus(errorMsg);

        logAttempt({
          id: 'att-' + Math.random().toString(36).substring(2, 9),
          timestamp: `${timeStr} - ${dateStr}`,
          date: dateStr,
          time: timeStr,
          status: 'NAO_RECONHECIDO',
          confidence: 0,
          cameraSource,
          approved: false,
          failureReason: valResult.reason || 'Validação de captura falhou.'
        });
        return;
      }

      // 2. Search candidates database
      const matchResult = await findBestFaceMatch(img, teachers);

      if (matchResult.approved && matchResult.teacher) {
        const matched = matchResult.teacher;

        if (matched.status === 'INATIVO') {
          setDetectedTeacher(matched);
          setConfidence(matchResult.confidence);
          setRecognitionState('BLOCKED_INACTIVE');
          setErrorStatus('Acesso bloqueado: Este professor está com cadastro INATIVO no sistema.');

          logAttempt({
            id: 'att-' + Math.random().toString(36).substring(2, 9),
            teacherId: matched.id,
            teacherName: matched.name,
            timestamp: `${timeStr} - ${dateStr}`,
            date: dateStr,
            time: timeStr,
            status: 'BLOQUEADO',
            confidence: matchResult.confidence,
            cameraSource,
            approved: false,
            failureReason: 'Professor inativo na base de dados.'
          });
          return;
        }

        // Active success!
        setDetectedTeacher(matched);
        setConfidence(matchResult.confidence);
        setRecognitionState('RECOGNIZED');

        logAttempt({
          id: 'att-' + Math.random().toString(36).substring(2, 9),
          teacherId: matched.id,
          teacherName: matched.name,
          timestamp: `${timeStr} - ${dateStr}`,
          date: dateStr,
          time: timeStr,
          status: 'RECONHECIDO',
          confidence: matchResult.confidence,
          cameraSource,
          approved: true
        });

      } else {
        // Match failed, check reasons
        setDetectedTeacher(null);
        setConfidence(matchResult.confidence || 0);

        if (matchResult.reason && matchResult.reason.includes('cadastro facial ativo')) {
          setRecognitionState('FAILED');
          setErrorStatus('Nenhum professor possui cadastro facial ativo.');

          logAttempt({
            id: 'att-' + Math.random().toString(36).substring(2, 9),
            timestamp: `${timeStr} - ${dateStr}`,
            date: dateStr,
            time: timeStr,
            status: 'NAO_RECONHECIDO',
            confidence: 0,
            cameraSource,
            approved: false,
            failureReason: 'Nenhum professor possui cadastro facial ativo.'
          });
        } else {
          setRecognitionState('LOW_CONFIDENCE');
          setErrorStatus('Reconhecimento cancelado. Confiança abaixo de 70%.');

          logAttempt({
            id: 'att-' + Math.random().toString(36).substring(2, 9),
            timestamp: `${timeStr} - ${dateStr}`,
            date: dateStr,
            time: timeStr,
            status: 'BAIXA_CONFIANCA',
            confidence: matchResult.confidence || 0,
            cameraSource,
            approved: false,
            failureReason: matchResult.reason || 'Confiança abaixo de 70%.'
          });
        }
      }
    } catch (err: any) {
      setRecognitionState('FAILED');
      setErrorStatus('Erro técnico no processamento local da biometria.');
    }
  };

  const handleClear = () => {
    setRecognitionState('IDLE');
    setDetectedTeacher(null);
    setConfidence(0);
    setErrorStatus('');
    setShowRoomSelection(false);
    setRealCapturedBase64(null);
  };

  const handleCheckoutKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!detectedTeacher) return;

    if (!selectedRoomCode) {
      alert('Selecione uma sala para desbloquear.');
      return;
    }

    const roomObj = rooms.find((r) => r.code === selectedRoomCode);
    if (!roomObj || roomObj.status !== 'DISPONIVEL') {
      alert('Esta sala já está em uso ou indisponível. Selecione outro ambiente.');
      return;
    }

    onSuccessfulVerification(detectedTeacher, selectedRoomCode, 'RECONHECIMENTO_FACIAL', confidence);
    handleClear();
  };

  return (
    <div id="facial-recognition-container" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* WEBCAM CAMERA COMPONENT CANVAS: Col Span 5 */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#c1c7d2]/40 shadow-sm p-4 text-center space-y-4 flex flex-col items-center justify-between">
          <div className="w-full flex justify-between items-center text-xs pb-1.5 border-b border-slate-100">
            <span className="font-bold text-[#003e6e] flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
              WEBCAM EM TEMPO REAL
            </span>
            <span className="text-[10px] text-slate-500 font-mono uppercase bg-slate-100 px-2 py-0.5 rounded">
              PORTARIA_ACT_1
            </span>
          </div>

          <div className="w-full flex flex-col items-center space-y-3">
            {!realCapturedBase64 ? (
              <div className="w-full relative">
                <WebcamCapture
                  onCapture={handleCapture}
                  onClear={handleClear}
                />
                <div className="absolute top-2 right-2 pointer-events-none bg-[#005595]/80 text-[#ffffff] font-mono text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs z-10">
                  LIVE FEED
                </div>
              </div>
            ) : (
              <div className="w-full space-y-3 flex flex-col items-center">
                <div className="w-full aspect-square bg-[#101726] rounded-2xl relative overflow-hidden flex flex-col items-center justify-center shadow-lg border-2 border-[#005595]">
                  <img src={realCapturedBase64} alt="Captured Portal Real" className="w-[102%] h-[102%] object-cover" />
                  <div className="absolute inset-x-0 bottom-4 text-center z-10 pointer-events-none">
                    <span className="bg-black/85 px-3 py-1 text-[10px] text-white rounded font-bold border border-[#005595] tracking-wide">
                      IMAGEM CAPTURADA
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClear}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition-colors"
                >
                  Tentar de novo (Limpar Captura)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* FEEDBACK STATUS AND PROCESS FLOW: Col Span 7 */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#c1c7d2]/40 shadow-sm p-6 flex flex-col justify-between min-h-[380px]">
          <div className="space-y-4 w-full">
            
            {/* Header description */}
            <div className="border-b border-slate-100 pb-3">
              <h4 className="font-title text-base font-bold text-[#003e6e]">Resultados da Análise Biométrica</h4>
              <p className="text-xs text-[#727781]">O sistema verifica instantaneamente as credenciais faciais contra o banco de professores ativos do Senac.</p>
            </div>

            {/* 1. IDLE STATUS DEFAULT PLACEHOLDER */}
            {recognitionState === 'IDLE' && (
              <div className="space-y-4 py-8 text-center max-w-sm mx-auto">
                <div className="w-12 h-12 rounded-full bg-blue-50 text-[#005595] flex items-center justify-center mx-auto text-sm font-black font-mono shadow-2xs">!</div>
                <div className="space-y-1">
                  <h5 className="font-bold text-[#003e6e] text-sm">Leitor Biométrico Aguardando</h5>
                  <p className="text-xs text-[#414750] leading-relaxed">
                    Por favor, ative a câmera e posicione o rosto de forma centralizada. Clique em <strong>Capturar rosto</strong> para efetuar a leitura automatizada.
                  </p>
                </div>
              </div>
            )}

            {/* 2. ANALYZING IN PROGRESS STATE */}
            {recognitionState === 'ANALYZING' && (
              <div className="space-y-4 py-8 text-center max-w-sm mx-auto">
                <RefreshCw className="w-10 h-10 text-[#005595] animate-spin mx-auto" />
                <div className="space-y-1">
                  <h5 className="font-bold text-[#003e6e] text-sm font-mono tracking-wide">
                    {candidatesCount > 0 
                      ? `Verificando biometria em ${candidatesCount} ${candidatesCount === 1 ? 'usuário cadastrado' : 'usuários cadastrados'}...`
                      : 'Processando vetor facial...'
                    }
                  </h5>
                  <p className="text-xs text-[#414750]">Analisando traços faciais e calculando similaridade espectral...</p>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-[#fdc003] h-full w-2/3 rounded-full animate-pulse" />
                </div>
              </div>
            )}

            {/* 3. RECOGNIZED - SUCCESS STATE */}
            {recognitionState === 'RECOGNIZED' && detectedTeacher && (
              <div className="space-y-4 animate-fade-in">
                
                {/* Approved Header Message */}
                <div className="p-3.5 bg-green-50 text-green-900 rounded-xl border border-green-250 flex items-start gap-2.5 shadow-2xs">
                  <div className="bg-green-100 text-green-800 p-1 rounded-full mt-0.5">
                    <ShieldCheck className="w-4 h-4 text-green-700" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-green-800 uppercase tracking-tight">Rosto reconhecido com sucesso.</h5>
                    <p className="text-[11.5px] text-green-900 mt-1">
                      <strong>Rosto reconhecido com sucesso. Confiança: {Math.round(confidence * 100)}%. Professor: {detectedTeacher.name}.</strong>
                    </p>
                  </div>
                </div>

                {/* Teacher Meta Grid */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 gap-3 text-xs text-[#414750]">
                  <div>
                    <span className="text-[#727781] block uppercase text-[9px] font-bold">Nome do Professor</span>
                    <strong className="text-[#141d23] text-sm font-title font-bold block">{detectedTeacher.name}</strong>
                  </div>
                  <div>
                    <span className="text-[#727781] block uppercase text-[9px] font-bold">Matrícula</span>
                    <strong className="text-[#141d23] font-mono block">{detectedTeacher.registration || 'Não Registrado'}</strong>
                  </div>
                  <div>
                    <span className="text-[#727781] block uppercase text-[9px] font-bold">Departamento Acadêmico</span>
                    <strong className="text-[#141d23] font-bold block">{detectedTeacher.department}</strong>
                  </div>
                  <div>
                    <span className="text-[#727781] block uppercase text-[9px] font-bold">Status do Cadastro</span>
                    <strong className="text-green-700 block uppercase font-bold">ATIVO</strong>
                  </div>
                </div>

                {!showRoomSelection ? (
                  <button
                    onClick={() => setShowRoomSelection(true)}
                    className="w-full py-3 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Liberar retirada de chave</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  /* STEP 2: Selected available Room checkout */
                  <form onSubmit={handleCheckoutKey} className="space-y-3.5 bg-[#f6faff] p-4 rounded-xl border border-[#005595]/20 animate-fade-in">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#003e6e] uppercase tracking-wider">Qual ambiente / sala deseja retirar? *</label>
                      <select
                        value={selectedRoomCode}
                        onChange={(e) => setSelectedRoomCode(e.target.value)}
                        className="w-full p-2.5 border border-[#c1c7d2] rounded-lg bg-white text-xs font-bold font-mono"
                        required
                      >
                        <option value="">Selecione para retirar...</option>
                        {rooms.map((r) => (
                          <option key={r.code} value={r.code} disabled={r.status !== 'DISPONIVEL'}>
                            {r.code} - {r.name} ({r.type}) {r.status === 'EM_USO' ? '[EM USO]' : r.status === 'INDISPONIVEL' ? '[EM MANUTENÇÃO]' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowRoomSelection(false)}
                        className="px-4 py-2 border border-[#c1c7d2] hover:bg-white text-slate-500 font-semibold rounded-lg text-xs cursor-pointer"
                      >
                        Voltar
                      </button>
                      <button
                        type="submit"
                        className="flex-grow py-2 bg-green-700 hover:bg-green-800 text-white font-bold rounded-lg text-xs shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <DoorOpen className="w-4 h-4" /> Confirmar Retirada da Chave
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* 4. BLOCKED INACTIVE - CRITICAL SECURITY EXCEPTION STATE */}
            {recognitionState === 'BLOCKED_INACTIVE' && detectedTeacher && (
              <div className="space-y-4 animate-fade-in text-sm">
                <div className="p-4 bg-red-50 text-red-800 rounded-xl border border-red-200 flex items-start gap-3">
                  <ShieldAlert className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <strong className="block text-[#141d23] font-bold text-sm">Acesso bloqueado: Professor inativo.</strong>
                    <p className="text-xs text-red-800 leading-normal">
                      O sistema identificou o professor <strong>{detectedTeacher.name}</strong> ({detectedTeacher.registration}), porém seu cadastro está com status inativo no sistema de segurança institucional. A liberação de salas está indisponível.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClear}
                  className="w-full py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                >
                  Reiniciar Leitor Facial
                </button>
              </div>
            )}

            {/* 5. LOW CONFIDENCE & FAILED STATES FALLBACKS */}
            {(recognitionState === 'LOW_CONFIDENCE' || recognitionState === 'FAILED') && (
              <div className="space-y-4 animate-fade-in">
                
                {/* Specific Error Notice boxes */}
                {recognitionState === 'LOW_CONFIDENCE' ? (
                  <div className="p-3.5 bg-amber-50 text-amber-950 rounded-xl border border-amber-200 flex gap-2.5 shadow-2xs">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs flex flex-col gap-0.5">
                      <strong className="font-bold text-amber-900">Resultado de Biometria Insuficiente</strong>
                      <span>{errorStatus}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 bg-red-50 text-red-950 rounded-xl border border-red-200 flex gap-2.5 shadow-2xs">
                    <UserX className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div className="text-xs flex flex-col gap-0.5 text-left" id="failed-facial-message">
                      <strong className="font-bold text-red-900">Validação Biométrica Recusada</strong>
                      <span>{errorStatus}</span>
                    </div>
                  </div>
                )}

                {/* Alternativas */}
                <div className="space-y-2.5 pt-2">
                  <h5 className="text-[10px] font-bold text-[#003e6e] uppercase tracking-wider block">Opções Alternativas Disponíveis:</h5>
                  
                  {/* Option 1 */}
                  <button
                    onClick={handleClear}
                    className="w-full p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#141d23] rounded-xl text-left flex justify-between items-center group transition-all text-xs cursor-pointer font-bold"
                  >
                    <div>
                      <span className="block text-[#003e6e]">Tentar novamente</span>
                      <span className="text-[10px] text-slate-500 font-normal">Reiniciar câmera ou tentar outro ângulo de foco</span>
                    </div>
                    <LoopIcon className="w-4 h-4 text-[#005595] group-hover:rotate-180 duration-500" />
                  </button>

                  {/* Option 2 */}
                  <button
                    onClick={onInitiateManualId}
                    className="w-full p-3 bg-blue-50/50 hover:bg-blue-50 border border-blue-100 text-[#141d23] rounded-xl text-left flex justify-between items-center group transition-all text-xs cursor-pointer font-bold"
                  >
                    <div>
                      <span className="block text-[#005595]">Identificar manualmente</span>
                      <span className="text-[10px] text-slate-500 font-normal">Confirmar com e-mail institucional e token OTP de segurança</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#005595]" />
                  </button>

                  {/* Option 3 */}
                  <button
                    onClick={() => {
                      alert('Chamando atendente física da recepção da guarita central. Aguarde um instante...');
                    }}
                    className="w-full p-3 bg-amber-50/40 hover:bg-[#fdc003]/10 border border-[#fdc003]/20 text-[#141d23] rounded-xl text-left flex justify-between items-center group transition-all text-xs cursor-pointer font-bold"
                  >
                    <div>
                      <span className="block text-amber-800">Solicitar ajuda da recepção</span>
                      <span className="text-[10px] text-slate-500 font-normal">Acionar contingência presencial com atendente digitando dados de liberação</span>
                    </div>
                    <HelpCircle className="w-4 h-4 text-amber-700" />
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* Institutional Branding note in minimal card style */}
          <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-500 flex justify-between items-center w-full">
            <span>Senac Portaria Segurança Inteligente v2.0</span>
            <span>Estação de trabalho autorizada</span>
          </div>

        </div>

      </div>
    </div>
  );
}
