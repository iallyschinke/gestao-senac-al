import React, { useEffect, useRef, useState } from 'react';
import { LoggedUser, Teacher } from '../types';
import { Shield, Key, Mail, User, Info, Smartphone, Eye, EyeOff, Lock, RefreshCw, CheckCircle, Phone, Building2, Camera, Upload, Square } from 'lucide-react';
import { isCompleteTeacherRegistration, isDuplicateTeacherData, isValidSenacAccessCode, SENAC_ACCESS_CODE_MESSAGE } from '../utils/teacherValidation';

interface AuthenticationProps {
  onLogin: (user: LoggedUser) => void;
  currentUser: LoggedUser | null;
  onLogout: () => void;
  teachers?: Teacher[];
  onRegisterTeacherAccount?: (teacher: Teacher) => { success: boolean; message: string };
}

export default function Authentication({ onLogin, currentUser, onLogout, teachers = [], onRegisterTeacherAccount }: AuthenticationProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'recovery'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [registration, setRegistration] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Informática');
  const [photoUrl, setPhotoUrl] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (stream) stream.getTracks().forEach((track) => track.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setStream(null);
    setIsCameraActive(false);
  };

  useEffect(() => {
    if (!stream || !videoRef.current) return;

    const video = videoRef.current;
    video.srcObject = stream;
    video.onloadedmetadata = () => {
      video.play().catch(() => {
        setErrorMessage('Não foi possível iniciar a prévia da câmera. Verifique as permissões do navegador.');
      });
    };

    return () => {
      video.onloadedmetadata = null;
    };
  }, [stream]);

  useEffect(() => {
    return () => {
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
  }, [stream]);

  const clearRegisterFields = () => {
    setName('');
    setRegistration('');
    setPhone('');
    setDepartment('Informática');
    setPassword('');
    setEmail('');
    setPhotoUrl('');
    stopCamera();
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage('Por favor, preencha todos os campos.');
      return;
    }
    setIsLoading(true);
    setErrorMessage('');

    setTimeout(() => {
      setIsLoading(false);
      const normalizedEmail = email.toLowerCase().trim();
      const normalizedPassword = password.trim();

      if (normalizedEmail === 'admin@gmail.com' && normalizedPassword === 'Senac1234') {
        onLogin({ id: 'admin-default', name: 'Administrador', email: 'admin@gmail.com', role: 'ADMIN', isExternalAuth: false });
        setSuccessMessage('Login administrativo realizado com sucesso.');
        return;
      }

      const teacherByEmail = teachers.find((t) => t.email.toLowerCase().trim() === normalizedEmail);

      if (!teacherByEmail) {
        setErrorMessage('E-mail ou senha inválidos.');
        return;
      }

      if (teacherByEmail.status !== 'ATIVO') {
        setErrorMessage('Este cadastro está bloqueado. Procure a administração para reativação.');
        return;
      }

      if (!isCompleteTeacherRegistration(teacherByEmail)) {
        setErrorMessage('Cadastro incompleto. Procure a administração.');
        return;
      }

      if (teacherByEmail.passwordOrAccessCode?.trim() !== normalizedPassword) {
        setErrorMessage('E-mail ou senha inválidos.');
        return;
      }

      onLogin({ id: teacherByEmail.id, name: teacherByEmail.name, email: teacherByEmail.email, role: 'PROFESSOR', isExternalAuth: false });
      setSuccessMessage('Login realizado com sucesso.');
    }, 700);
  };

  const handleStartCamera = async () => {
    setErrorMessage('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('getUserMedia indisponível neste navegador.');
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setStream(mediaStream);
      setIsCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => setErrorMessage('Não foi possível iniciar a prévia da câmera. Verifique as permissões do navegador.'));
        }
      }, 0);
    } catch (err) {
      console.error(err);
      setErrorMessage('Não foi possível acessar a câmera. Verifique as permissões do navegador e tente novamente.');
    }
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current || !isCameraActive) {
      setErrorMessage('Ative a câmera antes de tirar a foto.');
      return;
    }

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    setPhotoUrl(canvas.toDataURL('image/jpeg', 0.9));
    setSuccessMessage('Foto facial capturada e anexada ao cadastro.');
    stopCamera();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Envie somente arquivos de imagem.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoUrl(reader.result as string);
      setSuccessMessage('Foto enviada por upload e anexada ao cadastro.');
    };
    reader.readAsDataURL(file);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!name.trim() || !email.trim() || !password.trim() || !registration.trim() || !phone.trim() || !department.trim()) {
      setErrorMessage('Preencha todos os campos obrigatórios antes de continuar.');
      return;
    }

    if (!isValidSenacAccessCode(password)) {
      setErrorMessage(SENAC_ACCESS_CODE_MESSAGE);
      return;
    }

    if (isDuplicateTeacherData(teachers, { email, registration, passwordOrAccessCode: password })) {
      setErrorMessage('Já existe um cadastro ativo ou inativo com este e-mail, matrícula ou token.');
      return;
    }

    const now = new Date().toISOString();
    const newTeacher: Teacher = {
      id: 'prof-' + Date.now(),
      name: name.trim(),
      registration: registration.trim(),
      email: email.trim(),
      phone: phone.trim(),
      department: department.trim(),
      status: 'ATIVO',
      passwordOrAccessCode: password.trim(),
      photoUrl: photoUrl || undefined,
      faceImageBase64: photoUrl || undefined,
      hasFaceEnrollment: Boolean(photoUrl),
      createdAt: now,
      updatedAt: now,
    };

    setIsLoading(true);
    setTimeout(() => {
      const result = onRegisterTeacherAccount?.(newTeacher) || { success: true, message: 'Conta criada com sucesso.' };
      setIsLoading(false);
      if (!result.success) {
        setErrorMessage(result.message);
        return;
      }

      setSuccessMessage('Conta criada com sucesso. Professor cadastrado automaticamente em Gerenciar Professores.');
      onLogin({ name: newTeacher.name, email: newTeacher.email, role: 'PROFESSOR', isExternalAuth: false });
      clearRegisterFields();
    }, 700);
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setErrorMessage('Digite seu e-mail cadastrado.');
      return;
    }
    setIsLoading(true);
    setErrorMessage('');

    setTimeout(() => {
      setIsLoading(false);
      setSuccessMessage(`Um e-mail de recuperação de credenciais foi enviado para ${email}.`);
      setTimeout(() => {
        setMode('login');
        setSuccessMessage('');
      }, 3000);
    }, 700);
  };

  const handleExternalAuth = (provider: 'Google' | 'SenacID') => {
    setErrorMessage(`SSO ${provider} desativado neste modo. Entre com e-mail e token de um cadastro completo.`);
  };

  if (currentUser) {
    return (
      <div id="auth-panel" className="bg-white/80 backdrop-blur-md border border-[#c1c7d2]/40 rounded-2xl p-6 shadow-sm max-w-lg mx-auto">
        <div className="text-center">
          <div className="w-16 h-16 bg-[#d2e4ff] text-[#003e6e] rounded-full mx-auto flex items-center justify-center mb-4">
            <User className="w-8 h-8" />
          </div>
          <h3 className="font-title text-xl font-bold text-[#003e6e] mb-1">Conta Ativa</h3>
          <p className="text-sm text-[#414750] mb-4">{currentUser.role === 'ADMIN' ? 'Acesso administrativo completo.' : 'Acesso de professor com permissões limitadas.'}</p>

          <div className="p-4 bg-[#f6faff] rounded-xl text-left border border-[#c1c7d2]/30 space-y-2 mb-6">
            <div className="flex justify-between text-sm"><span className="font-semibold text-[#414750]">Nome:</span><span className="text-[#141d23] font-mono">{currentUser.name}</span></div>
            <div className="flex justify-between text-sm"><span className="font-semibold text-[#414750]">E-mail:</span><span className="text-[#141d23]">{currentUser.email}</span></div>
            <div className="flex justify-between text-sm"><span className="font-semibold text-[#414750]">Função/Nível:</span><span className="px-2 py-0.5 rounded text-xs bg-[#005595] text-white font-semibold">{currentUser.role}</span></div>
            {currentUser.isExternalAuth && <div className="flex items-center gap-1.5 text-xs text-green-700 font-medium pt-1 border-t border-[#c1c7d2]/20"><Shield className="w-3.5 h-3.5" />Sessão segura autenticada via provedor externo</div>}
          </div>

          <button onClick={onLogout} id="btn-logout" className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-all text-sm shadow-sm">Sair do Painel Escolar</button>
        </div>
      </div>
    );
  }

  return (
    <div id="auth-panel" className="bg-white/95 backdrop-blur-md border border-[#c1c7d2]/50 rounded-2xl shadow-lg p-6 max-w-2xl mx-auto relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#003e6e] via-[#005595] to-[#fdc003]"></div>

      <div className="text-center mb-6">
        <h3 className="font-title text-2xl font-bold text-[#003e6e] flex items-center justify-center gap-2"><Key className="w-6 h-6 text-[#005595]" />Controle Digital</h3>
        <p className="text-xs text-[#414750] mt-1">Acesse para registrar chaves, controlar salas e retirar equipamentos.</p>
      </div>

      {errorMessage && <div className="p-3 mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs rounded-r-md flex gap-2"><Info className="w-4 h-4 shrink-0" /><span>{errorMessage}</span></div>}
      {successMessage && <div className="p-3 mb-4 bg-green-50 border-l-4 border-green-500 text-green-700 text-xs rounded-r-md flex gap-2"><CheckCircle className="w-4 h-4 shrink-0" /><span>{successMessage}</span></div>}

      {mode === 'login' && (
        <form onSubmit={handleLoginSubmit} className="space-y-4 max-w-md mx-auto">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#414750] flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> E-mail Institucional</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ex: prof@senac.edu.br" className="w-full p-2.5 bg-[#f6faff] border border-[#c1c7d2] rounded-lg text-sm focus:ring-2 focus:ring-[#003e6e] outline-none" required />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-[#414750] flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> Senha / Token</label>
              <button type="button" onClick={() => setMode('recovery')} className="text-xs text-[#005595] hover:underline">Esqueceu a senha?</button>
            </div>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="******" className="w-full p-2.5 pr-10 bg-[#f6faff] border border-[#c1c7d2] rounded-lg text-sm focus:ring-2 focus:ring-[#003e6e] outline-none" required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-[#727781] hover:text-[#141d23]">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
            </div>
          </div>

          <button type="submit" disabled={isLoading} className="w-full py-2.5 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50">{isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Entrar no Sistema'}</button>

          <div className="text-center pt-1 text-xs text-[#414750]">Não possui cadastro? Procure o administrador. Somente o administrador pode cadastrar professores.</div>

          <div className="grid grid-cols-2 gap-3 pb-2">
            <button type="button" onClick={() => handleExternalAuth('Google')} className="flex items-center justify-center gap-1.5 py-2 px-3 border border-[#c1c7d2] hover:bg-slate-50 transition-colors rounded-lg text-xs font-semibold text-[#414750]"><Smartphone className="w-4 h-4 text-orange-600" />Google SSO</button>
            <button type="button" onClick={() => handleExternalAuth('SenacID')} className="flex items-center justify-center gap-1.5 py-2 px-3 border border-[#c1c7d2] hover:bg-slate-50 transition-colors rounded-lg text-xs font-semibold text-[#414750]"><Shield className="w-4 h-4 text-[#005595]" />Senac ID</button>
          </div>
        </form>
      )}

      {mode === 'register' && (
        <form onSubmit={handleRegisterSubmit} className="space-y-5">
          <div className="text-center bg-blue-50 border border-blue-100 p-3 rounded-xl text-xs text-[#003e6e]">
            <strong>Criar conta de professor:</strong> este cadastro será enviado automaticamente para Gerenciar Professores.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1 md:col-span-2"><label className="text-xs font-semibold text-[#414750] flex items-center gap-1"><User className="w-3.5 h-3.5" /> Nome completo *</label><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do professor" className="w-full p-2.5 bg-[#f6faff] border border-[#c1c7d2] rounded-lg text-sm focus:ring-2 focus:ring-[#003e6e] outline-none" required /></div>
            <div className="space-y-1"><label className="text-xs font-semibold text-[#414750] flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> E-mail institucional *</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="professor@senac.edu.br" className="w-full p-2.5 bg-[#f6faff] border border-[#c1c7d2] rounded-lg text-sm focus:ring-2 focus:ring-[#003e6e] outline-none" required /></div>
            <div className="space-y-1"><label className="text-xs font-semibold text-[#414750] flex items-center gap-1"><Key className="w-3.5 h-3.5" /> Matrícula *</label><input type="text" value={registration} onChange={(e) => setRegistration(e.target.value)} placeholder="Ex: 2026001" className="w-full p-2.5 bg-[#f6faff] border border-[#c1c7d2] rounded-lg text-sm focus:ring-2 focus:ring-[#003e6e] outline-none" required /></div>
            <div className="space-y-1"><label className="text-xs font-semibold text-[#414750] flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> Token de acesso / senha *</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Ex: senac1234" className="w-full p-2.5 bg-[#f6faff] border border-[#c1c7d2] rounded-lg text-sm focus:ring-2 focus:ring-[#003e6e] outline-none" required /></div>
            <div className="space-y-1"><label className="text-xs font-semibold text-[#414750] flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> Telefone *</label><input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(82) 99999-9999" className="w-full p-2.5 bg-[#f6faff] border border-[#c1c7d2] rounded-lg text-sm focus:ring-2 focus:ring-[#003e6e] outline-none" required /></div>
            <div className="space-y-1 md:col-span-2"><label className="text-xs font-semibold text-[#414750] flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> Departamento ou setor *</label><input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Informática, Administração, Beleza..." className="w-full p-2.5 bg-[#f6faff] border border-[#c1c7d2] rounded-lg text-sm focus:ring-2 focus:ring-[#003e6e] outline-none" required /></div>
          </div>

          <div className="border border-[#c1c7d2]/50 rounded-2xl p-4 space-y-3 bg-[#f6faff]/60">
            <div className="flex items-center justify-between gap-3">
              <div><h4 className="text-xs font-black text-[#003e6e] uppercase">Cadastro facial opcional</h4><p className="text-[11px] text-[#414750]">Cadastre seu rosto agora ou envie uma foto para reconhecimento facial.</p></div>
              {photoUrl && <span className="text-[10px] font-bold text-green-700 bg-green-50 border border-green-200 rounded-full px-2 py-1">Foto anexada</span>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="aspect-video bg-black rounded-xl overflow-hidden flex items-center justify-center border border-slate-300">
                  {isCameraActive ? <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" /> : photoUrl ? <img src={photoUrl} alt="Prévia facial" className="w-full h-full object-cover" /> : <div className="text-slate-400 text-xs text-center px-4"><Camera className="w-8 h-8 mx-auto mb-2" />Câmera desligada / sem foto</div>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {!isCameraActive ? <button type="button" onClick={handleStartCamera} className="flex-1 py-2 bg-[#005595] hover:bg-[#003e6e] text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1"><Camera className="w-4 h-4" /> Ativar câmera</button> : <><button type="button" onClick={handleCapturePhoto} className="flex-1 py-2 bg-green-700 hover:bg-green-800 text-white rounded-lg text-xs font-bold">Tirar foto</button><button type="button" onClick={stopCamera} className="flex-1 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold flex items-center justify-center gap-1"><Square className="w-3 h-3" /> Desligar</button></>}
                </div>
              </div>
              <div className="space-y-2 flex flex-col justify-center">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full py-3 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2"><Upload className="w-4 h-4 text-[#005595]" /> Enviar foto por upload</button>
                <p className="text-[11px] text-slate-500 leading-relaxed">A foto será salva no perfil do professor e ficará disponível para retirada por reconhecimento facial.</p>
              </div>
            </div>
          </div>

          <button type="submit" disabled={isLoading} className="w-full py-2.5 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50">{isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Criar conta e cadastrar professor'}</button>
          <div className="text-center pt-1 text-xs text-[#414750]">Já tem uma conta? <button type="button" onClick={() => { setMode('login'); setErrorMessage(''); stopCamera(); }} className="text-[#005595] font-semibold hover:underline">Fazer login</button></div>
        </form>
      )}

      {mode === 'recovery' && (
        <form onSubmit={handleRecoverySubmit} className="space-y-4 max-w-md mx-auto">
          <div className="bg-[#f6faff] p-3 rounded-lg text-xs text-[#003e6e] flex gap-2"><Info className="w-4 h-4 shrink-0" /><span>Insira seu e-mail cadastrado para recuperar suas credenciais.</span></div>
          <div className="space-y-1"><label className="text-xs font-semibold text-[#414750] flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> E-mail cadastrado</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="professor@senac.edu.br" className="w-full p-2.5 bg-[#f6faff] border border-[#c1c7d2] rounded-lg text-sm focus:ring-2 focus:ring-[#003e6e] outline-none" required /></div>
          <button type="submit" disabled={isLoading} className="w-full py-2.5 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded-lg text-sm transition-all">{isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Enviar Link de Recuperação'}</button>
          <div className="text-center pt-1 text-xs text-[#414750]"><button type="button" onClick={() => { setMode('login'); setErrorMessage(''); }} className="text-[#005595] font-semibold hover:underline">Voltar ao Login</button></div>
        </form>
      )}
    </div>
  );
}
