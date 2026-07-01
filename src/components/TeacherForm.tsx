import React, { useState, useRef, useEffect } from 'react';
import { Teacher } from '../types';
import { Camera, VideoOff, RefreshCw, Upload, Check, AlertCircle, Info, Sparkles, User, HelpCircle } from 'lucide-react';
import { isDuplicateTeacherData, isValidSenacAccessCode, SENAC_ACCESS_CODE_MESSAGE } from '../utils/teacherValidation';

interface TeacherFormProps {
  editingTeacher?: Teacher | null;
  teachers: Teacher[];
  onSave: (teacherData: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  onCancel: () => void;
}

export default function TeacherForm({
  editingTeacher,
  teachers,
  onSave,
  onCancel,
}: TeacherFormProps) {
  // Field states
  const [name, setName] = useState(editingTeacher?.name || '');
  const [registration, setRegistration] = useState(editingTeacher?.registration || '');
  const [email, setEmail] = useState(editingTeacher?.email || '');
  const [phone, setPhone] = useState(editingTeacher?.phone || '');
  const [department, setDepartment] = useState(editingTeacher?.department || 'Informática');
  const [status, setStatus] = useState<'ATIVO' | 'INATIVO'>(editingTeacher?.status || 'ATIVO');
  const [passwordOrAccessCode, setPasswordOrAccessCode] = useState(editingTeacher?.passwordOrAccessCode || '');
  const [photoUrl, setPhotoUrl] = useState(editingTeacher?.photoUrl || '');
  const [faceImageBase64, setFaceImageBase64] = useState(editingTeacher?.faceImageBase64 || '');

  // Webcam states
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [tempCapturedImage, setTempCapturedImage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!stream || !videoRef.current) return;

    const video = videoRef.current;
    video.srcObject = stream;
    video.onloadedmetadata = () => {
      video.play().catch(() => {
        setErrorMsg('Não foi possível iniciar a prévia da câmera. Verifique as permissões do navegador.');
      });
    };

    return () => {
      video.onloadedmetadata = null;
    };
  }, [stream]);

  // Clean stream on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  // Turn webcam on
  const handleStartWebcam = async () => {
    setErrorMsg('');
    setTempCapturedImage(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('getUserMedia indisponível neste navegador.');
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
      setStream(mediaStream);
      setIsWebcamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => setErrorMsg('Não foi possível iniciar a prévia da câmera. Verifique as permissões do navegador.'));
        }
      }, 0);
    } catch (err: any) {
      console.error('No camera found or access denied', err);
      setErrorMsg('Não foi possível acessar a câmera. Verifique as permissões do navegador e tente novamente.');
    }
  };

  // Turn webcam off
  const handleStopWebcam = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsWebcamActive(false);
  };

  // Capture Image
  const handleCapturePhoto = () => {
    if (!videoRef.current || !isWebcamActive) return;

    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      const width = video.videoWidth || 1280;
      const height = video.videoHeight || 720;
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Draw image flipped (mirror style)
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, width, height);
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        const imageData = canvas.toDataURL('image/jpeg', 0.9);
        setTempCapturedImage(imageData);
        // Alert that photo was captured success
        setSuccessMsg('Foto capturada com sucesso.');
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error('Capture error', err);
      setErrorMsg('Erro ao capturar imagem da câmera.');
    }
  };

  // Accept Captured target image
  const handleUseCapturedPhoto = () => {
    if (tempCapturedImage) {
      setPhotoUrl(tempCapturedImage);
      setFaceImageBase64(tempCapturedImage);
      setTempCapturedImage(null);
      handleStopWebcam();
    }
  };

  // File Upload from device
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    setSuccessMsg('');
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setPhotoUrl(base64);
        setFaceImageBase64(base64);
        setSuccessMsg('Foto do dispositivo carregada com sucesso.');
        setTimeout(() => setSuccessMsg(''), 3000);
      };
      reader.readAsDataURL(file);
    }
  };

  // Trigger file click
  const triggerDeviceUpload = () => {
    fileInputRef.current?.click();
  };

  // Form submission handler with prompt requested validation
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // 1. Mandatory Text field checks
    if (!name.trim()) {
      setErrorMsg('O nome completo deve ser preenchido.');
      return;
    }
    if (!registration.trim()) {
      setErrorMsg('A matrícula deve ser preenchida.');
      return;
    }
    if (!email.trim()) {
      setErrorMsg('O e-mail institucional deve ser preenchido.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('O telefone deve ser preenchido.');
      return;
    }
    if (!department.trim()) {
      setErrorMsg('O departamento ou setor deve ser preenchido.');
      return;
    }
    if (!isValidSenacAccessCode(passwordOrAccessCode)) {
      setErrorMsg(SENAC_ACCESS_CODE_MESSAGE);
      return;
    }

    // 2. Mandatory photo check - BLOCK AND SHOW STRICT ERROR
    if (!photoUrl) {
      setErrorMsg('É obrigatório cadastrar uma foto facial do professor para finalizar o cadastro.');
      return;
    }

    // 3. Duplication check: active/inactive records block reuse; permanently deleted records are removed from the list.
    if (isDuplicateTeacherData(teachers, { email, registration, passwordOrAccessCode }, editingTeacher?.id)) {
      setErrorMsg('Erro: já existe outro professor ativo ou inativo com este e-mail, matrícula ou token.');
      return;
    }

    // If everything is correct
    setSuccessMsg('Professor cadastrado com sucesso. Foto facial salva para reconhecimento.');

    setTimeout(() => {
      onSave({
        name: name.trim(),
        registration: registration.trim(),
        email: email.trim(),
        phone: phone.trim(),
        department,
        status,
        passwordOrAccessCode: passwordOrAccessCode.trim(),
        photoUrl,
        faceImageBase64,
        hasFaceEnrollment: true,
      });
    }, 1500);
  };

  return (
    <div className="space-y-4 text-slate-800" id="teacher-registration-form">
      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* Alerts and errors */}
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-center gap-2.5 animate-pulse" id="form-error-alert">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-650" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-xl text-xs flex items-center gap-2.5 animate-bounce" id="form-success-alert">
            <Check className="w-4 h-4 shrink-0 text-green-600" />
            <span className="font-bold">{successMsg}</span>
          </div>
        )}

        {/* General Metadata section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5 col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase">Nome Completo *</label>
            <input
              type="text"
              placeholder="Digite o nome completo do professor"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#003e6e]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase">Matrícula *</label>
            <input
              type="text"
              placeholder="Ex: 2026001"
              value={registration}
              onChange={(e) => setRegistration(e.target.value)}
              className="w-full text-xs font-mono font-bold bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#003e6e]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase">E-mail Institucional *</label>
            <input
              type="email"
              placeholder="prof.exemplo@senac.edu.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#003e6e]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase">Telefone (Celular) *</label>
            <input
              type="text"
              placeholder="(11) 98877-6655"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#003e6e]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase">Departamento ou Setor *</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#003e6e]"
            >
              <option value="Informática">Informática</option>
              <option value="Administração">Administração</option>
              <option value="Saúde">Saúde</option>
              <option value="Design">Design</option>
              <option value="Educação">Educação</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase">Senha / Código de Acesso *</label>
            <input
              type="text"
              placeholder="Ex: senac1234"
              value={passwordOrAccessCode}
              onChange={(e) => setPasswordOrAccessCode(e.target.value)}
              className="w-full text-xs font-mono font-bold bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#003e6e]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase">Status de Atividade</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full text-xs font-bold bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#003e6e]"
            >
              <option value="ATIVO">ATIVO</option>
              <option value="INATIVO">INATIVO</option>
            </select>
          </div>
        </div>

        {/* FACIAL SECTION REQUIREMENT */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4.5 space-y-4" id="photo-enrollment-section">
          <div>
            <span className="text-xs font-bold text-[#003e6e] uppercase tracking-wider block">
              Foto facial do professor *
            </span>
            <span className="text-[10.5px] text-slate-500 block mt-0.5 leading-normal">
              A foto é obrigatória para habilitar o professor para retirada de chaves por biometria.
            </span>
          </div>

          {/* Orientation requirement requested by user */}
          <div className="p-3 bg-blue-50 border border-blue-200 text-[#005595] rounded-xl text-[11px] leading-relaxed flex items-start gap-2">
            <Sparkles className="w-4 h-4 shrink-0 text-[#005595] mt-0.5" />
            <span>
              <strong>Orientação:</strong> Use uma foto frontal, bem iluminada, com o rosto centralizado e sem objetos cobrindo o rosto.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            
            {/* Viewfinder frame is col-span-7 */}
            <div className="md:col-span-7 flex flex-col items-center">
              
              <div className="relative w-full aspect-video bg-slate-950 rounded-2xl border-2 border-slate-300 overflow-hidden flex items-center justify-center shadow-inner" id="webcam-viewport">
                
                {/* 1. Camera stream */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover transform scale-x-[-1] ${isWebcamActive && !tempCapturedImage ? 'block' : 'hidden'}`}
                />

                {/* 2. Real-time alignment overlay guide */}
                {isWebcamActive && !tempCapturedImage && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
                    <div className="w-[50%] h-[75%] border-2 border-dashed border-[#fdc003]/80 rounded-full flex items-center justify-center">
                      <span className="text-[8px] uppercase tracking-widest font-black text-white bg-slate-900/60 px-2 py-0.5 rounded backdrop-blur-3xs">
                        Centralize o rosto
                      </span>
                    </div>
                  </div>
                )}

                {/* 3. Image captured preview inside viewfinder */}
                {tempCapturedImage && (
                  <img
                    src={tempCapturedImage}
                    alt="Captured preview"
                    className="w-full h-full object-cover"
                  />
                )}

                {/* 4. Not active placeholder */}
                {!isWebcamActive && !tempCapturedImage && (
                  <div className="text-center p-4 text-slate-450 text-xs flex flex-col items-center gap-2">
                    <Camera className="w-10 h-10 text-slate-500 animate-pulse" />
                    <span>Câmera desligada. Ative a webcam abaixo ou faça o upload de uma imagem do seu dispositivo.</span>
                  </div>
                )}
              </div>

              {/* Action triggers related to Webcam */}
              <div className="flex flex-wrap gap-2 justify-center w-full mt-3">
                
                {!isWebcamActive && !tempCapturedImage ? (
                  <button
                    type="button"
                    onClick={handleStartWebcam}
                    className="px-4 py-2 bg-[#005595] hover:bg-[#003e6e] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 duration-100 cursor-pointer shadow-sm"
                  >
                    <Camera className="w-4 h-4" />
                    Ativar webcam
                  </button>
                ) : isWebcamActive && !tempCapturedImage ? (
                  <>
                    <button
                      type="button"
                      onClick={handleCapturePhoto}
                      className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 duration-100 cursor-pointer shadow-sm"
                    >
                      <Check className="w-4 h-4" />
                      Capturar foto
                    </button>
                    <button
                      type="button"
                      onClick={handleStopWebcam}
                      className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 duration-100 cursor-pointer shadow-sm"
                    >
                      <VideoOff className="w-4 h-4" />
                      Desativar webcam
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleUseCapturedPhoto}
                      className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 duration-100 cursor-pointer shadow-sm animate-pulse"
                    >
                      <Check className="w-4 h-4" />
                      Usar esta foto
                    </button>
                    <button
                      type="button"
                      onClick={() => setTempCapturedImage(null)}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 duration-100 cursor-pointer shadow-sm"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Capturar novamente
                    </button>
                  </>
                )}

              </div>
            </div>

            {/* Right Display is col-span-5: Preview & File Upload */}
            <div className="md:col-span-5 space-y-4 flex flex-col items-center">
              
              {/* Photo enrollment state visual card */}
              <div className="w-36 h-36 bg-slate-200 rounded-2xl border-2 border-[#c1c7d2]/50 overflow-hidden relative flex flex-col items-center justify-center shadow-inner group">
                {photoUrl ? (
                  <>
                    <img src={photoUrl} alt="Foto frontal" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoUrl('');
                        setFaceImageBase64('');
                      }}
                      className="absolute top-1 right-1 bg-red-650 hover:bg-red-700 text-white p-1 rounded-full text-[9px] font-bold shadow-sm cursor-pointer opacity-80 group-hover:opacity-100 transition-opacity"
                      title="Remover foto facial"
                    >
                      ✕
                    </button>
                    <div className="absolute bottom-1.5 bg-[#005595] px-2 py-0.5 rounded text-[8.5px] text-white font-bold font-mono tracking-wider">
                      FOTO INTEGRADA
                    </div>
                  </>
                ) : (
                  <div className="text-center p-3 text-slate-400 space-y-1.5">
                    <User className="w-8 h-8 mx-auto text-slate-300" />
                    <span className="text-[9px] uppercase tracking-wider font-extrabold text-red-500 text-center block">
                      Sem face cadastrada
                    </span>
                  </div>
                )}
              </div>

              {/* Upload element */}
              <div className="w-full text-center">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                
                <button
                  type="button"
                  onClick={triggerDeviceUpload}
                  className="px-3.5 py-2.5 bg-slate-200 hover:bg-slate-250 border border-slate-350 text-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 duration-100 cursor-pointer w-full"
                >
                  <Upload className="w-4 h-4 text-[#005595]" />
                  Enviar foto do dispositivo
                </button>
              </div>

            </div>

          </div>

        </div>

        {/* Footer actions */}
        <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 border border-[#c1c7d2] hover:bg-slate-100 font-bold rounded-xl text-xs cursor-pointer transition-colors"
          >
            Cancelar Cadastro
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 bg-green-700 hover:bg-green-800 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md cursor-pointer transition-colors"
          >
            <Check className="w-4 h-4" />
            Salvar Dados e Biometria
          </button>
        </div>

      </form>
    </div>
  );
}
