import React, { useState, useEffect } from 'react';
import { Teacher } from '../types';
import { Mail, Clock, ShieldCheck, AlertTriangle, Send } from 'lucide-react';

interface EmailCodeValidationProps {
  teachers: Teacher[];
  roomName: string;
  onSuccess: (teacher: Teacher) => void;
}

export default function EmailCodeValidation({
  teachers,
  roomName,
  onSuccess,
}: EmailCodeValidationProps) {
  const [identifier, setIdentifier] = useState('');
  const [locatedTeacher, setLocatedTeacher] = useState<Teacher | null>(null);
  
  // Sent state
  const [sentCode, setSentCode] = useState('');
  const [codeInputValue, setCodeInputValue] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isCodeValidated, setIsCodeValidated] = useState(false);
  
  // Timer state
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
  const [isTimerActive, setIsTimerActive] = useState(false);

  // Clock metadata for email content representation
  const [dateStr, setDateStr] = useState('09/06/2026');
  const [timeStr, setTimeStr] = useState('12:24');

  useEffect(() => {
    const now = new Date();
    setDateStr(now.toLocaleDateString('pt-BR'));
    setTimeStr(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  }, []);

  // Timer countdown hook
  useEffect(() => {
    let timerId: NodeJS.Timeout;
    if (isTimerActive && timeLeft > 0) {
      timerId = setTimeout(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isTimerActive) {
      setErrorMsg('O código de validação expirou (limite de 5 minutos excedido). Solicite outro reenvio.');
      setIsTimerActive(false);
    }
    return () => clearTimeout(timerId);
  }, [timeLeft, isTimerActive]);

  const handleSearchTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLocatedTeacher(null);

    const query = identifier.trim().toLowerCase();
    if (!query) {
      setErrorMsg('Informe a matrícula ou o e-mail do professor.');
      return;
    }

    // Locate the teacher
    const matched = teachers.find(
      (t) =>
        t.registration?.toLowerCase() === query ||
        t.email?.toLowerCase() === query ||
        t.name.toLowerCase().includes(query)
    );

    if (!matched) {
      setErrorMsg('Professor não localizado com os termos informados.');
      return;
    }

    if (matched.status === 'INATIVO') {
      setErrorMsg('Este professor está marcado como INATIVO e não pode receber tokens de retirada.');
      return;
    }

    setLocatedTeacher(matched);
  };

  const handleSendToken = () => {
    if (!locatedTeacher) return;
    setErrorMsg('');

    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setSentCode(code);
    setTimeLeft(300); // reset 5 minutes
    setIsTimerActive(true);
    setCodeInputValue('');
    setIsCodeValidated(false);
  };

  const handleVerifyToken = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (timeLeft <= 0) {
      setErrorMsg('Código expirado!');
      return;
    }

    if (codeInputValue.trim() === sentCode) {
      setIsCodeValidated(true);
      setIsTimerActive(false);
      onSuccess(locatedTeacher!);
    } else {
      setErrorMsg('Código de confirmação incorreto. Verifique o simulador abaixo.');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mt-4 space-y-4 animate-fade-in" id="email-code-validation">
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <Mail className="w-4 h-4 text-[#005595]" />
        <span className="font-bold text-xs text-[#003e6e] uppercase tracking-wider block">
          Confirmação por Token E-mail institucional
        </span>
      </div>

      {isCodeValidated && locatedTeacher ? (
        <div className="p-3 bg-green-50 border border-green-200 text-green-950 rounded-lg text-xs flex items-center gap-2.5 shadow-2xs">
          <ShieldCheck className="w-5 h-5 text-green-600 shrink-0" />
          <div className="leading-relaxed">
            <strong className="block text-green-800 font-bold">Código confirmado com sucesso.</strong>
            <span>O professor {locatedTeacher.name} validou sua identidade por OTP e-mail.</span>
          </div>
        </div>
      ) : !sentCode ? (
        <div className="space-y-4 animate-fade-in">
          {/* Finding Step */}
          <form onSubmit={handleSearchTeacher} className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-600 uppercase" htmlFor="search-id">
                Buscar Professor por Matrícula, Nome ou E-mail
              </label>
              <div className="flex gap-2">
                <input
                  id="search-id"
                  type="text"
                  placeholder="Ex: REG-10011 ou carlos.alberto@senac.edu.br"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="flex-1 bg-white border border-slate-300 px-3 py-2 rounded text-xs focus:ring-2 focus:ring-[#003e6e] text-slate-800"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded text-xs cursor-pointer"
                >
                  Localizar
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-2 bg-red-50 border border-red-200 text-red-950 text-xs rounded flex gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </form>

          {locatedTeacher && (
            <div className="p-3.5 bg-[#f0f7ff] border border-[#d2e4ff] rounded-xl flex items-center justify-between gap-3 animate-fade-in">
              <div className="text-xs">
                <strong className="block text-[#003e6e] font-bold">{locatedTeacher.name}</strong>
                <span className="block text-slate-500 text-[10px]">{locatedTeacher.email}</span>
                <span className="block text-slate-500 text-[10px]">Departamento: {locatedTeacher.department}</span>
              </div>
              <button
                type="button"
                onClick={handleSendToken}
                className="px-3 py-2 bg-green-700 hover:bg-green-800 text-white font-bold rounded text-xs flex items-center gap-1.5 cursor-pointer active:scale-95 duration-100"
              >
                <Send className="w-3.5 h-3.5" />
                Enviar Token 2FA
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Token Inputting Step */
        <div className="space-y-4 animate-fade-in">
          <p className="text-xs text-slate-600">
            Código enviado para o e-mail cadastrado do professor (<strong className="text-slate-800">{locatedTeacher?.email}</strong>).
          </p>

          <form onSubmit={handleVerifyToken} className="space-y-3.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Escreva o código de 6 dígitos"
                  maxLength={6}
                  value={codeInputValue}
                  onChange={(e) => setCodeInputValue(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-white border border-slate-300 px-3 py-2.5 rounded text-center tracking-widest text-lg font-mono font-bold text-slate-800 focus:ring-2 focus:ring-[#003e6e]"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-green-700 hover:bg-green-800 text-white font-bold rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1"
              >
                Confirmar código
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold border-t border-slate-100 pt-2">
              <span className="flex items-center gap-1 font-mono">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Expira em: <span className="text-red-600 font-bold">{formatTime(timeLeft)}</span>
              </span>
              <button
                type="button"
                onClick={handleSendToken}
                className="text-[#005595] hover:underline cursor-pointer"
              >
                Reenviar código
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-950 text-xs rounded flex gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </form>

          {/* Email Simulator Terminal Frame to simulate the real e-mail arrival */}
          <div className="border border-amber-300 bg-amber-50/50 rounded-xl p-3.5 space-y-2 mt-4 text-xs shadow-2xs">
            <div className="flex justify-between items-center bg-amber-100/70 p-1.5 -m-3.5 mb-2 rounded-t-xl border-b border-amber-200">
              <span className="font-bold text-amber-900 uppercase tracking-widest text-[9px] flex items-center gap-1">
                📬 [Simulador] Caixa de Entrada do Servidor de Correio Senac
              </span>
              <span className="text-[10px] text-amber-700 font-bold font-mono">ENVIADO</span>
            </div>

            <div className="space-y-1 mt-1 font-mono text-[10.5px] text-[#422006] leading-relaxed border border-dashed border-amber-300 p-3 rounded bg-white">
              <div className="font-bold border-b border-amber-100 pb-1.5 mb-1.5 text-slate-700">
                Assunto: Confirmação de retirada de chave
              </div>
              <p>Olá, <span className="font-bold text-black">{locatedTeacher?.name}</span>.</p>
              <p>Foi solicitada uma retirada de chave em seu nome.</p>
              <div className="my-2 p-1.5 bg-slate-50 border border-slate-200 rounded text-slate-700 space-y-0.5">
                <div>• Sala/Ambiente: <span className="font-bold text-indigo-900">{roomName}</span></div>
                <div>• Data: <span className="font-bold text-slate-800">{dateStr}</span></div>
                <div>• Hora: <span className="font-bold text-slate-800">{timeStr}</span></div>
                <div>• Local: <span className="font-bold text-slate-800 font-sans text-[10px]">Guarita Portaria Principal</span></div>
                <div>• Método de validação: <span className="font-bold text-slate-800">E-mail</span></div>
              </div>
              <p className="font-bold">Código de confirmação:</p>
              <div className="my-2 text-center">
                <span className="inline-block bg-[#003e6e] text-white px-5 py-2 rounded text-lg font-bold font-mono tracking-widest border border-[#005595] shadow-xs">
                  {sentCode}
                </span>
                <span className="block text-[8px] mt-1 text-slate-500 font-sans font-normal">(Copie este código e cole no campo acima)</span>
              </div>
              <p className="text-[9.5px]">Caso tenha sido você, informe este código na tela da portaria para confirmar a retirada.</p>
              <p className="text-[9.5px] text-slate-500 mt-2 border-t border-slate-100 pt-1">Se não foi você, ignore este e-mail e comunique imediatamente a recepção.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
