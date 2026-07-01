import React, { useState } from 'react';
import { Teacher, KeyUsage, FacialRecognitionAttempt } from '../types';
import FaceEnrollmentStatus from './FaceEnrollmentStatus';
import TeacherForm from './TeacherForm';
import { 
  Users, 
  Search, 
  Plus, 
  Edit, 
  Camera, 
  ToggleLeft, 
  ToggleRight, 
  History, 
  Eye, 
  Trash2, 
  Briefcase, 
  Mail, 
  Phone, 
  ShieldAlert, 
  ShieldCheck,
  Key,
  Database
} from 'lucide-react';

interface TeacherManagementProps {
  teachers: Teacher[];
  keyUsages: KeyUsage[];
  facialAttempts: FacialRecognitionAttempt[];
  onAddTeacher: (newTeacher: Teacher) => void;
  onUpdateTeacher?: (updatedTeacher: Teacher) => void;
  onUpdateTeacherStatus: (teacherId: string, status: 'ATIVO' | 'INATIVO') => void;
  onEnrollFace: (teacherId: string, photoUrl: string) => void;
  onSoftDeleteTeacher?: (teacherId: string) => void;
  onPermanentDeleteTeacher?: (teacherId: string) => void;
  currentUserRole?: 'ADMIN' | 'SECRETARIA' | 'PROFESSOR';
}

