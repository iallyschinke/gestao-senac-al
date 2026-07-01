import React from 'react';
import { Teacher, FaceRecognitionResult } from '../types';
import { Check, Mail, Briefcase, Award, Zap, IdCard, AlertCircle, ArrowRight } from 'lucide-react';

interface TeacherRecognitionResultProps {
  teacher: Teacher;
  result: FaceRecognitionResult;
  onContinue: () => void;
  onCancel: () => void;
}

export default function TeacherRecognitionResult({
  teacher,
  result,
  onContinue,
  onCancel,
}: TeacherRecognitionResultProps) {
  const confidencePercent = result.confidence ? Math.round(result.confidence * 100) : 98;

  return (
    <div className="bg-white rounded-2xl border border-[#c1c7d2]/40 shadow-md p-6 max-w-xl mx-auto space-y-6 animate-fade-in" id="teacher-recognition-result-card">
      
      {/* Success Banner */}
      <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center text-green-700 shrink-0 shadow-2xs">
          <Check className="w-5 h-5 font-black animate-bounce" />
        </div>
        <div>
          <h4 className="text-xs font-black uppercase text-green-800 tracking-wider">
            Professor identificado com sucesso
          </h4>
          <p className="text-[11px] text-green-700 font-medium">
            Identidade confirmada. Agora escolha a chave que deseja retirar.
          </p>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-slate-50 border border-slate-200/60 p-4.5 rounded-2xl">
        
        {/* Photo Left */}
        <div className="md:col-span-4 flex justify-center">
          <div className="w-28 h-28 bg-slate-200 rounded-xl border border-slate-350 overflow-hidden relative shadow-inner">
            {teacher.photoUrl ? (
              <img
                src={teacher.photoUrl}
                alt={teacher.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl font-bold font-title text-slate-400 bg-slate-100">
                {teacher.name.charAt(0)}
              </div>
            )}
            <div className="absolute bottom-1 right-1 bg-[#005595] text-white text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
              {confidencePercent}% CONF
            </div>
          </div>
        </div>

        {/* Info Right */}
        <div className="md:col-span-8 space-y-2 text-slate-700 text-xs">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-[#005595] tracking-wide block">
              Nome Completo
            </span>
            <strong className="text-sm font-black text-slate-800 leading-tight block">
              {teacher.name}
            </strong>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-400 block">Matrícula</span>
              <span className="font-mono font-bold text-slate-700">{teacher.registration || 'S/M'}</span>
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-400 block">Departamento</span>
              <span className="font-bold text-slate-700">{teacher.department || 'Informática'}</span>
            </div>
          </div>

          <div className="space-y-0.5 pt-1 border-t border-slate-200/50">
            <span className="flex items-center gap-1.5 text-slate-600 font-medium">
              <Mail className="w-3.5 h-3.5 text-[#005595]" />
              {teacher.email || 'Não cadastrado'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-200/50">
            <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-2 py-0.5 rounded text-[9px] font-bold uppercase border border-green-200">
              ● ATIVO
            </span>
            <span className="inline-flex items-center gap-1 bg-[#ecf5fe] text-[#005595] px-2 py-0.5 rounded text-[9px] font-bold uppercase border border-[#d2e4ff]">
              Método: Facial
            </span>
          </div>
        </div>

      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 border border-[#c1c7d2] hover:bg-slate-50 font-bold rounded-xl text-xs transition-colors cursor-pointer text-center text-slate-605"
        >
          Não é você? Voltar
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="flex-3 py-3 bg-green-700 hover:bg-green-800 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
        >
          <span>Continuar para escolha da chave</span>
          <ArrowRight className="w-4 h-4 text-white" />
        </button>
      </div>

    </div>
  );
}
