import React, { useState } from 'react';
import { Teacher } from '../types';
import { ShieldCheck, AlertTriangle } from 'lucide-react';
import { isCompleteTeacherRegistration, isValidSenacAccessCode, SENAC_ACCESS_CODE_MESSAGE } from '../utils/teacherValidation';

interface ManualCredentialValidationProps {
  teachers: Teacher[];
  roomName: string;
  onSuccess: (teacher: Teacher) => void;
}

export default function ManualCredentialValidation({
  teachers,
  roomName,
  onSuccess,
}: ManualCredentialValidationProps) {
  const [registration, setRegistration] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successTeacher, setSuccessTeacher] = useState<Teacher | null>(null);

  const handleValidate = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!registration.trim()) {
      setErrorMsg('Por favor, informe a matrícula.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Por favor, informe a senha pessoal ou código.');
      return;
    }

    // Find the teacher by registration
    const matchedTeacher = teachers.find(
      (t) => t.registration?.toUpperCase() === registration.trim().toUpperCase()
    );

    if (!matchedTeacher) {
      setErrorMsg('Matrícula não cadastrada no sistema.');
      return;
    }

    if (matchedTeacher.status === 'INATIVO') {
      setErrorMsg('Este professor está marcado como INATIVO e não pode retirar chaves.');
      return;
    }

    if (!isCompleteTeacherRegistration(matchedTeacher)) {
      setErrorMsg('Cadastro incompleto. Procure a administração para completar os dados obrigatórios.');
      return;
    }

    if (!isValidSenacAccessCode(password)) {
      setErrorMsg(SENAC_ACCESS_CODE_MESSAGE);
      return;
    }

    if (matchedTeacher.passwordOrAccessCode?.trim() !== password.trim()) {
      setErrorMsg('Senha/token incorreto para esta matrícula.');
      return;
    }

    // Success!
    setSuccessTeacher(matchedTeacher);
    onSuccess(matchedTeacher);
  };

  return (
    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mt-4 space-y-4 animate-fade-in" id="manual-cred-validation">
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <span className="font-bold text-xs text-[#003e6e] uppercase tracking-wider block">
          Autenticação Manual por Matrícula
        </span>
      </div>

      {successTeacher ? (
        <div className="p-3 bg-green-50 border border-green-200 text-green-950 rounded-lg text-xs flex items-center gap-2.5 shadow-2xs">
          <ShieldCheck className="w-5 h-5 text-green-600 shrink-0" />
          <div className="leading-relaxed">
            <strong className="block text-green-800 font-bold">Identidade validada com sucesso por matrícula e senha.</strong>
            <span>Professor {successTeacher.name} foi autenticado. Clique no botão de confirmação para finalizar.</span>
          </div>
        </div>
      ) : (
        <form onSubmit={handleValidate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase" htmlFor="val-reg">
                Matrícula do Professor
              </label>
              <input
                id="val-reg"
                type="text"
                placeholder="Ex: 2026001"
                value={registration}
                onChange={(e) => setRegistration(e.target.value)}
                className="w-full bg-white border border-slate-300 p-2 rounded text-xs focus:ring-2 focus:ring-[#003e6e] text-slate-800 font-mono"
              />
              <span className="text-[9px] text-[#727781] block">Digite a matrícula cadastrada do professor</span>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase" htmlFor="val-pwd">
                Senha Pessoal ou Código
              </label>
              <input
                id="val-pwd"
                type="password"
                placeholder="Ex: senac1234"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white border border-slate-300 p-2 rounded text-xs focus:ring-2 focus:ring-[#003e6e] text-slate-800"
              />
              <span className="text-[9px] text-[#727781] block">Padrão obrigatório: senac + 4 a 6 números</span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-red-50 border border-red-200 text-red-950 text-xs rounded flex gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded text-xs cursor-pointer transition-all active:scale-[0.98]"
          >
            Validar matrícula e senha
          </button>
        </form>
      )}
    </div>
  );
}
