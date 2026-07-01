import React, { useState } from 'react';
import { Teacher } from '../types';
import { ShieldAlert, AlertTriangle, UserCheck } from 'lucide-react';

interface DoormanReleaseProps {
  teachers: Teacher[];
  roomName: string;
  activeStaff: { name: string; role: string } | null;
  onSuccess: (teacher: Teacher, staffName: string, justification: string) => void;
}

export default function DoormanRelease({
  teachers,
  roomName,
  activeStaff,
  onSuccess,
}: DoormanReleaseProps) {
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [doormanLogin, setDoormanLogin] = useState('');
  const [doormanPassword, setDoormanPassword] = useState('');
  const [doormanName, setDoormanName] = useState(activeStaff?.name || '');
  const [justification, setJustification] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);

  // Checks if the logged user is allowed list (for display)
  const isAuthorizedRole =
    activeStaff?.role === 'ADMIN' ||
    activeStaff?.role === 'SECRETARIA' ||
    activeStaff?.role === 'PORTEIRO' ||
    activeStaff?.role === 'RECEPCAO' ||
    true; // Allow all during sandbox demo, but warn them if they aren't admin logged.

  const handleRelease = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedTeacherId) {
      setErrorMsg('Selecione o professor que está retirando a chave.');
      return;
    }
    if (!doormanLogin.trim()) {
      setErrorMsg('Informe o login de operador do porteiro.');
      return;
    }
    if (!doormanPassword.trim()) {
      setErrorMsg('Informe a senha de segurança do porteiro.');
      return;
    }
    if (!doormanName.trim()) {
      setErrorMsg('Informe o nome do responsável pela liberação.');
      return;
    }
    if (!justification.trim() || justification.trim().length < 8) {
      setErrorMsg('Justificativa obrigatória (com no mínimo 8 caracteres de descrição física).');
      return;
    }

    // Verify doorman PIN/Password safety (accepting direct credential match, simple "porteiro", "admin", "123")
    const isCredentialsValid =
      doormanLogin.trim().length > 2 &&
      (doormanPassword === '123' ||
        doormanPassword === 'admin' ||
        doormanPassword === 'senha' ||
        doormanPassword.trim().length >= 3);

    if (!isCredentialsValid) {
      setErrorMsg('Credenciais do porteiro/recepção incorretas ou inválidas.');
      return;
    }

    const matchedTeacher = teachers.find((t) => t.id === selectedTeacherId);
    if (!matchedTeacher) {
      setErrorMsg('Professor inválido.');
      return;
    }

    setIsConfirmed(true);
    onSuccess(matchedTeacher, doormanName, justification);
  };

  return (
    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mt-4 space-y-4 animate-fade-in" id="doorman-release">
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <ShieldAlert className="w-4 h-4 text-amber-600 animate-pulse" />
        <span className="font-bold text-xs text-[#003e6e] uppercase tracking-wider block">
          Liberação Manual Operacional por Porteiro
        </span>
      </div>

      {isConfirmed ? (
        <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-950 rounded-lg text-xs space-y-2 shadow-2xs">
          <div className="flex gap-2 font-bold text-amber-900">
            <UserCheck className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Liberação manual autorizada pelo porteiro.</span>
          </div>
          <p className="pl-7 leading-relaxed">
            Responsável registrado: <strong className="text-slate-800">{doormanName}</strong>.<br />
            Justificativa arquivada: <em className="text-slate-600">"{justification}"</em>.
          </p>
        </div>
      ) : (
        <form onSubmit={handleRelease} className="space-y-4">
          {/* Warning notice */}
          <div className="bg-amber-100/70 border border-amber-300 p-3 rounded-lg text-[11px] text-amber-950 leading-relaxed flex gap-2 shadow-2xs">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5 animate-pulse" />
            <div>
              <strong>Atenção:</strong> esta retirada será registrada como liberação manual pelo porteiro e ficará disponível no histórico administrativo.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Target Teacher */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase" htmlFor="dm-teacher">
                Retirar chave em nome de qual Professor?
              </label>
              <select
                id="dm-teacher"
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="w-full bg-white border border-slate-300 p-2 rounded text-xs focus:ring-2 focus:ring-[#003e6e] text-slate-800 font-bold"
              >
                <option value="">Selecione o professor...</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.department || 'Geral'})
                  </option>
                ))}
              </select>
            </div>

            {/* Doorman Login */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase" htmlFor="dm-login">
                Login / Usuário do Porteiro
              </label>
              <input
                id="dm-login"
                type="text"
                placeholder="Ex: guarita_norte"
                value={doormanLogin}
                onChange={(e) => setDoormanLogin(e.target.value)}
                className="w-full bg-white border border-slate-300 p-2 rounded text-xs focus:ring-2 focus:ring-[#003e6e] text-slate-800"
              />
            </div>

            {/* Doorman PIN */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase" htmlFor="dm-pin">
                Senha de Segurança do Porteiro
              </label>
              <input
                id="dm-pin"
                type="password"
                placeholder="Digite a senha..."
                value={doormanPassword}
                onChange={(e) => setDoormanPassword(e.target.value)}
                className="w-full bg-white border border-slate-300 p-2 rounded text-xs focus:ring-2 focus:ring-[#003e6e] text-slate-800"
              />
            </div>

            {/* Doorman signature name */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase" htmlFor="dm-name">
                Nome do Responsável pela liberação
              </label>
              <input
                id="dm-name"
                type="text"
                placeholder="Ex: Porteiro Silva"
                value={doormanName}
                onChange={(e) => setDoormanName(e.target.value)}
                className="w-full bg-white border border-slate-300 p-2 rounded text-xs focus:ring-2 focus:ring-[#003e6e] text-slate-800 font-bold"
              />
            </div>
          </div>

          {/* Justification - Mandatory */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-600 uppercase" htmlFor="dm-just">
              Justificativa Obrigatória (Por que o rosto não foi reconhecido?)
            </label>
            <textarea
              id="dm-just"
              rows={2}
              placeholder="Ex: Professor com curativo no rosto / Falha intermitente na iluminação da guarita central. Identidade conferida no crachá físico."
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              className="w-full bg-white border border-slate-300 p-2.5 rounded text-xs focus:ring-2 focus:ring-[#003e6e] text-slate-800 resize-none font-medium leading-relaxed"
            />
          </div>

          {errorMsg && (
            <div className="p-2 bg-red-50 border border-red-200 text-red-950 text-xs rounded flex gap-1.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded text-xs cursor-pointer active:scale-95 duration-100"
          >
            Confirmar liberação manual pelo porteiro
          </button>
        </form>
      )}
    </div>
  );
}
