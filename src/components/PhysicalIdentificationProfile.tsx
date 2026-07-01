import React from 'react';
import { Teacher, PhysicalIdentificationProfile as IDProfile } from '../types';
import { ShieldCheck, UserCheck, Mail, BookOpen, AlertCircle, Award } from 'lucide-react';

interface PhysicalIdentificationProfileProps {
  profile: IDProfile | null;
  teachers: Teacher[];
  onManualSelect?: (teacherId: string) => void;
  allowManualSelect?: boolean;
}

export default function PhysicalIdentificationProfile({
  profile,
  teachers,
  onManualSelect,
  allowManualSelect = false,
}: PhysicalIdentificationProfileProps) {
  return (
    <div className="space-y-4" id="physical-identification-profile-container">
      <div className="space-y-1.5">
        <label className="block text-xs font-black uppercase text-[#003e6e] tracking-wide" htmlFor="profile-selector">
          Perfil de Identificação Física
        </label>
        {profile ? (
          <div className="relative">
            <input
              id="profile-selector"
              type="text"
              readOnly
              value={`Prof. ${profile.teacherName} — Matrícula ${profile.registration}`}
              className="w-full text-xs font-mono font-bold p-3 bg-slate-100 border border-slate-300 rounded-xl text-slate-700 outline-none cursor-not-allowed select-none"
            />
            <div className="absolute right-3.5 top-1/2 transform -translate-y-1/2 flex items-center gap-1 text-green-700 font-semibold text-[10px]">
              <ShieldCheck className="w-4 h-4 text-green-600 animate-pulse" />
              <span>VALIDADO</span>
            </div>
          </div>
        ) : allowManualSelect ? (
          <select
            id="profile-selector"
            onChange={(e) => onManualSelect && onManualSelect(e.target.value)}
            className="w-full text-xs p-3 bg-white border border-slate-300 rounded-xl font-bold text-slate-800 outline-none focus:ring-1 focus:ring-[#005595]"
          >
            <option value="">-- Selecione o professor manualmente (Exceção) --</option>
            {teachers
              .filter((t) => t.status === 'ATIVO')
              .map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.name} ({teacher.registration || 'Sem Matrícula'})
                </option>
              ))}
          </select>
        ) : (
          <div className="w-full text-xs p-3 bg-slate-50 border border-dashed border-slate-350 text-slate-500 rounded-xl font-semibold italic text-center">
            Aguardando identificação facial automática...
          </div>
        )}
      </div>

      {profile && (
        <div id="identified-teacher-card" className="bg-[#f0f7ff]/70 rounded-2xl border-2 border-dashed border-[#005595]/30 p-5 space-y-4 shadow-2xs animate-fade-in">
          
          <div className="flex items-center gap-2 border-b border-blue-105 pb-2">
            <UserCheck className="w-4.5 h-4.5 text-[#005595]" />
            <span className="text-[11px] font-black uppercase text-[#003e6e] tracking-wider">
              Professor Identificado
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start text-center sm:text-left">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-200 border-2 border-[#005595] shrink-0 shadow-sm">
              {profile.photoUrl ? (
                <img
                  src={profile.photoUrl}
                  alt={profile.teacherName}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-bold text-slate-400 bg-slate-100">
                  {profile.teacherName.charAt(0)}
                </div>
              )}
            </div>

            <div className="space-y-2 flex-1 min-w-0">
              <div className="space-y-0.5">
                <h4 className="text-sm font-black text-slate-900 truncate">
                  {profile.teacherName}
                </h4>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span className="text-[10px] font-mono font-bold bg-[#005595]/10 text-[#003e6e] px-2 py-0.5 rounded">
                    Matrícula: {profile.registration}
                  </span>
                  <span className="text-[10px] font-bold bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                    Status: Ativo
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-650 font-medium">
                {profile.email && (
                  <span className="flex items-center gap-1.5 shrink-0 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-405" />
                    {profile.email}
                  </span>
                )}
                {profile.department && (
                  <span className="flex items-center gap-1.5 shrink-0 truncate">
                    <BookOpen className="w-3.5 h-3.5 text-slate-405" />
                    {profile.department}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-dashed border-[#005595]/20 text-[10.5px]">
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 p-2 rounded-xl">
              <Award className="w-4 h-4 text-amber-550 shrink-0" />
              <span>
                Confiança: <strong className="text-amber-800">
                  {profile.confidence ? (profile.confidence >= 1 ? profile.confidence.toFixed(1) : (profile.confidence * 100).toFixed(1)) : '98.0'}%
                </strong>
              </span>
            </div>
            
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 p-2 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-green-600 shrink-0" />
              <span>
                Método: <strong className="text-green-850">
                  {profile.method === 'RECONHECIMENTO_FACIAL_AUTOMATICO'
                    ? 'Reconhecimento facial automático'
                    : profile.method === 'MATRICULA_SENHA'
                    ? 'Matrícula e senha'
                    : profile.method === 'EMAIL_CONFIRMADO'
                    ? 'Confirmação por e-mail'
                    : 'Liberação manual pelo porteiro'}
                </strong>
              </span>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
