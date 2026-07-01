import React, { useState } from 'react';
import { Teacher, PhysicalIdentificationProfile as IDProfile, FaceRecognitionResult, IdentificationMethod } from '../types';
import AutoFaceRecognition from './AutoFaceRecognition';
import PhysicalIdentificationProfile from './PhysicalIdentificationProfile';
import AlternativeValidation from './AlternativeValidation';
import { ShieldCheck, ArrowRight, RefreshCw, AlertTriangle, KeyRound, CheckCircle2 } from 'lucide-react';

interface PickupValidationProps {
  teachers: Teacher[];
  onValidationSuccess: (result: {
    teacher: Teacher;
    method: IdentificationMethod;
    confidence?: number;
    staffName?: string;
    justification?: string;
  }) => void;
  onCancel: () => void;
  onRegisterAttempt: (attempt: any) => void;
}

export default function PickupValidation({
  teachers,
  onValidationSuccess,
  onCancel,
  onRegisterAttempt,
}: PickupValidationProps) {
  const [selectedProfile, setSelectedProfile] = useState<IDProfile | null>(null);
  const [showAlternative, setShowAlternative] = useState(false);
  const [validationSuccessMessage, setValidationSuccessMessage] = useState('');

  // When facial recognition finds a teacher
  const handleFacialRecognized = (result: FaceRecognitionResult, teacher: Teacher) => {
    const profileObj: IDProfile = {
      teacherId: result.teacherId || teacher.id,
      teacherName: result.teacherName || teacher.name,
      registration: result.teacherRegistration || teacher.registration || 'S/M',
      email: result.teacherEmail || teacher.email,
      department: result.teacherDepartment || teacher.department,
      photoUrl: result.teacherPhotoUrl || teacher.photoUrl || '',
      method: 'RECONHECIMENTO_FACIAL',
      confidence: result.confidence || 0,
      validatedAt: new Date().toISOString(),
    };

    setSelectedProfile(profileObj);
    setValidationSuccessMessage('Professor identificado automaticamente com sucesso. Perfil de Identificação Física preenchido.');
  };

  // When alternative overrides find a teacher
  const handleAlternativeSuccess = (result: {
    teacher: Teacher;
    method: IdentificationMethod;
    confidence?: number;
    staffName?: string;
    justification?: string;
  }) => {
    const profileObj: IDProfile = {
      teacherId: result.teacher.id,
      teacherName: result.teacher.name,
      registration: result.teacher.registration || 'S/M',
      email: result.teacher.email,
      department: result.teacher.department,
      photoUrl: result.teacher.photoUrl || '',
      method: result.method,
      confidence: result.confidence || 1.0,
      validatedAt: new Date().toISOString(),
    };

    setSelectedProfile(profileObj);
    setShowAlternative(false);

    // Set custom success notification message matching requested labels
    if (result.method === 'MATRICULA_SENHA') {
      setValidationSuccessMessage('Identidade confirmada por matrícula e senha.');
    } else if (result.method === 'EMAIL_CONFIRMADO') {
      setValidationSuccessMessage('Código enviado para o e-mail cadastrado. Confirmação digital concluída com sucesso!');
    } else {
      setValidationSuccessMessage('Identidade de professor confirmada por validação eletrônica.');
    }

    // Capture diagnostic attempts for logs
    onRegisterAttempt({
      id: 'fa-' + Math.random().toString(36).substring(2, 9),
      teacherId: result.teacher.id,
      teacherName: result.teacher.name,
      timestamp: new Date().toISOString(),
      date: new Date().toLocaleDateString('pt-BR'),
      time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      status: 'ACESSO_LIBERADO',
      confidence: result.confidence || 1.0,
      cameraSource: 'Validação Alternativa',
      approved: true,
    });
  };

  const handleReset = () => {
    setSelectedProfile(null);
    setShowAlternative(false);
    setValidationSuccessMessage('');
  };

  const handleProceed = () => {
    if (!selectedProfile) return;
    const teacher = teachers.find((t) => t.id === selectedProfile.teacherId);
    if (teacher) {
      onValidationSuccess({
        teacher,
        method: selectedProfile.method,
        confidence: selectedProfile.confidence,
      });
    }
  };

  return (
    <div className="space-y-6" id="pickup-validation-stage">
      
      {/* SUCCESS DISPLAY SUMMARY ONCE AUTHENTICATED */}
      {selectedProfile ? (
        <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-sm animate-fade-in" id="validation-completed-pane">
          
          <div className="text-center space-y-3">
            <div className="w-16 h-16 bg-green-50 border-2 border-green-200 text-green-700 rounded-full flex items-center justify-center mx-auto shadow-xs animate-scale-up">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            
            <div className="space-y-1">
              <h3 className="font-title text-base sm:text-lg font-black text-green-800 uppercase tracking-wide">
                Identidade Confirmada!
              </h3>
              <p className="text-xs text-green-700 font-bold bg-green-100/50 p-2.5 rounded-xl border border-green-200/50">
                {validationSuccessMessage}
              </p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50">
            <PhysicalIdentificationProfile
              profile={selectedProfile}
              teachers={teachers}
              allowManualSelect={false}
            />
          </div>

          <div className="flex gap-2 justify-center pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-3 bg-white border border-slate-205 text-slate-600 hover:text-slate-800 hover:bg-slate-50 text-xs font-black rounded-xl cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              Reiniciar Validação
            </button>
            <button
              type="button"
              onClick={handleProceed}
              className="px-6 py-3 bg-[#005595] hover:bg-[#003e6e] text-white text-xs font-black rounded-xl shadow-md cursor-pointer flex items-center gap-1.5 active:scale-95 duration-100"
            >
              Confirmar e Escolher Sala
              <ArrowRight className="w-4.5 h-4.5" />
            </button>
          </div>

        </div>
      ) : showAlternative ? (
        // ALTERNATIVE METHODS SUB-VIEW
        <div className="animate-fade-in">
          <AlternativeValidation
            teachers={teachers}
            onValidationSuccess={handleAlternativeSuccess}
            onCancel={() => setShowAlternative(false)}
          />
        </div>
      ) : (
        // AUTOMATIC SCANNING STAGE
        <div className="space-y-6">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4.5">
            <PhysicalIdentificationProfile
              profile={null}
              teachers={teachers}
              allowManualSelect={false}
            />
          </div>
          
          <AutoFaceRecognition
            teachers={teachers}
            onRecognized={handleFacialRecognized}
            onClear={() => {}}
            onAlternativeValidation={() => setShowAlternative(true)}
            onRegisterAttempt={onRegisterAttempt}
          />
        </div>
      )}

    </div>
  );
}
