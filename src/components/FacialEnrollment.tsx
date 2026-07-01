import React, { useState } from 'react';
import { Teacher } from '../types';
import { Camera, Upload, Check, AlertCircle, RefreshCw, Sparkles, UserCheck, Smartphone, Sliders } from 'lucide-react';
import WebcamCapture from './WebcamCapture';

interface FacialEnrollmentProps {
  teachers: Teacher[];
  onEnrollFace: (teacherId: string, photoUrl: string) => void;
  onAddTeacher?: (newTeacher: Teacher) => void;
}

export default function FacialEnrollment({ teachers, onEnrollFace, onAddTeacher }: FacialEnrollmentProps) {
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  
  // Choose to enroll existing teacher or register a new one as well! Let's allow creating a new one in the database too!
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [enrollMethod, setEnrollMethod] = useState<'webcam' | 'simulation'>('webcam');

  // New Teacher Fields
  const [newName, setNewName] = useState('');
  const [newDepartment, setNewDepartment] = useState('Informática');
  const [newReg, setNewReg] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [isActive, setIsActive] = useState<boolean>(true);

  // Webcam Mock capture state
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sample photos to make simulation beautiful
  const samplePhotos = [
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80'
  ];

  const handleMockWebcamCapture = () => {
    setIsCapturing(true);
    setErrorMsg('');
    setTimeout(() => {
      // Pick a random placeholder face
      const index = Math.floor(Math.random() * samplePhotos.length);
      setCapturedImage(samplePhotos[index]);
      setIsCapturing(false);
    }, 1500);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const currentSelectedTeacher = teachers.find(t => t.id === selectedTeacherId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'existing' && !selectedTeacherId) {
      setErrorMsg('Por favor, selecione um professor.');
      return;
    }

    if (mode === 'new') {
      if (!newName || !newReg || !newEmail) {
        setErrorMsg('Por favor, preencha todos os campos obrigatórios (*).');
        return;
      }
    }

    if (!capturedImage) {
      setErrorMsg('Por favor, capture uma imagem pela webcam ou faça o upload para concluir o cadastro facial.');
      return;
    }

    setIsSaving(true);

    setTimeout(() => {
      setIsSaving(false);
      
      let targetId = selectedTeacherId;
      
      if (mode === 'new' && onAddTeacher) {
        const generatedId = 't-' + Math.random().toString(36).substring(2, 9);
        const nowStr = new Date().toISOString();
        const newlyCreated: Teacher = {
          id: generatedId,
          name: newName,
          department: newDepartment,
          registration: newReg,
          email: newEmail,
          phone: newPhone,
          status: isActive ? 'ATIVO' : 'INATIVO',
          hasFaceEnrollment: true,
          photoUrl: capturedImage,
          createdAt: nowStr,
          updatedAt: nowStr
        };
        onAddTeacher(newlyCreated);
        targetId = generatedId;
      } else {
        onEnrollFace(selectedTeacherId, capturedImage);
      }

      setShowSuccess(true);
      
      // Reset
      setTimeout(() => {
        setShowSuccess(false);
        setCapturedImage(null);
        setSelectedTeacherId('');
        setNewName('');
        setNewReg('');
        setNewEmail('');
        setNewPhone('');
      }, 3000);
      
    }, 1800);
  };

  return (
    <div id="facial-enrollment-panel" className="bg-[#ffffff]/90 backdrop-blur-md rounded-2xl border border-[#c1c7d2]/40 shadow-md p-6 max-w-3xl mx-auto">
      <div className="border-b border-[#c1c7d2]/20 pb-4 mb-6">
        <h3 className="font-title text-xl font-bold text-[#003e6e] flex items-center gap-2">
          <Camera className="w-5 h-5 text-[#005595]" />
          Cadastro Facial do Professor
        </h3>
        <p className="text-sm text-[#414750]">
          Registre um novo professor ou atualize o mapeamento biométrico existente para liberação ágil na portaria institucional.
        </p>
      </div>

      {showSuccess && (
        <div className="p-4 mb-6 bg-green-50 text-green-800 rounded-xl border border-green-200 flex items-center gap-3 animate-fade-in shadow-xs" id="success-facial-enroll">
          <div className="p-1 px-1.5 rounded-full bg-green-100 text-green-700">
            <Check className="w-5 h-5" />
          </div>
          <div>
            <strong className="block text-sm hover:underline">Foto facial cadastrada com sucesso.</strong>
            <span className="text-xs">O professor agora está habilitado a retirar chaves na portaria com biometria oficial.</span>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 mb-6 bg-red-50 text-red-800 rounded-lg border border-red-200 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tabs for choosing register workflow */}
      <div className="flex bg-[#f6faff] p-1 rounded-lg border border-[#c1c7d2]/20 mb-6">
        <button
          onClick={() => { setMode('existing'); setErrorMsg(''); }}
          className={`flex-1 py-1.5 rounded text-xs font-bold transition-all ${mode === 'existing' ? 'bg-[#005595] text-white' : 'text-[#414750] hover:text-[#005595]'}`}
        >
          Atualizar Cadastro Existente
        </button>
        <button
          onClick={() => { setMode('new'); setErrorMsg(''); }}
          className={`flex-1 py-1.5 rounded text-xs font-bold transition-all ${mode === 'new' ? 'bg-[#005595] text-white' : 'text-[#414750] hover:text-[#005595]'}`}
        >
          Cadastrar Novo Professor
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-6 text-sm">
        
        {/* LEFT COLUMN: Data Registration */}
        <div className="md:col-span-7 space-y-4">
          {mode === 'existing' ? (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#414750]">Selecione o Professor *</label>
              <select
                value={selectedTeacherId}
                onChange={(e) => {
                  setSelectedTeacherId(e.target.value);
                  setErrorMsg('');
                  // Auto fill if they already have photos
                  const t = teachers.find(x => x.id === e.target.value);
                  if (t && t.photoUrl) {
                    setCapturedImage(t.photoUrl);
                  } else {
                    setCapturedImage(null);
                  }
                }}
                className="w-full p-2.5 border border-[#c1c7d2] rounded-lg bg-white"
                required
              >
                <option value="">Selecione um professor...</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.department}) {t.hasFaceEnrollment ? '• [BIOMETRIA OK]' : '• [SEM BIOMETRIA]'}
                  </option>
                ))}
              </select>

              {currentSelectedTeacher && (
                <div className="bg-[#f6faff] p-3 rounded-lg border border-[#c1c7d2]/20 mt-3 space-y-1 text-xs text-[#414750]">
                  <p><strong>E-mail:</strong> {currentSelectedTeacher.email || 'Não informado'}</p>
                  <p><strong>Registro:</strong> {currentSelectedTeacher.registration || 'Não informado'}</p>
                  <p><strong>status:</strong> <span className={`px-2 py-0.2 rounded font-bold text-[10px] ${currentSelectedTeacher.status === 'ATIVO' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{currentSelectedTeacher.status}</span></p>
                </div>
              )}
            </div>
          ) : (
            /* New Teacher Form */
            <div className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#414750]">Nome Completo *</label>
                <input
                  type="text"
                  placeholder="Ex: Prof. Roberto de Souza"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full p-2 border border-[#c1c7d2] rounded-lg"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Matrícula / Registro *</label>
                  <input
                    type="text"
                    placeholder="REG-94821"
                    value={newReg}
                    onChange={(e) => setNewReg(e.target.value)}
                    className="w-full p-2 border border-[#c1c7d2] rounded-lg"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Departamento</label>
                  <select
                    value={newDepartment}
                    onChange={(e) => setNewDepartment(e.target.value)}
                    className="w-full p-2 border border-[#c1c7d2] rounded-lg bg-white"
                  >
                    <option value="Informática">Informática</option>
                    <option value="Administração">Administração</option>
                    <option value="Saúde">Saúde</option>
                    <option value="Design">Design</option>
                    <option value="Educação">Educação</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#414750]">E-mail Institucional *</label>
                <input
                  type="email"
                  placeholder="roberto.souza@senac.edu.br"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full p-2 border border-[#c1c7d2] rounded-lg"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Telefone de Contato</label>
                  <input
                    type="text"
                    placeholder="(11) 99999-8888"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full p-2 border border-[#c1c7d2] rounded-lg"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Status de Operação</label>
                  <div className="flex gap-2 pt-1.5">
                    <label className="inline-flex items-center gap-1 cursor-pointer font-semibold text-xs text-[#414750]">
                      <input
                        type="radio"
                        name="activeState"
                        checked={isActive === true}
                        onChange={() => setIsActive(true)}
                        className="text-[#005595]"
                      />
                      <span>Ativo</span>
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer font-semibold text-xs text-[#414750]">
                      <input
                        type="radio"
                        name="activeState"
                        checked={isActive === false}
                        onChange={() => setIsActive(false)}
                        className="text-[#005595]"
                      />
                      <span className="text-red-600">Inativo</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Visual Instruction Banner */}
          <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-xl flex items-start gap-2.5">
            <Sparkles className="w-5 h-5 text-[#005595] shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed text-[#414750]">
              <span className="font-bold text-[#003e6e] block uppercase tracking-wider text-[10px] mb-0.5">Diretrizes de Mapeamento:</span>
              Use uma foto frontal, bem iluminada, sem óculos escuros, máscara ou objetos cobrindo o rosto para garantir pelo menos 95% de assertividade na liberação biométrica.
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Facial Capture Simulation or Real Webcam */}
        <div className="md:col-span-12 lg:col-span-5 space-y-4 flex flex-col items-center border-t md:border-t-0 md:border-l border-[#c1c7d2]/30 pt-6 md:pt-0 md:pl-6">
          <label className="block text-xs font-bold text-[#003e6e] uppercase tracking-wider text-center self-start">
            Mapeamento Biométrico do Professor
          </label>

          {/* Tab Selector for capture methods */}
          <div className="flex w-full bg-slate-100 p-1 rounded-lg border border-slate-200 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => {
                setEnrollMethod('webcam');
                setCapturedImage(null);
                setErrorMsg('');
              }}
              className={`flex-1 py-1 rounded transition-all ${
                enrollMethod === 'webcam' ? 'bg-[#005595] text-white shadow-xs' : 'text-[#414750] hover:text-[#005595]'
              }`}
            >
              Câmera / Webcam Real
            </button>
            <button
              type="button"
              onClick={() => {
                setEnrollMethod('simulation');
                setCapturedImage(null);
                setErrorMsg('');
              }}
              className={`flex-1 py-1 rounded transition-all ${
                enrollMethod === 'simulation' ? 'bg-[#005595] text-white shadow-xs' : 'text-[#414750] hover:text-[#005595]'
              }`}
            >
              Simulação & Upload
            </button>
          </div>

          {/* Mode rendering conditional block */}
          {enrollMethod === 'webcam' ? (
            <div className="w-full space-y-4">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                [Modo Webcam Real Ativore]
              </span>
              
              {!capturedImage ? (
                <WebcamCapture
                  onCapture={(img) => {
                    setCapturedImage(img);
                    setErrorMsg('');
                  }}
                  onClear={() => setCapturedImage(null)}
                />
              ) : (
                <div className="space-y-4 w-full flex flex-col items-center">
                  <div className="w-48 h-48 bg-slate-900 rounded-2xl border-2 border-[#005595] relative overflow-hidden flex flex-col items-center justify-center shadow-md">
                    <img src={capturedImage} alt="Cadastro Real captured" className="w-full h-full object-cover" />
                    <div className="absolute bottom-2 bg-black/70 px-2 py-0.5 rounded text-[10px] text-white font-bold">
                      Pré-visualização
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 w-full">
                    {/* Action buttons inside admin modal */}
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="w-full py-2 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded-xl text-xs shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      Salvar foto facial
                    </button>
                    <button
                      type="button"
                      onClick={() => setCapturedImage(null)}
                      className="w-full py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer"
                    >
                      Capturar novamente
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCapturedImage(null);
                        setSelectedTeacherId('');
                      }}
                      className="w-full py-2 bg-red-100 hover:bg-red-200 text-red-700 font-semibold rounded-xl text-xs cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Simulation Mode */
            <div className="w-full space-y-4 flex flex-col items-center">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block self-start">
                [Modo Simulação & Envios de Imagem]
              </span>
              
              <div className="w-48 h-48 bg-slate-900 rounded-2xl border border-dashed border-[#c1c7d2] relative overflow-hidden flex flex-col items-center justify-center shadow-inner">
                {isCapturing ? (
                  <div className="text-center text-white space-y-2">
                    <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#fdc003]" />
                    <span className="text-[10px] uppercase font-bold tracking-wider block">Analisando iluminação...</span>
                  </div>
                ) : capturedImage ? (
                  <>
                    <img src={capturedImage} alt="Face Capturada" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 border-2 border-[#005595]/40 pointer-events-none rounded-2xl">
                      <div className="absolute inset-x-0 top-1/2 border-t border-[#fdc003]/40 border-dashed" />
                      <div className="absolute inset-y-0 left-1/2 border-l border-[#fdc003]/40 border-dashed" />
                      <div className="absolute top-4 left-4 text-white text-[9px] font-mono font-bold bg-[#005595] px-1 py-0.5 rounded opacity-80 backdrop-blur-xs">
                        SIMULATED_FACE
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center text-slate-500 space-y-2 p-4">
                    <Camera className="w-10 h-10 mx-auto text-slate-600" />
                    <span className="text-[10.5px] font-semibold leading-snug block">Aguardando captação artificial</span>
                  </div>
                )}
              </div>

              <div className="w-full flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleMockWebcamCapture}
                  disabled={isCapturing}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 border border-[#c1c7d2] font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors text-slate-700 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-[#005595]" />
                  Simular Captura pela Webcam
                </button>

                <div className="relative w-full">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload-snap"
                  />
                  <label
                    htmlFor="file-upload-snap"
                    className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 border border-[#c1c7d2] font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-slate-700"
                  >
                    <Upload className="w-4 h-4 text-[#005595]" />
                    Fazer Upload de Foto Frontal
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSaving || isCapturing || !capturedImage}
                className="w-full bg-[#005595] text-white hover:bg-[#003e6e] disabled:opacity-50 font-bold py-2.5 rounded-xl text-xs shadow-sm flex items-center justify-center gap-1.5 mt-2 cursor-pointer transition-colors"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Registrando metadados da face...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Salvar cadastro facial</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
