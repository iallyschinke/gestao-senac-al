import React, { useState } from 'react';
import { Teacher, IdentificationMethod } from '../types';
import { KeyRound, Mail, ShieldAlert, ArrowLeft, Send, Check, ShieldCheck } from 'lucide-react';
import { isCompleteTeacherRegistration, isValidSenacAccessCode, SENAC_ACCESS_CODE_MESSAGE } from '../utils/teacherValidation';

interface AlternativeValidationProps {
  teachers: Teacher[];
  onValidationSuccess: (result: {
    teacher: Teacher;
    method: IdentificationMethod;
    confidence?: number;
    staffName?: string;
    justification?: string;
  }) => void;
  onCancel: () => void;
}

type TabType = 'credentials' | 'email';

export default function AlternativeValidation({
  teachers,
  onValidationSuccess,
  onCancel,
}: AlternativeValidationProps) {
  const [activeTab, setActiveTab] = useState<TabType>('credentials');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [regInput, setRegInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  const [emailOrRegInput, setEmailOrRegInput] = useState('');
  const [locatedTeacher, setLocatedTeacher] = useState<Teacher | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [simulatedCode, setSimulatedCode] = useState('');
  const [otpInput, setOtpInput] = useState('');

  const resetMessages = () => {
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    resetMessages();
    setRegInput('');
    setPasswordInput('');
    setEmailOrRegInput('');
    setLocatedTeacher(null);
    setOtpSent(false);
    setOtpInput('');
  };

  const handleVerifyCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!regInput.trim() || !passwordInput.trim()) {
      setErrorMsg('Preencha a matrícula e o token/senha de acesso.');
      return;
    }

    const matched = teachers.find(
      (t) => t.registration?.toLowerCase().trim() === regInput.toLowerCase().trim()
    );

    if (!matched) {
      setErrorMsg('Matrícula não localizada no sistema. O professor precisa estar cadastrado em Gerenciar Professores.');
      return;
    }

    if (matched.status !== 'ATIVO') {
      setErrorMsg('Este professor não está ATIVO. Acesso bloqueado para retirada.');
      return;
    }

    if (!isCompleteTeacherRegistration(matched)) {
      setErrorMsg('Cadastro incompleto. Procure a administração para completar os dados obrigatórios.');
      return;
    }

    if (!isValidSenacAccessCode(passwordInput)) {
      setErrorMsg(SENAC_ACCESS_CODE_MESSAGE);
      return;
    }

    const officialCode = matched.passwordOrAccessCode;
    if (!officialCode || officialCode.trim() !== passwordInput.trim()) {
      setErrorMsg('Token de acesso ou senha incorretos.');
      return;
    }

    setSuccessMsg(`Identidade de ${matched.name} validada com sucesso.`);
    setTimeout(() => {
      onValidationSuccess({ teacher: matched, method: 'MATRICULA_SENHA', confidence: 1 });
    }, 700);
  };

  const handleSendEmailCode = () => {
    resetMessages();
    if (!emailOrRegInput.trim()) {
      setErrorMsg('Preencha a matrícula ou e-mail institucional do professor.');
      return;
    }

    const matched = teachers.find(
      (t) =>
        t.email?.toLowerCase().trim() === emailOrRegInput.toLowerCase().trim() ||
        t.registration?.toLowerCase().trim() === emailOrRegInput.toLowerCase().trim()
    );

    if (!matched) {
      setErrorMsg('Nenhum professor localizado. O cadastro precisa existir em Gerenciar Professores.');
      return;
    }

    if (matched.status !== 'ATIVO') {
      setErrorMsg('Este professor não está ATIVO. Acesso bloqueado.');
      return;
    }

    if (!isCompleteTeacherRegistration(matched)) {
      setErrorMsg('Cadastro incompleto. Procure a administração para completar os dados obrigatórios.');
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setSimulatedCode(code);
    setLocatedTeacher(matched);
    setOtpSent(true);
    setSuccessMsg(`Código OTP enviado para o e-mail cadastrado do professor (${matched.email}).`);
  };

  const handleConfirmEmailOtp = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!otpInput.trim()) {
      setErrorMsg('Preencha o código OTP recebido.');
      return;
    }

    if (otpInput.trim() !== simulatedCode) {
      setErrorMsg('Código OTP incorreto ou expirado.');
      return;
    }

    if (locatedTeacher) {
      setSuccessMsg(`Identidade de ${locatedTeacher.name} confirmada por OTP.`);
      setTimeout(() => {
        onValidationSuccess({ teacher: locatedTeacher, method: 'EMAIL_CONFIRMADO', confidence: 1 });
      }, 700);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 max-w-lg mx-auto" id="alternative-validation-panel">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <button type="button" onClick={onCancel} className="p-1 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 bg-slate-50 text-slate-500 hover:text-slate-800 flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer">
          <ArrowLeft className="w-4 h-4" />
          Voltar para câmera
        </button>
        <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
          Matrícula / OTP
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
        <button type="button" onClick={() => handleTabChange('credentials')} className={`py-2 text-[10.5px] font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'credentials' ? 'bg-white text-[#003e6e] shadow-2xs' : 'text-slate-650 hover:bg-slate-50'}`}>
          Matrícula e Token
        </button>
        <button type="button" onClick={() => handleTabChange('email')} className={`py-2 text-[10.5px] font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'email' ? 'bg-white text-[#003e6e] shadow-2xs' : 'text-slate-650 hover:bg-slate-50'}`}>
          Código OTP
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 font-medium text-xs rounded-xl flex items-center gap-2 animate-pulse" id="alt-error">
          <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-800 font-bold text-xs rounded-xl flex items-center gap-2" id="alt-success">
          <Check className="w-4 h-4 text-green-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {activeTab === 'credentials' && (
        <form onSubmit={handleVerifyCredentials} className="space-y-4" id="form-alt-credentials">
          <div className="text-center space-y-1">
            <h4 className="font-title text-sm font-black text-[#003e6e] uppercase tracking-wide flex items-center justify-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#005595]" />
              Validação por Matrícula e Token
            </h4>
            <p className="text-[11px] text-slate-500 leading-normal">
              Digite a matrícula e o token/senha cadastrados no perfil do professor.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="space-y-1.5">
              <label className="block text-[10px] font-extrabold uppercase text-slate-700">Matrícula *</label>
              <input type="text" placeholder="Ex: REG-58472" value={regInput} onChange={(e) => setRegInput(e.target.value)} className="w-full text-xs font-mono font-bold bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#005595] text-slate-800" />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-extrabold uppercase text-slate-700">Token / Senha de acesso *</label>
              <input type="password" placeholder="Token cadastrado pelo professor" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} className="w-full text-xs bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#005595] text-slate-800 font-bold" />
            </div>
          </div>

          <button type="submit" className="w-full py-2.5 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-sm transition-colors cursor-pointer">
            <ShieldCheck className="w-4 h-4" />
            Validar Identidade
          </button>
        </form>
      )}

      {activeTab === 'email' && (
        <div className="space-y-4" id="form-alt-email">
          <div className="text-center space-y-1">
            <h4 className="font-title text-sm font-black text-[#003e6e] uppercase tracking-wide flex items-center justify-center gap-1.5">
              <Mail className="w-4 h-4 text-[#005595]" />
              Confirmação OTP por E-mail
            </h4>
            <p className="text-[11px] text-slate-500 leading-normal">
              Informe sua matrícula ou e-mail institucional para receber um OTP simulado.
            </p>
          </div>

          {!otpSent ? (
            <div className="space-y-3.5 pt-2">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-extrabold uppercase text-slate-700">Matrícula ou e-mail institucional *</label>
                <input type="text" placeholder="prof.exemplo@senac.edu.br ou REG-XXXXX" value={emailOrRegInput} onChange={(e) => setEmailOrRegInput(e.target.value)} className="w-full text-xs font-medium bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#005595] text-slate-800" />
              </div>

              <button type="button" onClick={handleSendEmailCode} className="w-full py-2.5 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer">
                <Send className="w-4 h-4" />
                Localizar Professor e Enviar OTP
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirmEmailOtp} className="space-y-4 pt-2">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-[11px] text-[#005595] leading-relaxed relative">
                <p><strong>Simulação de e-mail:</strong> o OTP enviado para <strong>{locatedTeacher?.name}</strong> é:</p>
                <div className="mt-2 text-center">
                  <span className="font-mono font-black text-sm tracking-widest bg-white border border-blue-300 px-4 py-1 rounded-lg text-slate-800 inline-block shadow-2xs">{simulatedCode}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-extrabold uppercase text-slate-750">Código OTP de 6 dígitos *</label>
                <input type="text" placeholder="Digite o código" value={otpInput} onChange={(e) => setOtpInput(e.target.value)} className="w-full text-center text-sm font-mono font-black tracking-widest bg-slate-50 border border-slate-300 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-[#005595] text-slate-900" />
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => setOtpSent(false)} className="w-1/3 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 text-xs font-bold cursor-pointer text-center">Reiniciar</button>
                <button type="submit" className="w-2/3 py-2.5 bg-green-700 hover:bg-green-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer">
                  <Check className="w-4 h-4" />
                  Confirmar OTP
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
