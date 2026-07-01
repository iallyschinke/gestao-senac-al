import React, { useState, useEffect } from 'react';
import { Mail, Clock, ShieldCheck, AlertCircle, RefreshCw, X } from 'lucide-react';

interface EmailConfirmationModalProps {
  teacherName: string;
  email: string;
  roomCode: string;
  expectedCode: string; // e.g. "832914"
  onConfirm: () => void;
  onCancel: () => void;
  onResendCode: () => void;
}

export default function EmailConfirmationModal({
  teacherName,
  email,
  roomCode,
  expectedCode,
  onConfirm,
  onCancel,
  onResendCode,
}: EmailConfirmationModalProps) {
  const [code, setCode] = useState('');
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isResending, setIsResending] = useState(false);

  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (timeLeft <= 0) {
      setError('Código expirado. Solicite um novo código de confirmação.');
      return;
    }

    if (code.trim() === expectedCode) {
      setSuccess('Código confirmado com sucesso. Acesso liberado para retirada da chave.');
      setTimeout(() => {
        onConfirm();
      }, 1500);
    } else {
      setError('Código inválido. Verifique o e-mail e tente novamente.');
    }
  };

  const handleResend = () => {
    setIsResending(true);
    setError('');
    setTimeout(() => {
      setIsResending(false);
      setTimeLeft(300); // reset timer
      onResendCode();
      setSuccess('Um novo código de confirmação de 6 dígitos foi enviado!');
      setTimeout(() => setSuccess(''), 3000);
    }, 1000);
  };

  return (
    <div id="email-confirmation-backdrop" className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md border border-[#c1c7d2]/40 p-6 space-y-5 relative">
        <button
          onClick={onCancel}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 font-bold p-1 text-base"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-blue-50 text-[#005595] rounded-full flex items-center justify-center mx-auto">
            <Mail className="w-6 h-6" />
          </div>
          <h3 className="font-title text-lg font-bold text-[#003e6e]">Código de Verificação de Segurança</h3>
          <p className="text-xs text-[#414750]">
            Uma autenticação de 2 fatores foi gerada devido à identificação manual ou de menor confiança na portaria.
          </p>
        </div>

        {/* Informative Email mockup */}
        <div className="bg-[#f6faff] p-3 rounded-lg border border-[#c1c7d2]/20 space-y-2 text-xs text-[#414750]">
          <div className="flex justify-between">
            <span className="font-semibold">Professor:</span>
            <span className="text-[#141d23] font-medium">{teacherName}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold">E-mail:</span>
            <span className="text-[#141d23] underline">{email}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold">Sala Solicitada:</span>
            <span className="text-[#003e6e] font-bold">{roomCode}</span>
          </div>
          <div className="pt-2 border-t border-[#c1c7d2]/20 flex justify-between items-center text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
              <Clock className="w-3.5 h-3.5" /> Expira em: {formatTime(timeLeft)}
            </span>
            {timeLeft <= 0 && <span className="text-red-600 font-bold">EXPIRADO</span>}
          </div>
        </div>

        {/* Email Inbox simulator snippet for pure usability (super helpful for testing!) */}
        <div className="bg-blue-50/50 p-2.5 rounded border border-blue-200 text-[10px] space-y-1">
          <span className="font-bold text-blue-800 block uppercase tracking-wider">Simulador de Caixa de Entrada (Institucional):</span>
          <p className="text-[#414750]">
            E-mail recebido: <strong>Confirmação de retirada de chave</strong><br />
            Olá, {teacherName}. Foi solicitada uma retirada da sala <strong>{roomCode}</strong>. Use o código abaixo:<br />
            Código de confirmação: <span className="font-mono font-bold text-xs px-1 bg-white border rounded text-[#003e6e]">{expectedCode}</span>
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-800 text-xs rounded-lg border border-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-3 bg-green-50 text-green-800 text-xs rounded-lg border border-green-200 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-green-600 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 text-center uppercase tracking-wider">
              Digite o Código de 6 Dígitos
            </label>
            <input
              type="text"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full text-center p-3 text-xl font-mono tracking-[0.5em] font-bold border border-[#c1c7d2] bg-slate-50 rounded-lg outline-none focus:bg-white"
              required
            />
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 border border-[#c1c7d2] hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-500 transition-colors"
            >
              Cancelar solicitação
            </button>
            <button
              type="submit"
              disabled={timeLeft <= 0}
              className="flex-1 py-2.5 bg-[#005595] hover:bg-[#003e6e] disabled:opacity-50 text-white font-bold rounded-lg text-xs transition-colors shadow-sm"
            >
              Confirmar código
            </button>
          </div>
        </form>

        <div className="pt-2 text-center border-t border-[#c1c7d2]/10">
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending}
            className="text-xs text-[#005595] hover:underline font-bold inline-flex items-center gap-1"
          >
            {isResending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
            Reenviar código por e-mail
          </button>
        </div>
      </div>
    </div>
  );
}