export default function TeacherManagement({
  teachers,
  keyUsages,
  facialAttempts,
  onAddTeacher,
  onUpdateTeacher,
  onUpdateTeacherStatus,
  onEnrollFace,
  onSoftDeleteTeacher,
  onPermanentDeleteTeacher,
  currentUserRole = 'PROFESSOR',
}: TeacherManagementProps) {
  const canManageTeachers = currentUserRole === 'ADMIN';
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(
    teachers.filter(t => t.status !== 'EXCLUIDO').length > 0 
      ? teachers.filter(t => t.status !== 'EXCLUIDO')[0].id 
      : null
  );

  // Modal triggers
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [deletingTeacherId, setDeletingTeacherId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Active teacher selector helper
  const selectedTeacher = teachers.find((t) => t.id === selectedTeacherId) || null;

  // Filter list (exclude status EXCLUIDO)
  const filteredTeachers = teachers.filter((t) => {
    if (t.status === 'EXCLUIDO') return false;
    const term = searchTerm.toLowerCase();
    return (
      t.name.toLowerCase().includes(term) ||
      (t.registration && t.registration.toLowerCase().includes(term)) ||
      (t.email && t.email.toLowerCase().includes(term)) ||
      (t.department && t.department.toLowerCase().includes(term))
    );
  });

  const handleOpenAdd = () => {
    if (!canManageTeachers) {
      alert('Ação permitida somente para administrador.');
      return;
    }
    setEditingTeacher(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (teacher: Teacher, event?: React.MouseEvent) => {
    if (event) event.stopPropagation();
    if (!canManageTeachers) {
      alert('Ação permitida somente para administrador.');
      return;
    }
    setEditingTeacher(teacher);
    setIsFormOpen(true);
  };

  const handleSaveTeacherData = (formData: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!canManageTeachers) {
      alert('Ação permitida somente para administrador.');
      return;
    }
    const nowStr = new Date().toISOString();
    if (editingTeacher) {
      if (onUpdateTeacher) {
        onUpdateTeacher({
          ...editingTeacher,
          ...formData,
          hasFaceEnrollment: !!formData.photoUrl,
          updatedAt: nowStr
        });
      }
    } else {
      const generatedId = 't-' + Math.random().toString(36).substring(2, 9);
      onAddTeacher({
        id: generatedId,
        ...formData,
        hasFaceEnrollment: !!formData.photoUrl,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    }
    setIsFormOpen(false);
    setEditingTeacher(null);
  };

  // Quick action: Change Photo (opens form to alter face photo directly)
  const handleQuickChangePhoto = (teacher: Teacher, event: React.MouseEvent) => {
    event.stopPropagation();
    handleOpenEdit(teacher);
  };

  return (
    <div className="space-y-6" id="teacher-management-panel">
      
      {/* Top Banner Control */}
      <div className="bg-white rounded-2xl border border-[#c1c7d2]/40 p-5 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-title text-base font-black text-[#003e6e] flex items-center gap-2 uppercase tracking-wide">
            <Users className="w-5 h-5 text-[#005595]" />
            Gerenciamento Geral de Professores
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {canManageTeachers
              ? 'Cadastre dados cadastrais de professores e gerencie capturas de mapeamento facial obrigatório para liberação eletrônica.'
              : 'Modo visualização: somente administradores podem cadastrar, editar, bloquear ou excluir professores.'}
          </p>
        </div>

        {canManageTeachers ? (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4.5 py-2.5 bg-[#005595] hover:bg-[#003e6e] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm active:scale-95 duration-100 cursor-pointer self-stretch md:self-auto justify-center"
          >
            <Plus className="w-4.5 h-4.5" />
            Cadastrar Professor
          </button>
        ) : (
          <div className="text-xs font-bold text-[#005595] bg-[#ecf5fe] border border-[#d2e4ff] px-4 py-2.5 rounded-xl">
            Você está acessando como professor. Ações administrativas estão bloqueadas.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LIST COLUMN: Left */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#c1c7d2]/40 shadow-xs flex flex-col overflow-hidden">
          
          {/* List Toolbar search bar */}
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Pesquise por nome, matrícula, departamento ou e-mail..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-[#c1c7d2]/80 rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#003e6e]"
              />
            </div>
            
            <div className="text-[10px] font-bold text-slate-400 shrink-0 uppercase tracking-widest hidden sm:block">
              {filteredTeachers.length} Registrados
            </div>
          </div>

          {/* Table-list implementation */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-700">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider text-[9.5px]">
                  <th className="p-3 pl-4">Foto</th>
                  <th className="p-3">Nome / Matrícula</th>
                  <th className="p-3">E-mail / Dep</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Biometria</th>
                  <th className="p-3 text-right pr-4">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((teacher) => {
                  const isSelected = selectedTeacherId === teacher.id;
                  return (
                    <tr 
                      key={teacher.id}
                      onClick={() => setSelectedTeacherId(teacher.id)}
                      className={`hover:bg-[#f6faff]/80 transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#f0f5ff]/65 border-l-4 border-l-[#005595]' : ''
                      }`}
                    >
                      {/* Column 1: Foto */}
                      <td className="p-3 pl-4">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center font-bold text-slate-400 shadow-2xs">
                          {teacher.photoUrl ? (
                            <img src={teacher.photoUrl} alt={teacher.name} className="w-full h-full object-cover" />
                          ) : (
                            teacher.name.charAt(0)
                          )}
                        </div>
                      </td>

                      {/* Column 2: Name & Registration */}
                      <td className="p-3">
                        <strong className="block text-slate-800 text-xs font-bold leading-tight">
                          {teacher.name}
                        </strong>
                        <span className="block text-[10px] font-mono font-bold text-slate-400 mt-0.5 truncate max-w-[120px]">
                          {teacher.registration || 'SEM REG.'}
                        </span>
                      </td>

                      {/* Column 3: Email and Department */}
                      <td className="p-3">
                        <span className="block text-slate-500 truncate max-w-[160px]">{teacher.email}</span>
                        <span className="inline-flex items-center gap-1 text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-bold uppercase mt-0.5">
                          {teacher.department || 'Geral'}
                        </span>
                      </td>

                      {/* Column 4: Status */}
                      <td className="p-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                          teacher.status === 'ATIVO' 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          {teacher.status}
                        </span>
                      </td>

                      {/* Column 5: Indicator */}
                      <td className="p-3">
                        <FaceEnrollmentStatus 
                          hasFaceEnrollment={!!teacher.hasFaceEnrollment} 
                          photoUrl={teacher.photoUrl}
                          size="sm"
                        />
                      </td>

                      {/* Column 6: Action Buttons */}
                      <td className="p-3 text-right pr-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1.5">
                          {canManageTeachers ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateTeacherStatus(teacher.id, teacher.status === 'ATIVO' ? 'INATIVO' : 'ATIVO');
                                  if (selectedTeacherId === teacher.id) setSelectedTeacherId(teacher.id);
                                }}
                                title={teacher.status === 'ATIVO' ? 'Bloquear professor' : 'Reativar professor'}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-400 hover:text-slate-600 cursor-pointer"
                              >
                                {teacher.status === 'ATIVO' ? <ToggleRight className="w-4 h-4 text-green-600" /> : <ToggleLeft className="w-4 h-4" />}
                              </button>
                              <button type="button" onClick={(e) => handleQuickChangePhoto(teacher, e)} title="Alterar / Capturar nova foto" className="p-1.5 rounded-lg border border-slate-200 hover:bg-[#ecf5fe] text-slate-500 hover:text-[#005595] cursor-pointer">
                                <Camera className="w-4 h-4" />
                              </button>
                              <button type="button" onClick={(e) => handleOpenEdit(teacher, e)} title="Editar dados" className="p-1.5 rounded-lg border border-slate-200 hover:bg-[#ecf5fe] text-slate-500 hover:text-[#005595] cursor-pointer">
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setDeletingTeacherId(teacher.id); }}
                                title="Excluir professor"
                                className="p-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-500 hover:text-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Somente visualização</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredTeachers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center p-8 text-slate-400 italic">
                      Nenhum professor localizado pelos critérios de filtragem.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </div>

        {/* DETAILS COLUMN: Right */}
        <div className="lg:col-span-4 space-y-4">
          {selectedTeacher ? (
            <div className="bg-white rounded-2xl border border-[#c1c7d2]/40 shadow-xs p-5 space-y-5">
              
              {/* Profile card Header */}
              <div className="flex gap-3 items-center">
                <div className="w-14 h-14 rounded-xl bg-slate-100 border overflow-hidden shrink-0">
                  {selectedTeacher.photoUrl ? (
                    <img src={selectedTeacher.photoUrl} alt={selectedTeacher.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-lg font-bold text-slate-400">
                      {selectedTeacher.name.charAt(0)}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-title text-sm font-black text-slate-800 leading-tight truncate">
                    {selectedTeacher.name}
                  </h3>
                  <span className="block text-[10px] font-mono font-bold text-slate-400 mt-1 uppercase">
                    REG: {selectedTeacher.registration || 'SEM REG.'}
                  </span>
                  <div className="mt-1">
                    <FaceEnrollmentStatus 
                      hasFaceEnrollment={!!selectedTeacher.hasFaceEnrollment} 
                      photoUrl={selectedTeacher.photoUrl}
                    />
                  </div>
                </div>
              </div>

              {/* Specs detailed list metadata */}
              <div className="pt-3.5 border-t border-slate-100 space-y-2.5 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#005595] shrink-0" />
                  <span className="truncate">{selectedTeacher.email || 'Não informado'}</span>
                </div>
                {selectedTeacher.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#005595] shrink-0" />
                    <span>{selectedTeacher.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#005595] shrink-0" />
                  <span>Departamento: <strong>{selectedTeacher.department || 'Informática'}</strong></span>
                </div>
              </div>

              {/* Profile Card Actions */}
              {canManageTeachers && (
              <div className="pt-3 border-t border-slate-100 flex gap-2">
                <button
                  type="button"
                  onClick={(e) => handleOpenEdit(selectedTeacher, e)}
                  className="flex-1 py-2 bg-slate-50 hover:bg-slate-105 border border-slate-200 text-slate-705 font-bold text-xs flex items-center justify-center gap-1.5 rounded-xl transition-all active:scale-95 shrink-0"
                >
                  <Edit className="w-3.5 h-3.5" />
                  Editar Dados
                </button>
                {canManageTeachers && (
                  <button
                    type="button"
                    onClick={() => setDeletingTeacherId(selectedTeacher.id)}
                    className="flex-1 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold text-xs flex items-center justify-center gap-1.5 rounded-xl transition-all active:scale-95 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir
                  </button>
                )}
              </div>
              )}

              {/* History logs of Key usage */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                  <History className="w-3.5 h-3.5 text-[#005595]" />
                  Histórico de Retiradas
                </h4>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {keyUsages.filter((u) => u.teacherId === selectedTeacher.id).map((usage) => (
                    <div key={usage.id} className="bg-slate-50 border border-slate-150 p-2 rounded-lg text-[10px] flex justify-between items-center">
                      <div>
                        <strong className="block text-slate-800">Sala {usage.roomCode}</strong>
                        <span className="text-slate-450">{usage.pickupDate} às {usage.pickupTime}</span>
                        {usage.identificationMethod && (
                          <span className="block text-[8px] uppercase font-bold text-[#005595]">
                            Método: {usage.identificationMethod.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                      <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase ${
                        usage.status === 'DEVOLVIDO' || usage.status === 'CHAVE_DEVOLVIDA'
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse'
                      }`}>
                        {usage.status === 'CHAVE_RETIRADA' || usage.status === 'EM_USO' ? 'Em uso' : 'Devolvida'}
                      </span>
                    </div>
                  ))}

                  {keyUsages.filter((u) => u.teacherId === selectedTeacher.id).length === 0 && (
                    <div className="text-center py-4 bg-slate-50 text-slate-400 italic text-[10px] rounded-lg">
                      Nenhuma retirada de chave registrada.
                    </div>
                  )}
                </div>
              </div>

              {/* Attempt logs for face recognition */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                  <Database className="w-3.5 h-3.5 text-[#005595]" />
                  Tentativas de Reconhecimento
                </h4>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {facialAttempts.filter((a) => a.teacherId === selectedTeacher.id).map((attempt) => (
                    <div key={attempt.id} className="bg-slate-50 border border-slate-150 p-2 rounded-lg text-[10px] flex justify-between items-center">
                      <div>
                        <strong className="block text-slate-800">{attempt.date} às {attempt.time}</strong>
                        <span className="text-slate-400">{attempt.cameraSource}</span>
                      </div>
                      <div className="text-right">
                        <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase ${
                          attempt.status === 'RECONHECIDO'
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : attempt.status === 'BAIXA_CONFIANCA'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          {attempt.status}
                        </span>
                        {attempt.confidence && (
                          <span className="block text-[8px] font-mono text-slate-450 mt-0.5">
                            Confiança: {(attempt.confidence * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  {facialAttempts.filter((a) => a.teacherId === selectedTeacher.id).length === 0 && (
                    <div className="text-center py-4 bg-slate-50 text-slate-400 italic text-[10px] rounded-lg">
                      Nenhum reconhecimento facial realizado.
                    </div>
                  )}
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center text-slate-400 text-xs flex flex-col justify-center items-center h-48">
              <Users className="w-8 h-8 text-slate-300 mb-2" />
              <span>Selecione um professor na lista para ver o perfil expandido, histórico de chaves e tentativas biométricas de reconhecimento.</span>
            </div>
          )}
        </div>

      </div>

      {/* FORM MODAL FLOW IN THE SAME POPUP */}
      {isFormOpen && canManageTeachers && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl border border-slate-200 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3.5 mb-4">
              <h3 className="font-title text-base font-black text-[#003e6e] uppercase tracking-wide">
                {editingTeacher ? `Editar Professor: ${editingTeacher.name}` : 'Cadastrar Novo Professor'}
              </h3>
              <button 
                onClick={() => {
                  setIsFormOpen(false);
                  setEditingTeacher(null);
                }} 
                className="text-slate-400 hover:text-slate-600 font-bold p-1 text-sm"
              >
                ✕ Fechar
              </button>
            </div>

            <TeacherForm
              editingTeacher={editingTeacher}
              teachers={teachers}
              onSave={handleSaveTeacherData}
              onCancel={() => {
                setIsFormOpen(false);
                setEditingTeacher(null);
              }}
            />
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {deletingTeacherId && canManageTeachers && (() => {
        const teacherToDelete = teachers.find(t => t.id === deletingTeacherId);
        if (!teacherToDelete) return null;
        const selectNextTeacher = () => {
          const remaining = teachers.filter(t => t.id !== deletingTeacherId && t.status !== 'EXCLUIDO');
          setSelectedTeacherId(remaining.length > 0 ? remaining[0].id : null);
        };

        return (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 p-6 space-y-6">
              <div className="flex gap-3.5 items-start">
                <div className="p-2.5 bg-red-100 text-red-600 rounded-xl">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-title text-base font-black text-[#003e6e] uppercase tracking-wide">
                    Escolha o tipo de exclusão
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Selecione como deseja excluir o cadastro de <strong>{teacherToDelete.name}</strong>.
                  </p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2 text-xs text-amber-800">
                <p className="font-bold">Bloquear acesso / desativar</p>
                <p>Marca o professor como INATIVO e mantém os dados salvos para histórico e possível reativação. O professor não poderá fazer login nem retirar chaves.</p>
              </div>

              <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-2 text-xs text-red-700">
                <p className="font-bold">Excluir permanentemente</p>
                <p>Remove o cadastro, foto facial, token, e-mail, matrícula e dados biométricos do sistema. Essa ação não poderá ser desfeita e os mesmos dados poderão ser cadastrados novamente no futuro.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeletingTeacherId(null)}
                  className="px-4 py-2.5 bg-white border border-slate-250 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onSoftDeleteTeacher) {
                      onSoftDeleteTeacher(deletingTeacherId);
                      setSuccessMessage('Professor bloqueado com sucesso. Os dados foram mantidos para histórico.');
                      setTimeout(() => setSuccessMessage(null), 4000);
                    }
                    setDeletingTeacherId(null);
                  }}
                  className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm active:scale-95 duration-100"
                >
                  Bloquear acesso
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const confirmed = window.confirm('Tem certeza que deseja excluir permanentemente este cadastro? Essa ação não poderá ser desfeita.');
                    if (!confirmed) return;
                    if (onPermanentDeleteTeacher) {
                      onPermanentDeleteTeacher(deletingTeacherId);
                      setSuccessMessage('Professor excluído permanentemente com sucesso.');
                      setTimeout(() => setSuccessMessage(null), 4000);
                      selectNextTeacher();
                    }
                    setDeletingTeacherId(null);
                  }}
                  className="px-4 py-2.5 bg-[#df1d1d] hover:bg-red-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm active:scale-95 duration-100"
                >
                  Excluir permanente
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Toast Notification Banner */}
      {successMessage && (
        <div className="fixed bottom-6 right-6 bg-slate-900 border border-slate-800 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2 z-50 animate-slide-up">
          <ShieldCheck className="w-4 h-4 text-green-400 animate-pulse" />
          <span className="text-xs font-bold font-mono">{successMessage}</span>
        </div>
      )}

    </div>
  );
}
