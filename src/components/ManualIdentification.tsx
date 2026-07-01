import React, { useState } from 'react';
import { Room, Teacher } from '../types';
import { User, Key, Search, Mail, DoorOpen, HelpCircle, FileText, AlertTriangle, ShieldAlert } from 'lucide-react';

interface ManualIdentificationProps {
  rooms: Room[];
  teachers: Teacher[];
  onManualValidated: (teacher: Teacher, roomCode: string, reason: string, obs: string) => void;
  onCancel: () => void;
  onStaffOverride: (teacher: Teacher, roomCode: string, staffName: string, staffRole: string, reason: string, obs: string) => void;
  activeStaff: { name: string; role: string } | null;
}

export default function ManualIdentification({
  rooms,
  teachers,
  onManualValidated,
  onCancel,
  onStaffOverride,
  activeStaff,
}: ManualIdentificationProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  
  // Specific fields
  const [inputEmail, setInputEmail] = useState('');
  const [selectedRoomCode, setSelectedRoomCode] = useState('');
  const [manualReason, setManualReason] = useState('Professor não possui cadastro facial ativo');
  const [obs, setObs] = useState('');

  // Staff validation (override fallback)
  const [showStaffLoginForm, setShowStaffLoginForm] = useState(false);
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffJustification, setStaffJustification] = useState('');

  const [validationError, setValidationError] = useState('');
  const [showTeacherSuggestions, setShowTeacherSuggestions] = useState(false);

  // Search filter
  const matchingTeachers = teachers.filter((t) => {
    const term = searchQuery.toLowerCase();
    return (
      t.name.toLowerCase().includes(term) ||
      (t.registration && t.registration.toLowerCase().includes(term))
    );
  });

  const handleSelectTeacher = (t: Teacher) => {
    setSelectedTeacher(t);
    setSearchQuery(t.name);
    setShowTeacherSuggestions(false);
    setValidationError('');
    // Auto populate matching email helper hints or leave empty so user must guess/fill correctly
    // Let's prefill or require verification. The rule says:
    // "verificar: Se o professor existe; Se o professor está ativo; Se o e-mail informado corresponde ao e-mail cadastrado"
    // To make it easy to type, we can put type hints or just let them type. Let's prefill placeholder to guide them.
  };

  const handleValidateForm = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!selectedTeacher) {
      setValidationError('Por favor, selecione um professor cadastrado na busca.');
      return;
    }

    // 1. Check if ACTIVE
    if (selectedTeacher.status !== 'ATIVO') {
      setValidationError(`Professor cadastrado, porém inativo (Status: INATIVO). Acesso bloqueado.`);
      return;
    }

    // 2. Clear casing mismatch for email evaluation
    const emailToVerify = inputEmail.trim().toLowerCase();
    const registeredEmail = (selectedTeacher.email || '').toLowerCase();

    if (emailToVerify !== registeredEmail) {
      setValidationError('O e-mail informado não corresponde ao e-mail institucional cadastrado para este professor.');
      return;
    }

    // 3. Check selected room
    if (!selectedRoomCode) {
      setValidationError('Por favor, selecione o ambiente/sala de aula desejado.');
      return;
    }

    const roomObj = rooms.find((r) => r.code === selectedRoomCode);
    if (!roomObj) {
      setValidationError('Ambiente não localizado.');
      return;
    }

    if (roomObj.status !== 'DISPONIVEL') {
      setValidationError('Esta sala já está em uso ou indisponível. Selecione outro ambiente.');
      return;
    }

    // All valid! Trigger manual validation step, which triggers the email confirmation modal
    onManualValidated(selectedTeacher, selectedRoomCode, manualReason, obs);
  };

  const handleStaffLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!selectedTeacher) {
      setValidationError('Selecione um professor antes de tentar de forma manual pela recepção.');
      return;
    }

    if (!selectedRoomCode) {
      setValidationError('Selecione uma sala antes da liberação manual.');
      return;
    }

    // Since mock login, let's accept if username and password are provided
    if (!staffUsername || !staffPassword) {
      setValidationError('Digite o login e a senha do responsável da recepção.');
      return;
    }

    if (!staffJustification.trim()) {
      setValidationError('Justificativa da liberação manual obrigatória.');
      return;
    }

    // Determine role: simulated login
    const resolvedRole = staffUsername.includes('admin') ? 'ADMIN' : 'SECRETARIA';
    
    // Success direct release
    onStaffOverride(
      selectedTeacher,
      selectedRoomCode,
      staffUsername.toUpperCase(),
      resolvedRole,
      staffJustification,
      obs
    );
    
    // Clear states
    setShowStaffLoginForm(false);
    setStaffUsername('');
    setStaffPassword('');
    setStaffJustification('');
  };

  return (
    <div id="manual-id-panel" className="bg-[#ffffff]/90 backdrop-blur-md rounded-2xl border border-[#c1c7d2]/40 shadow-md p-6 max-w-2xl mx-auto space-y-6">
      <div className="border-b border-[#c1c7d2]/20 pb-4">
        <h3 className="font-title text-xl font-bold text-[#003e6e] flex items-center gap-2">
          <User className="w-5 h-5 text-[#005595]" />
          Identificação Manual do Professor
        </h3>
        <p className="text-sm text-[#414750]">
          Utilize o formulário de contingência digital para validar a e-mail do professor e enviar um token de segurança de liberação.
        </p>
      </div>

      {validationError && (
        <div className="p-3 bg-red-50 text-red-800 text-xs rounded-lg border border-red-200 flex items-start gap-2 animate-pulse">
          <AlertTriangle className="w-4 h-5 shrink-0 text-red-600" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Form or Staff Login fallback toggle */}
      {!showStaffLoginForm ? (
        <form onSubmit={handleValidateForm} className="space-y-4 text-sm">
          
          {/* Dynamic Search Search input */}
          <div className="space-y-2 relative">
            <label className="block text-xs font-semibold text-[#414750]">Buscar Professor *</label>
            <div className="relative">
              <span className="absolute left-3 top-3 text-[#727781]">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Digite o nome completo ou matrícula do professor..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedTeacher(null);
                  setShowTeacherSuggestions(true);
                  setValidationError('');
                }}
                onFocus={() => setShowTeacherSuggestions(true)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#c1c7d2] rounded-lg focus:ring-2 focus:ring-[#003e6e] outline-none"
                required
              />
            </div>

            {/* Suggestions view */}
            {showTeacherSuggestions && searchQuery.trim().length > 0 && matchingTeachers.length > 0 && (
              <div className="absolute top-16 left-0 w-full bg-white border border-[#c1c7d2] rounded-lg shadow-lg z-20 max-h-48 overflow-y-auto divide-y divide-slate-100">
                {matchingTeachers.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTeacher(t)}
                    className="w-full text-left px-4 py-2 hover:bg-[#f6faff] flex justify-between items-center text-xs"
                  >
                    <div>
                      <span className="font-bold block text-[#141d23]">{t.name}</span>
                      <span className="text-[#727781] block uppercase">{t.department} • {t.registration || 'Sem Reg.'}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${t.status === 'ATIVO' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                      {t.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Teacher overview helper */}
          {selectedTeacher && (
            <div className={`p-4 rounded-xl border flex gap-3 items-center ${selectedTeacher.status === 'ATIVO' ? 'bg-green-50/50 border-green-200' : 'bg-red-50/50 border-red-200'}`}>
              <div className="w-10 h-10 rounded-full bg-slate-100 border overflow-hidden flex items-center justify-center font-bold text-slate-500 shrink-0">
                {selectedTeacher.photoUrl ? (
                  <img src={selectedTeacher.photoUrl} alt="Rosto cadastrado" className="w-full h-full object-cover" />
                ) : (
                  selectedTeacher.name[0]
                )}
              </div>
              <div className="text-xs">
                <span className="font-bold text-[#141d23] block">{selectedTeacher.name}</span>
                <span className="text-slate-500 text-[10px] block uppercase">
                  Reg: {selectedTeacher.registration} • Dep: {selectedTeacher.department}
                </span>
                <span className="text-[10px] block text-slate-500 mt-0.5">
                  E-mail institucional esperado: <strong className="font-mono underline text-[#005595]">{selectedTeacher.email}</strong>
                </span>
              </div>
            </div>
          )}

          {/* Email Match Validation Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#414750] flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-[#727781]" /> Validar E-mail Institucional cadastrado do professor *
            </label>
            <input
              type="email"
              placeholder="ex: professor.nome@senac.edu.br"
              value={inputEmail}
              onChange={(e) => setInputEmail(e.target.value)}
              className="w-full p-2.5 bg-white border border-[#c1c7d2] rounded-lg text-sm"
              required
            />
          </div>

          {/* Room Selection for the pickup */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#414750] flex items-center gap-1.5">
              <DoorOpen className="w-4 h-4 text-[#727781]" /> Selecione o Ambiente / Sala de Aula *
            </label>
            <select
              value={selectedRoomCode}
              onChange={(e) => setSelectedRoomCode(e.target.value)}
              className="w-full p-2.5 border border-[#c1c7d2] rounded-lg bg-white"
              required
            >
              <option value="">Selecione a sala de aula...</option>
              {rooms.map((r) => (
                <option key={r.code} value={r.code} disabled={r.status !== 'DISPONIVEL'}>
                  {r.code} - {r.name} ({r.type}) {r.status === 'EM_USO' ? '[EM USO]' : r.status === 'INDISPONIVEL' ? '[MANUTENÇÃO]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Reason */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#414750]">Motivo da Operação de Identificação Manual</label>
              <select
                value={manualReason}
                onChange={(e) => setManualReason(e.target.value)}
                className="w-full p-2.5 border border-[#c1c7d2] rounded-lg bg-white"
              >
                <option value="Professor não possui cadastro facial ativo">Sem cadastro facial ativo</option>
                <option value="Falha de iluminação no local">Ambiente escuro / Falha na luz</option>
                <option value="Professor de óculos escuros / máscara de proteção">Uso de acessórios (máscara/óculos)</option>
                <option value="Dispositivo de câmera inativo">Câmera da portaria offline</option>
                <option value="Dificuldades técnicas ou físicas de enquadramento">Ergonomia de enquadramento</option>
              </select>
            </div>

            {/* Obs */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#414750]">Observação Interna</label>
              <input
                type="text"
                placeholder="Ex. Acompanhado de auxiliar, etc."
                value={obs}
                onChange={(e) => setObs(e.target.value)}
                className="w-full p-2.5 border border-[#c1c7d2] rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 border border-[#c1c7d2] hover:bg-slate-50 font-semibold rounded-lg text-xs"
            >
              Voltar ao Reconhecimento
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded-lg text-xs shadow-sm flex items-center justify-center gap-1.5"
            >
              <Mail className="w-4 h-4" /> Enviar código para e-mail cadastrado
            </button>
          </div>

          {/* Quick toggle for Staff login release */}
          <div className="pt-4 border-t border-[#c1c7d2]/30 flex flex-col md:flex-row items-center justify-between gap-3 text-xs bg-slate-50 p-4 rounded-xl">
            <div className="space-y-0.5 max-w-md">
              <span className="font-bold text-[#003e6e] flex items-center gap-1">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Contingência de Portaria: Liberação Manual Presencial
              </span>
              <p className="text-[#414750] text-[11px]">
                Caso o professor não tenha acesso ao e-mail, um administrador ou membro da secretaria do Senac com perfil de acesso elegível pode ignorar a validação remota informando suas credenciais de portaria.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setValidationError('');
                setShowStaffLoginForm(true);
              }}
              className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg whitespace-nowrap active:scale-95 duration-700 shadow-sm"
            >
              Liberação Manual Recepção
            </button>
          </div>
        </form>
      ) : (
        /* Staff Override Form */
        <form onSubmit={handleStaffLoginSubmit} className="space-y-4 text-sm bg-slate-50/50 p-5 rounded-2xl border border-dashed border-[#c1c7d2]/60">
          <div className="flex justify-between items-center mb-1">
            <h4 className="font-bold text-amber-700 text-xs flex items-center gap-1">
              <ShieldAlert className="w-4.5 h-4.5" />
              Credenciamento de Operador Responsável
            </h4>
            <button
              type="button"
              onClick={() => {
                setValidationError('');
                setShowStaffLoginForm(false);
              }}
              className="text-[#005595] font-bold text-xs"
            >
              Voltar para e-mail
            </button>
          </div>

          <div className="p-3 bg-amber-50 rounded-lg text-amber-900 font-medium text-xs border border-amber-200">
            Atenção: esta retirada será registrada como liberação manual e ficará disponível no histórico de auditoria administrativa.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#414750]">Usuário do Responsável *</label>
              <input
                type="text"
                placeholder="Ex. admin ou portaria@senac"
                value={staffUsername}
                onChange={(e) => setStaffUsername(e.target.value)}
                className="w-full p-2 border border-[#c1c7d2] rounded bg-white"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#414750]">Senha de Acesso *</label>
              <input
                type="password"
                placeholder="******"
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                className="w-full p-2 border border-[#c1c7d2] rounded bg-white"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#414750]">Justificativa da Liberação Manual *</label>
            <textarea
              placeholder="Descreva detalhadamente o motivo que impede o professor de validar via e-mail (Ex. Sem internet móvel, sem acesso ao e-mail corporativo em trânsito...)"
              value={staffJustification}
              onChange={(e) => setStaffJustification(e.target.value)}
              rows={2}
              className="w-full p-2 border border-[#c1c7d2] rounded bg-white resize-none"
              required
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setValidationError('');
                setShowStaffLoginForm(false);
              }}
              className="px-4 py-2 border border-[#c1c7d2] hover:bg-slate-50 font-semibold rounded-lg text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5"
            >
              Confirmar e Liberar Chave
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
