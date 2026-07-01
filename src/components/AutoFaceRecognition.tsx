import React, { useEffect, useRef, useState } from 'react';
import { Teacher, FaceRecognitionResult } from '../types';
import { Camera, RefreshCw, AlertCircle, Check, Loader2, Play, ShieldAlert, ShieldCheck, Square } from 'lucide-react';
import { findBestFaceMatch, validateFaceCapture } from '../utils/faceRecognition';

export interface AutoFaceRecognitionProps {
  teachers: Teacher[];
  onRecognized: (result: FaceRecognitionResult, teacher: Teacher) => void;
  onClear: () => void;
  onAlternativeValidation: () => void;
  onRegisterAttempt: (attempt: any) => void;
}

export async function recognizeTeacherAutomatically(
  capturedImageBase64: string,
  teachers: Teacher[]
): Promise<FaceRecognitionResult> {
  const matchResult = await findBestFaceMatch(capturedImageBase64, teachers);

  if (matchResult.approved && matchResult.teacher) {
    const matched = matchResult.teacher;
    const pct = Math.round(matchResult.confidence * 100);
    return {
      approved: true,
      status: 'RECONHECIDO',
      teacherId: matched.id,
      teacherName: matched.name,
      teacherRegistration: matched.registration,
      teacherEmail: matched.email,
      teacherDepartment: matched.department,
      teacherPhotoUrl: matched.faceImageBase64 || matched.photoUrl || capturedImageBase64,
      confidence: matchResult.confidence,
      confidencePercent: pct,
      message: 'Professor identificado com sucesso por câmera real.',
    };
  }

  const pct = Math.round(matchResult.confidence * 100);
  return {
    approved: false,
    status: 'NAO_RECONHECIDO',
    confidence: matchResult.confidence,
    confidencePercent: pct,
    message: matchResult.reason || 'Reconhecimento facial não aprovado. Confiança abaixo de 70%.',
  };
}

