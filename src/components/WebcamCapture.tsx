import React, { useRef, useState, useEffect } from 'react';
import { Camera, VideoOff, RefreshCw, AlertCircle, Check, HelpCircle, Loader2 } from 'lucide-react';

interface WebcamCaptureProps {
  onCapture: (base64Image: string) => void;
  onClear?: () => void;
  className?: string;
}

export default function WebcamCapture({
  onCapture,
  onClear,
  className = '',
}: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  
  // Custom Visual Status Messages specified in guidelines
  const [visualStatus, setVisualStatus] = useState<'Inativa' | 'Solicitando permissão' | 'Webcam ativa' | 'Vídeo carregando' | 'Erro de permissão' | 'Erro de dispositivo' | 'Webcam pronta para captura'>('Inativa');

  // Device Selection / Camera Switcher
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

  // Initial load of devices (if any permission is already granted, it lists details, otherwise lists generic)
  useEffect(() => {
    loadDevices();
    return () => {
      stopCamera();
    };
  }, []);

  // Listen to device selection changes and automatically restart stream if active
  useEffect(() => {
    if (isActive && selectedDeviceId) {
      stopAndRestartCamera();
    }
  }, [selectedDeviceId]);

  const loadDevices = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        return;
      }
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = allDevices.filter((device) => device.kind === 'videoinput');
      setDevices(videoDevices);
      
      // Auto select first device if none selected
      if (videoDevices.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(videoDevices[0].deviceId);
      }
    } catch (err) {
      console.warn('Erro ao listar dispositivos de vídeo:', err);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStream(null);
    setIsActive(false);
    setVisualStatus('Inativa');
  };

  const stopAndRestartCamera = () => {
    // Helper to let selectedDeviceId effect restart cleanly without race conditions
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStream(null);
    setIsActive(false);
    setTimeout(() => {
      startCamera();
    }, 150);
  };

  const startCamera = async () => {
    setErrorMsg('');
    setIsInitializing(true);
    setCapturedPreview(null);
    setVisualStatus('Solicitando permissão');
    if (onClear) onClear();

    console.log('Solicitando acesso à webcam...');

    // 1. Verify browser supports webcam
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg('Este navegador não suporta acesso à webcam.');
      setVisualStatus('Erro de dispositivo');
      setIsInitializing(false);
      return;
    }

    // 2. Verify secure environment (localhost or HTTPS)
    const isLocalhost = 
      window.location.hostname === 'localhost' || 
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '0.0.0.0';
    const isHttps = window.location.protocol === 'https:';

    if (!isHttps && !isLocalhost) {
      setErrorMsg('A webcam só funciona em localhost ou em ambiente HTTPS. Rode o projeto com npm run dev e acesse pelo navegador.');
      setVisualStatus('Erro de permissão');
      setIsInitializing(false);
      return;
    }

    try {
      // 3. Request permissions correctly
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
          ...(selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : {}),
        },
        audio: false,
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('Stream recebido:', mediaStream);
      console.log('Tracks:', mediaStream.getVideoTracks());

      setStream(mediaStream);
      setVisualStatus('Vídeo carregando');

      // 4. Attach stream to video source
      if (videoRef.current) {
        console.log('Video ref:', videoRef.current);
        videoRef.current.srcObject = mediaStream;
        
        videoRef.current.onloadedmetadata = async () => {
          if (videoRef.current) {
            console.log('Video width:', videoRef.current.videoWidth);
            console.log('Video height:', videoRef.current.videoHeight);
          }
          try {
            await videoRef.current?.play();
            setIsActive(true);
            setVisualStatus('Webcam pronta para captura');
            
            // 5. Black screen warning / diagnostic check
            setTimeout(() => {
              if (videoRef.current && (videoRef.current.videoWidth === 0 || videoRef.current.videoHeight === 0)) {
                setErrorMsg('A câmera foi ativada, mas a imagem não apareceu. Verifique iluminação, permissão ou selecione outra câmera.');
                setVisualStatus('Erro de dispositivo');
              }
            }, 1000);

            // Fetch devices now that permission is granted to get real camera labels!
            loadDevices();
          } catch (playErr) {
            console.error('Erro ao executar play no vídeo:', playErr);
            setErrorMsg('Não foi possível iniciar a reprodução da câmera.');
            setVisualStatus('Erro de dispositivo');
          }
        };
      }
    } catch (err: any) {
      console.error('Erro ao acessar webcam:', err);

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMsg('Permissão de câmera negada. Clique no cadeado do navegador e permita o uso da câmera.');
        setVisualStatus('Erro de permissão');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setErrorMsg('Nenhuma webcam foi encontrada neste dispositivo.');
        setVisualStatus('Erro de dispositivo');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setErrorMsg('A câmera pode estar sendo usada por outro aplicativo. Feche outros programas e tente novamente.');
        setVisualStatus('Erro de dispositivo');
      } else {
        setErrorMsg(err.message || 'Não foi possível acessar a webcam.');
        setVisualStatus('Erro de dispositivo');
      }
    } finally {
      setIsInitializing(false);
    }
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !isActive) {
      setErrorMsg('Câmera não encontrada para captura.');
      return;
    }

    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setErrorMsg('A câmera ainda não carregou a imagem. Aguarde alguns segundos.');
      return;
    }

    try {
      if (canvas) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Mirror capture for more natural selfie look
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          ctx.setTransform(1, 0, 0, 1, 0, 0);

          const imageData = canvas.toDataURL('image/jpeg', 0.9);
          setCapturedPreview(imageData);
          onCapture(imageData);
          
          // Stop stream on successful capture
          stopCamera();
        } else {
          setErrorMsg('Não foi possível capturar a imagem da câmera.');
        }
      }
    } catch (err) {
      console.error('Erro na captura da imagem:', err);
      setErrorMsg('Falha ao processar os fotogramas da câmera para conversão.');
    }
  };

  const handleReset = () => {
    setCapturedPreview(null);
    if (onClear) onClear();
    startCamera();
  };

  // Helper status color styling
  const getStatusBadgeStyle = () => {
    switch (visualStatus) {
      case 'Webcam pronta para captura':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Solicitando permissão':
      case 'Vídeo carregando':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Erro de permissão':
      case 'Erro de dispositivo':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className={`flex flex-col items-center w-full space-y-4 ${className}`} id="webcam-capture-panel-enhanced">
      
      {/* Visual Status Indicator Badge */}
      <div className="w-full flex items-center justify-between border-b border-slate-100 pb-2">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
          Status da Câmera:
        </span>
        <span className={`px-2.5 py-1 text-xs font-bold rounded-full border ${getStatusBadgeStyle()}`}>
          {visualStatus}
        </span>
      </div>

      {/* Viewport Frame with black background constraint */}
      <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border-2 border-slate-200 flex items-center justify-center shadow-md">
        
        {/* Help guide dotted overlay inside live preview */}
        {isActive && !capturedPreview && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
            <div className="w-[50%] h-[75%] border-2 border-dashed border-[#005595]/80 rounded-full flex items-center justify-center">
              <span className="text-[10px] uppercase font-extrabold text-white bg-slate-900/60 px-2 py-0.5 rounded backdrop-blur-xs">
                Posicione o Rosto
              </span>
            </div>
          </div>
        )}

        {/* 1. Real Video Playing Element */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover transform scale-x-[-1] bg-black ${isActive && !capturedPreview ? 'block' : 'hidden'}`}
        />

        {/* 2. Photo preview once captured */}
        {capturedPreview && (
          <img
            src={capturedPreview}
            alt="Captura real da webcam"
            className="w-full h-full object-cover animate-fade-in bg-black"
          />
        )}

        {/* 3. Idle placeholders & guides */}
        {!isActive && !capturedPreview && (
          <div className="text-center p-6 text-slate-400 space-y-3 z-10 flex flex-col items-center justify-center">
            {isInitializing ? (
              <>
                <Loader2 className="w-10 h-10 animate-spin text-[#005595]" />
                <p className="text-xs font-semibold">Carregando imagem da webcam... aguarde alguns segundos.</p>
              </>
            ) : (
              <>
                <Camera className="w-12 h-12 text-slate-500" />
                <p className="text-xs font-semibold leading-relaxed">
                  Webcam desativada.<br />
                  Clique em "Ativar webcam" para ligar a câmera real.
                </p>
              </>
            )}
          </div>
        )}

        {/* Error notification banner inside viewport */}
        {errorMsg && (
          <div className="absolute inset-x-0 bottom-0 bg-red-600/95 text-white p-3 text-xs flex items-center gap-2.5 z-20 animate-fade-in border-t border-red-500">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="font-medium text-left leading-normal">{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Hidden Canvas Element for video frame capture extraction */}
      <canvas ref={canvasRef} className="hidden" />

      {/* 10. Selection of Camera (Device Switcher Dropdown) */}
      {devices.length > 1 && (
        <div className="w-full space-y-1 text-left">
          <label className="block text-[10px] font-bold text-slate-550 uppercase" htmlFor="camera-switcher">
            Selecionar câmera:
          </label>
          <select
            id="camera-switcher"
            value={selectedDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="w-full text-xs p-2 bg-white border border-slate-300 rounded-xl font-medium focus:ring-1 focus:ring-[#005595] outline-none"
          >
            {devices.map((device, index) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || `Câmera ${index + 1}`}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 w-full justify-center pt-2">
        {!isActive && !capturedPreview ? (
          <button
            type="button"
            onClick={startCamera}
            disabled={isInitializing}
            className="px-5 py-2.5 bg-[#005595] hover:bg-[#003e6e] text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-xs active:scale-95 duration-100 cursor-pointer disabled:opacity-50"
          >
            <Camera className="w-4 h-4" />
            {isInitializing ? 'Ativando...' : 'Ativar webcam'}
          </button>
        ) : isActive && !capturedPreview ? (
          <>
            <button
              type="button"
              onClick={handleCapture}
              className="px-5 py-2.5 bg-green-700 hover:bg-green-800 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-xs active:scale-95 duration-100 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Capturar rosto
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="px-5 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-xs active:scale-95 duration-100 cursor-pointer"
            >
              <VideoOff className="w-4 h-4" />
              Desativar webcam
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-xs active:scale-95 duration-100 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={() => {
                setCapturedPreview(null);
                if (onClear) onClear();
              }}
              className="px-5 py-2.5 bg-slate-150 hover:bg-slate-200 text-slate-700 font-extrabold rounded-xl text-xs flex items-center gap-1.5 duration-100 cursor-pointer"
            >
              Excluir Foto
            </button>
          </>
        )}
      </div>

    </div>
  );
}
