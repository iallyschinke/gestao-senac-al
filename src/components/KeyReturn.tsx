import React, { useState } from 'react';
import { Room, Teacher, KeyUsage, LoggedUser } from '../types';
import PickupValidation from './PickupValidation';
import { Key, User, Clock, Timer, CheckCircle2, Search, HelpCircle, Thermometer, Video } from 'lucide-react';

interface KeyReturnProps {
  keyUsages: KeyUsage[];
  rooms: Room[];
  teachers: Teacher[];
  onReturnKey: (id: string) => void;
  currentUser?: LoggedUser | null;
  onFlowComplete?: () => void;
}

export default function KeyReturn({ keyUsages, rooms, teachers, onReturnKey, currentUser, onFlowComplete }: KeyReturnProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [identifiedTeacherId, setIdentifiedTeacherId] = useState<string | null>(null);

  const activeTeacherId = currentUser?.role === 'PROFESSOR' ? currentUser.id : identifiedTeacherId;

  // Get unreturned key logs. Professor comum só vê/devolve as próprias chaves.
  const pendingUsages = keyUsages.filter(usage => {
    const isOpen = usage.status !== 'DEVOLVIDO' && usage.status !== 'CHAVE_DEVOLVIDA';
    if (!isOpen) return false;
    if (currentUser?.role === 'ADMIN') return true;
    if (activeTeacherId) return usage.teacherId === activeTeacherId;
    return false;
  });

  const getTeacher = (id: string): Teacher => {
    return teachers.find(t => t.id === id) || { 
      id, 
      name: 'Desconhecido', 
      registration: '',
      email: '',
      department: '', 
      status: 'ATIVO',
      hasFaceEnrollment: false,
      createdAt: '',
      updatedAt: ''
    };
  };

  const getRoomName = (code: string): string => {
    return rooms.find(r => r.code === code)?.name || 'Ambiente';
  };

  // Filter based on search term
  const filteredUsages = pendingUsages.filter(usage => {
    const teacher = getTeacher(usage.teacherId);
    const roomName = getRoomName(usage.roomCode);
    const match = 
      usage.roomCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      roomName.toLowerCase().includes(searchTerm.toLowerCase());
    return match;
  });

  if (!currentUser && !identifiedTeacherId) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="bg-[#ecf5fe] border border-[#d2e4ff] text-[#003e6e] rounded-xl p-4 text-sm font-bold">
          Modo Portaria: primeiro identifique o professor por rosto ou matrícula/token. Em seguida, o sistema mostrará somente as chaves retiradas por ele.
        </div>
        <PickupValidation
          teachers={teachers.filter((teacher) => teacher.status === 'ATIVO')}
          onValidationSuccess={(result) => setIdentifiedTeacherId(result.teacher.id)}
          onCancel={() => onFlowComplete?.()}
          onRegisterAttempt={() => {}}
        />
      </div>
    );
  }

  const handleReturnAndReset = (usageId: string) => {
    onReturnKey(usageId);
    if (!currentUser) {
      alert('Chave devolvida com sucesso. O sistema voltará para a tela inicial.');
      setIdentifiedTeacherId(null);
      setTimeout(() => onFlowComplete?.(), 700);
    }
  };

  return (
    <div id="key-return-section" className="space-y-6 max-w-4xl mx-auto">
      {/* Header and Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-title text-2xl font-bold text-[#003e6e]">Devolução de Chaves</h2>
          <p className="text-sm text-[#414750]">{currentUser?.role === 'ADMIN' ? 'Gerencie todas as chaves pendentes.' : 'Veja e devolva somente as chaves retiradas pelo professor identificado.'}</p>
        </div>

        {/* Filter search */}
        <div className="flex items-center gap-2 bg-white border border-[#c1c7d2] px-3.5 py-2 rounded-xl focus-within:ring-2 focus-within:ring-[#003e6e]">
          <Search className="w-5 h-5 text-[#005595]" />
          <input
            type="text"
            placeholder="Filtrar por sala ou professor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent border-none text-sm text-[#141d23] focus:ring-0 outline-none w-full md:w-64"
          />
        </div>
      </div>

      {/* Grid listing keys */}
      {filteredUsages.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsages.map(usage => {
            const t = getTeacher(usage.teacherId);
            const r = rooms.find(room => room.code === usage.roomCode);
            const isCritical = false;

            return (
              <div
                key={usage.id}
                className="bg-white rounded-xl border border-[#c1c7d2]/50 hover:border-[#005595] p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2.5 rounded-lg ${isCritical ? 'bg-red-50 text-red-700' : 'bg-yellow-50 text-amber-700'}`}>
                      <Key className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] text-[#727781] block uppercase tracking-wider font-semibold">Sala</span>
                      <h3 className="font-title text-lg font-bold text-[#141d23]">
                        {usage.roomCode}
                      </h3>
                    </div>
                  </div>

                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1 ${
                    isCritical 
                      ? 'bg-red-100 text-red-800' 
                      : 'bg-yellow-100 text-[#6c5000]'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isCritical ? 'bg-red-600 animate-pulse' : 'bg-[#fdc003]'}`} />
                    {isCritical ? 'Pendente' : 'Em uso'}
                  </span>
                </div>

                {/* Details list */}
                <div className="space-y-3 mb-5 text-sm">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#727781]" />
                    <span className="text-[#141d23] font-medium">{t.name}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#727781]" />
                    <span className="text-xs text-[#414750]">Retirada: {usage.pickupTime}</span>
                  </div>

                  {/* Accompanying equipment */}
                  {(usage.hasAC || usage.hasProjector) && (
                    <div className="pt-2 border-t border-[#c1c7d2]/30 flex flex-wrap gap-1.5">
                      {usage.hasAC && (
                        <span className="inline-flex items-center gap-1 bg-slate-100 text-[#414750] px-2 py-0.5 rounded text-[10px] font-semibold">
                          <Thermometer className="w-3 h-3 text-[#005595]" /> Controle AC
                        </span>
                      )}
                      {usage.hasProjector && (
                        <span className="inline-flex items-center gap-1 bg-slate-100 text-[#414750] px-2 py-0.5 rounded text-[10px] font-semibold">
                          <Video className="w-3 h-3 text-[#005595]" /> Controle Proj
                        </span>
                      )}
                    </div>
                  )}

                  {/* Obs snippet if exists */}
                  {usage.obs && (
                    <div className="text-[11px] italic bg-[#f6faff] p-2 rounded text-[#414750] border-l-2 border-[#005595]/30">
                      "{usage.obs}"
                    </div>
                  )}

                  {/* In-use elapsed display */}
                  <div className={`p-2 rounded-lg flex items-center justify-between text-xs font-semibold ${
                    isCritical 
                      ? 'bg-red-50 text-red-700 font-bold' 
                      : 'bg-amber-50 text-amber-800'
                  }`}>
                    <div className="flex items-center gap-1">
                      <Timer className="w-4 h-4" />
                      <span>Tempo em uso:</span>
                    </div>
                    <span>{isCritical ? '120 min' : '30 min'}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleReturnAndReset(usage.id)}
                  id={`btn-dev-${usage.id}`}
                  className="w-full bg-[#003e6e] text-white hover:bg-[#005595] font-bold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 text-sm cursor-pointer active:scale-95 duration-100"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Registrar Devolução
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div id="return-empty" className="bg-white/80 border border-[#c1c7d2]/40 rounded-xl p-8 py-14 text-center max-w-lg mx-auto flex flex-col items-center shadow-xs">
          <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center text-green-600 mb-4">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          <h3 className="font-title text-xl font-bold text-[#003e6e] mb-1">
            Todas as chaves foram devolvidas
          </h3>
          <p className="text-sm text-[#414750] leading-relaxed">
            Ótimo trabalho! No momento não há chaves pendentes de devolução nesta unidade institucional.
          </p>
        </div>
      )}
    </div>
  );
}