export default function AutoFaceRecognition({
  teachers,
  onRecognized,
  onClear,
  onAlternativeValidation,
  onRegisterAttempt,
}: AutoFaceRecognitionProps) {
  const [errorMessage, setErrorMessage] = useState('');
  const [statusText, setStatusText] = useState('Câmera desligada. Clique em Ativar câmera para iniciar a validação facial.');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [scanState, setScanState] = useState<'idle' | 'starting' | 'active' | 'analyzing' | 'comparing' | 'success' | 'failed'>('idle');
  const [selectedCamera] = useState('Câmera do navegador');
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stopCamera = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setMediaStream(null);
    setIsCameraActive(false);
    if (scanState !== 'success') {
      setScanState('idle');
      setStatusText('Câmera desligada. Clique em Ativar câmera para iniciar a validação facial.');
    }
  };

  useEffect(() => {
    return () => {
      if (mediaStream) mediaStream.getTracks().forEach((track) => track.stop());
    };
  }, [mediaStream]);

  const startRealWebcam = async () => {
    setErrorMessage('');
    setCapturedImage(null);
    onClear();
    setScanState('starting');
    setStatusText('Solicitando permissão para ativar a câmera...');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      setMediaStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsCameraActive(true);
      setScanState('active');
      setStatusText('Câmera ativa. Centralize o rosto e clique em Capturar e analisar rosto.');
    } catch (err) {
      console.error('Erro ao ativar webcam:', err);
      setScanState('failed');
      setErrorMessage('Não foi possível ativar a câmera. Verifique a permissão do navegador ou use Matrícula/OTP.');
      setStatusText('Câmera bloqueada ou indisponível.');
    }
  };

  const performCaptureAndMatch = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !isCameraActive) {
      setErrorMessage('Ative a câmera antes de capturar o rosto.');
      return;
    }

    setErrorMessage('');
    setScanState('analyzing');
    setStatusText('Capturando imagem real da webcam...');

    try {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      let base64Image = '';

      if (ctx && video.readyState >= 2) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        base64Image = canvas.toDataURL('image/jpeg', 0.88);
        setCapturedImage(base64Image);
      }

      const validationState = await validateFaceCapture(base64Image);
      if (!validationState.valid) {
        setScanState('failed');
        setErrorMessage(validationState.reason || 'Captura inválida. Remova obstruções e tente novamente.');
        setStatusText('Rosto não validado. A câmera continua disponível para nova tentativa.');
        onRegisterAttempt({
          id: 'fa-' + Math.random().toString(36).substring(2, 9),
          teacherId: 'DESCONHECIDO',
          teacherName: 'Captura Inválida',
          timestamp: new Date().toISOString(),
          date: new Date().toLocaleDateString('pt-BR'),
          time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          status: 'NAO_RECONHECIDO',
          confidence: 0,
          cameraSource: selectedCamera,
          approved: false,
          failureReason: validationState.reason || 'Imagem inválida.',
        });
        return;
      }

      setScanState('comparing');
      setStatusText('Comparando com rostos cadastrados de professores ativos...');
      const matchResult = await recognizeTeacherAutomatically(base64Image, teachers);

      if (matchResult.approved && matchResult.teacherId) {
        const matchedTeacher = teachers.find((t) => t.id === matchResult.teacherId && t.status === 'ATIVO');
        if (matchedTeacher) {
          setScanState('success');
          setStatusText(`Identificação concluída: ${matchedTeacher.name} (${matchResult.confidencePercent}%).`);
          onRegisterAttempt({
            id: 'fa-' + Math.random().toString(36).substring(2, 9),
            teacherId: matchedTeacher.id,
            teacherName: matchedTeacher.name,
            timestamp: new Date().toISOString(),
            date: new Date().toLocaleDateString('pt-BR'),
            time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            status: 'RECONHECIDO',
            confidence: matchResult.confidence,
            cameraSource: selectedCamera,
            approved: true,
          });
          stopCamera();
          onRecognized(matchResult, matchedTeacher);
          return;
        }
      }

      setScanState('failed');
      setErrorMessage(matchResult.message || 'Nenhum professor correspondente foi identificado com segurança.');
      setStatusText(`Confiança detectada: ${matchResult.confidencePercent}%. Mínima exigida: 70%.`);
      onRegisterAttempt({
        id: 'fa-' + Math.random().toString(36).substring(2, 9),
        teacherId: 'DESCONHECIDO',
        teacherName: 'Rosto Inconclusivo',
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleDateString('pt-BR'),
        time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        status: 'BAIXA_CONFIANCA',
        confidence: matchResult.confidence,
        cameraSource: selectedCamera,
        approved: false,
        failureReason: matchResult.message,
      });
    } catch (captureErr) {
      console.error(captureErr);
      setScanState('failed');
      setErrorMessage('Erro de captura da câmera. Tente novamente.');
    }
  };

  const retry = () => {
    setCapturedImage(null);
    setErrorMessage('');
    setScanState(isCameraActive ? 'active' : 'idle');
    setStatusText(isCameraActive ? 'Câmera ativa. Centralize o rosto e clique em Capturar e analisar rosto.' : 'Câmera desligada. Clique em Ativar câmera para iniciar a validação facial.');
    onClear();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6" id="auto-face-recognition-container">
      <div className="text-center space-y-1">
        <h3 className="font-title text-base sm:text-lg font-black text-[#003e6e] uppercase tracking-wide flex items-center justify-center gap-2">
          <Camera className="w-5 h-5 text-[#005595]" />
          Escolha uma forma de validação para retirar a chave
        </h3>
        <p className="text-xs text-slate-500 max-w-lg mx-auto">
          A câmera inicia desligada por segurança. Use reconhecimento facial real ou selecione Matrícula/OTP ao lado.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border-2 border-slate-200 flex items-center justify-center shadow-sm">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transform scale-x-[-1] bg-black ${isCameraActive && !capturedImage ? 'block' : 'hidden'}`}
            />

            {capturedImage && (
              <img src={capturedImage} alt="Captura facial" className="w-full h-full object-cover transform scale-x-[-1] bg-black" />
            )}

            {isCameraActive && !capturedImage && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-15">
                <div className="w-[50%] h-[75%] border-2 border-dashed border-[#fdc003] rounded-full flex items-center justify-center bg-slate-950/20">
                  <span className="text-[10px] uppercase font-black text-white bg-slate-900/80 px-2 py-0.5 rounded shadow-2xs">
                    Centralize seu rosto
                  </span>
                </div>
              </div>
            )}

            {(scanState === 'analyzing' || scanState === 'comparing') && (
              <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center gap-3 text-white z-25">
                <Loader2 className="w-10 h-10 text-[#fdc003] animate-spin" />
                <span className="text-xs font-black uppercase tracking-widest text-[#fdc003]">
                  {scanState === 'analyzing' ? 'Capturando rosto...' : 'Comparando com cadastro...'}
                </span>
              </div>
            )}

            {!isCameraActive && !capturedImage && (
              <div className="text-center p-6 text-slate-400 space-y-3 z-10 flex flex-col items-center justify-center">
                {scanState === 'starting' ? (
                  <>
                    <Loader2 className="w-10 h-10 animate-spin text-[#005595]" />
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-650">Ativando câmera...</p>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-12 h-12 text-slate-400" />
                    <p className="text-xs font-bold text-slate-600 max-w-sm">
                      Câmera desligada. Clique em Ativar câmera para iniciar a validação facial.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {!isCameraActive ? (
              <button type="button" onClick={startRealWebcam} className="px-5 py-3 bg-[#005595] hover:bg-[#003e6e] text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center gap-2 uppercase tracking-wide transition-all">
                <Play className="w-4 h-4 fill-white text-white" />
                Ativar câmera
              </button>
            ) : (
              <>
                <button type="button" onClick={performCaptureAndMatch} disabled={scanState === 'analyzing' || scanState === 'comparing'} className="px-5 py-3 bg-green-700 hover:bg-green-800 text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center gap-2 uppercase tracking-wide transition-all disabled:opacity-50">
                  <Check className="w-4 h-4" />
                  Capturar e analisar rosto
                </button>
                <button type="button" onClick={stopCamera} className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black rounded-xl border border-slate-300 cursor-pointer flex items-center gap-2 uppercase tracking-wide">
                  <Square className="w-4 h-4" />
                  Desligar câmera
                </button>
              </>
            )}

            {(scanState === 'failed' || capturedImage) && (
              <button type="button" onClick={retry} className="px-5 py-3 bg-white hover:bg-slate-50 text-slate-700 text-xs font-black rounded-xl border border-slate-300 cursor-pointer flex items-center gap-2 uppercase tracking-wide">
                <RefreshCw className="w-4 h-4" />
                Tentar novamente
              </button>
            )}
          </div>

          <div className={`w-full py-4 px-4 rounded-xl text-center text-xs font-black leading-normal transition-all duration-300 ${errorMessage ? 'bg-red-50 text-red-700 border border-red-200' : scanState === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-slate-50 border border-slate-250 text-slate-700'}`}>
            {errorMessage ? (
              <span className="flex items-center justify-center gap-1.5 text-left">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{errorMessage}</span>
              </span>
            ) : scanState === 'success' ? (
              <span className="flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-green-600" />
                <span>{statusText}</span>
              </span>
            ) : (
              <span>{statusText}</span>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <ShieldCheck className="w-4 h-4 text-[#005595]" />
            <span className="text-xs font-black uppercase text-[#003e6e] tracking-wide">Validação alternativa</span>
          </div>

          <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
            <p className="font-bold text-slate-800">Prefiro usar validação alternativa (Matrícula/OTP)</p>
            <p>Use esta opção quando preferir validar sua identidade por matrícula e token cadastrado ou por código OTP enviado para o e-mail institucional.</p>
            <p className="text-[11px] bg-blue-50 border border-blue-100 rounded-xl p-3 text-[#003e6e]">
              A retirada só será liberada para professores cadastrados e ativos.
            </p>
          </div>

          <button type="button" onClick={onAlternativeValidation} className="w-full px-5 py-3 bg-[#005595] hover:bg-[#003e6e] text-white text-xs font-black rounded-xl transition-all cursor-pointer">
            Prefiro usar validação alternativa (Matrícula/OTP)
          </button>
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
