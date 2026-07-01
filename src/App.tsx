import React, { useState, useEffect } from 'react';
import { Room, Teacher, KeyUsage, UserLog, LoggedUser, FacialRecognitionAttempt, EmailConfirmation } from './types';
import { INITIAL_ROOMS, INITIAL_TEACHERS, INITIAL_KEY_USAGES, INITIAL_LOGS, ROOMS_DATA_VERSION } from './mockData';
import { isDuplicateTeacherData, isValidSenacAccessCode, SENAC_ACCESS_CODE_MESSAGE } from './utils/teacherValidation';

import Authentication from './components/Authentication';
import KeyPickup from './components/KeyPickup';
import KeyReturn from './components/KeyReturn';
import ClassroomsList from './components/ClassroomsList';
import AdminDashboard from './components/AdminDashboard';
import FacialRecognition from './components/FacialRecognition';
import ManualIdentification from './components/ManualIdentification';
import EmailConfirmationModal from './components/EmailConfirmationModal';
import TeachersManager from './components/TeachersManager';

import { 
  DoorOpen, 
  Key, 
  History, 
  TrendingUp, 
  ShieldAlert, 
  LogOut, 
  CheckCircle, 
  Laptop, 
  Building, 
  Users, 
  Menu, 
  Smartphone, 
  Bell, 
  ShieldCheck, 
  GraduationCap,
  Camera,
  Smile
} from 'lucide-react';

export default function App() {
  // Load states from localStorage if available, otherwise fallback to standard initial values
  const [rooms, setRooms] = useState<Room[]>(() => {
    try {
      const storedVersion = localStorage.getItem('controle_chaves_rooms_version');
      const stored = localStorage.getItem('controle_chaves_rooms');

      // Atualiza automaticamente instalações antigas que ainda possuem as salas genéricas.
      if (storedVersion !== ROOMS_DATA_VERSION) {
        localStorage.setItem('controle_chaves_rooms_version', ROOMS_DATA_VERSION);
        localStorage.setItem('controle_chaves_rooms', JSON.stringify(INITIAL_ROOMS));
        return INITIAL_ROOMS;
      }

      return stored ? JSON.parse(stored) : INITIAL_ROOMS;
    } catch {
      return INITIAL_ROOMS;
    }
  });

  const [teachers, setTeachers] = useState<Teacher[]>(() => {
    try {
      const stored = localStorage.getItem('controle_chaves_teachers');
      return stored ? JSON.parse(stored) : INITIAL_TEACHERS;
    } catch {
      return INITIAL_TEACHERS;
    }
  });

  const [keyUsages, setKeyUsages] = useState<KeyUsage[]>(() => {
    try {
      const stored = localStorage.getItem('controle_chaves_key_usages');
      return stored ? JSON.parse(stored) : INITIAL_KEY_USAGES;
    } catch {
      return INITIAL_KEY_USAGES;
    }
  });

  const [logs, setLogs] = useState<UserLog[]>(() => {
    try {
      const stored = localStorage.getItem('controle_chaves_logs');
      return stored ? JSON.parse(stored) : INITIAL_LOGS;
    } catch {
      return INITIAL_LOGS;
    }
  });
  
  // Track facial recognition logs
  const [facialAttempts, setFacialAttempts] = useState<FacialRecognitionAttempt[]>(() => {
    try {
      const stored = localStorage.getItem('controle_chaves_facial_attempts');
      if (stored) return JSON.parse(stored);
    } catch {}
    
    return [];
  });

  // Automatically sync to localStorage on updates
  useEffect(() => {
    try {
      localStorage.setItem('controle_chaves_rooms', JSON.stringify(rooms));
    } catch (e) {
      console.warn('Erro ao salvar salas no localStorage:', e);
    }
  }, [rooms]);

  useEffect(() => {
    try {
      localStorage.setItem('controle_chaves_teachers', JSON.stringify(teachers));
    } catch (e) {
      console.warn('Erro ao salvar professores no localStorage:', e);
    }
  }, [teachers]);

  useEffect(() => {
    try {
      localStorage.setItem('controle_chaves_key_usages', JSON.stringify(keyUsages));
    } catch (e) {
      console.warn('Erro ao salvar retiradas no localStorage:', e);
    }
  }, [keyUsages]);

  useEffect(() => {
    try {
      localStorage.setItem('controle_chaves_logs', JSON.stringify(logs));
    } catch (e) {
      console.warn('Erro ao salvar logs no localStorage:', e);
    }
  }, [logs]);

  useEffect(() => {
    try {
      localStorage.setItem('controle_chaves_facial_attempts', JSON.stringify(facialAttempts));
    } catch (e) {
      console.warn('Erro ao salvar tentativas biométricas no localStorage:', e);
    }
  }, [facialAttempts]);

  // Track pending 2FA Email validation state
  const [pendingEmailConfirmation, setPendingEmailConfirmation] = useState<EmailConfirmation | null>(null);

  // Modal support verification codes cached for easy mock usage
  const [cachedExpectedCode, setCachedExpectedCode] = useState('');
  const [cachedTeacherForCode, setCachedTeacherForCode] = useState<Teacher | null>(null);
  const [cachedRoomCodeForCode, setCachedRoomCodeForCode] = useState('');
  const [cachedReasonForCode, setCachedReasonForCode] = useState('');
  const [cachedObsForCode, setCachedObsForCode] = useState('');

  // Portaria current screen submode if needed ('scanner' | 'manual-id')
  const [portariaMode, setPortariaMode] = useState<'scanner' | 'manual-id'>('scanner');
  
  // Track current logged user state (Default to standard logged administrative user for instant usability & testing!)
  const [currentUser, setCurrentUser] = useState<LoggedUser | null>(null);

  const [activeTab, setActiveTab] = useState<'home' | 'dashboard' | 'pickup' | 'return' | 'rooms' | 'facial-recognition' | 'teachers' | 'profile'>('home');
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  const isAdmin = currentUser?.role === 'ADMIN';
  const currentTeacherId = currentUser?.role === 'PROFESSOR' ? currentUser.id : undefined;

  const requireAdmin = () => {
    if (!isAdmin) {
      alert('Ação permitida somente para administrador.');
      return false;
    }
    return true;
  };

  // Garante compatibilidade com professores antigos e mantém o administrador padrão separado do cadastro de professores.
  useEffect(() => {
    try {
      localStorage.setItem('controle_chaves_admin_default', JSON.stringify({
        id: 'admin-default',
        nome: 'Administrador',
        email: 'admin@gmail.com',
        senha: 'Senac1234',
        role: 'ADMIN',
        status: 'ATIVO'
      }));
    } catch {}

    setTeachers((prev) => {
      let changed = false;
      const normalized = prev
        .filter((t) => t.email?.toLowerCase().trim() !== 'admin@gmail.com')
        .map((t) => {
          const next = {
            ...t,
            role: t.role || 'PROFESSOR',
            status: t.status || 'ATIVO',
          };
          if (next.role !== t.role || next.status !== t.status) changed = true;
          return next;
        });
      if (normalized.length !== prev.length) changed = true;
      return changed ? normalized : prev;
    });
  }, []);

  // Flow triggers
  const handleLogin = (user: LoggedUser) => {
    setCurrentUser(user);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveTab('home');
  };

  const goHome = () => {
    setCurrentUser(null);
    setActiveTab('home');
  };

  const openKeyControl = () => {
    setActiveTab('dashboard');
  };

  // 1. Pickup a key
  const handleAddKeyUsage = (newUsage: Omit<KeyUsage, 'id'>) => {
    const id = 'usage-' + Math.random().toString(36).substring(2, 9);
    const resolvedUsage: KeyUsage = { ...newUsage, id };
    
    // Check if room is available
    const targetRoom = rooms.find(r => r.code === newUsage.roomCode);
    const teacher = teachers.find(t => t.id === newUsage.teacherId);
    
    if (!targetRoom) return;

    // Save key usage
    setKeyUsages(prev => [resolvedUsage, ...prev]);

    // Set Room status to EM_USO
    setRooms(prevRooms => prevRooms.map(r => {
      if (r.code === newUsage.roomCode) {
        return { ...r, status: 'EM_USO' };
      }
      return r;
    }));

    // Generate real-time entry system log
    const now = new Date();
    const timestamp = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' - ' + now.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    
    const acStr = newUsage.hasAC ? 'com controle ar-condicionado' : '';
    const projStr = newUsage.hasProjector ? 'com controle de projetor' : '';
    const details = `Chave retirada por ${teacher?.name || 'Professor'}. Equipamentos: ${[acStr, projStr].filter(Boolean).join(' e ') || 'Nenhum'}. Obs: ${newUsage.obs || 'Nenhuma'}`;

    const newLog: UserLog = {
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      roomCode: newUsage.roomCode,
      teacherName: teacher?.name || 'Professor',
      timestamp,
      action: 'RETIRADA',
      details
    };

    setLogs(prevLogs => [newLog, ...prevLogs]);
  };

  // 2. Return a key
  const handleReturnKey = (usageId: string) => {
    const usage = keyUsages.find(k => k.id === usageId);
    if (!usage) return;

    // Reset Room status to DISPONIVEL
    setRooms(prevRooms => prevRooms.map(r => {
      if (r.code === usage.roomCode) {
        return { ...r, status: 'DISPONIVEL' };
      }
      return r;
    }));

    // Update key usage status to DEVOLVIDO
    setKeyUsages(prevUsages => prevUsages.map(k => {
      if (k.id === usageId) {
        return { ...k, status: 'DEVOLVIDO' };
      }
      return k;
    }));

    // Generate log entry for key return
    const now = new Date();
    const timestamp = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' - ' + now.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    const teacher = teachers.find(t => t.id === usage.teacherId);

    const newLog: UserLog = {
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      roomCode: usage.roomCode,
      teacherName: teacher?.name || 'Professor',
      timestamp,
      action: 'DEVOLUCAO',
      details: `Chave devolvida pelo professor na secretaria. Visto e arquivado.`
    };

    setLogs(prevLogs => [newLog, ...prevLogs]);
  };

  // 3. Add a new classroom
  const handleAddRoom = (newRoom: Room) => {
    if (!requireAdmin()) return;
    setRooms(prev => [newRoom, ...prev]);

    // Log the creation
    const now = new Date();
    const timestamp = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' - ' + now.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    
    const newLog: UserLog = {
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      roomCode: newRoom.code,
      teacherName: currentUser?.name || 'Administrador',
      timestamp,
      action: 'CRIACAO',
      details: `Novo ambiente ${newRoom.name} (${newRoom.type}) registrado no sistema.`
    };

    setLogs(prev => [newLog, ...prev]);
  };

  // 4. Update room status directly (e.g. set maintenance)
  const handleUpdateRoomStatus = (code: string, status: Room['status']) => {
    if (!requireAdmin()) return;
    setRooms(prevRooms => prevRooms.map(r => {
      if (r.code === code) {
        return { ...r, status };
      }
      return r;
    }));

    // Log the update
    const now = new Date();
    const timestamp = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' - ' + now.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    
    const newLog: UserLog = {
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      roomCode: code,
      teacherName: currentUser?.name || 'Secretaria',
      timestamp,
      action: status === 'INDISPONIVEL' ? 'MANUTENÇÃO' : 'ALTERACAO',
      details: `Status do ambiente alterado manualmente para ${status}.`
    };

    setLogs(prev => [newLog, ...prev]);
  };

  // 5. Biometric Facial Recognition Attempt Logger
  const handleRegisterFacialAttempt = (attempt: any) => {
    const id = attempt.id || 'att-' + Math.random().toString(36).substring(2, 9);
    const now = new Date();
    const timeStr = attempt.time || now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const dateStr = attempt.date || now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timestampStr = attempt.timestamp || `${timeStr} - ${now.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}`;

    const fullAttempt: FacialRecognitionAttempt = {
      ...attempt,
      id,
      timestamp: timestampStr,
      date: dateStr,
      time: timeStr
    };

    setFacialAttempts(prev => [fullAttempt, ...prev]);
  };

  // 6. Enroll/update a teacher's facial photo
  const handleEnrollFace = (teacherId: string, photoUrl: string) => {
    if (!requireAdmin()) return;
    setTeachers((prev) =>
      prev.map((t) => {
        if (t.id === teacherId) {
          return {
            ...t,
            hasFaceEnrollment: true,
            photoUrl,
            faceImageBase64: photoUrl,
          };
        }
        return t;
      })
    );
  };

  // 7. Add new teacher
  const handleAddTeacher = (newTeacher: Teacher) => {
    if (!requireAdmin()) return;
    if (!isValidSenacAccessCode(newTeacher.passwordOrAccessCode || '')) {
      alert(SENAC_ACCESS_CODE_MESSAGE);
      return;
    }

    if (isDuplicateTeacherData(teachers, newTeacher, newTeacher.id)) {
      alert('Já existe um professor ativo ou inativo com este e-mail, matrícula ou token.');
      return;
    }

    const teacherWithBase64 = {
      ...newTeacher,
      status: 'ATIVO',
      role: 'PROFESSOR',
      faceImageBase64: newTeacher.faceImageBase64 || newTeacher.photoUrl,
      hasFaceEnrollment: Boolean(newTeacher.faceImageBase64 || newTeacher.photoUrl || newTeacher.hasFaceEnrollment),
      createdAt: newTeacher.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deletedAt: newTeacher.status === 'INATIVO' ? new Date().toISOString() : undefined,
    };
    setTeachers((prev) => [teacherWithBase64, ...prev]);
  };

  // 7.1 Register a new professor account and make it immediately available in Gerenciar Professores
  const handleRegisterTeacherAccount = (newTeacher: Teacher): { success: boolean; message: string } => {
    if (!isAdmin) {
      return { success: false, message: 'Somente o administrador pode cadastrar professores.' };
    }
    if (!isValidSenacAccessCode(newTeacher.passwordOrAccessCode || '')) {
      return {
        success: false,
        message: SENAC_ACCESS_CODE_MESSAGE,
      };
    }

    if (isDuplicateTeacherData(teachers, newTeacher)) {
      return {
        success: false,
        message: 'Já existe um professor ativo ou inativo cadastrado com este e-mail, matrícula ou token.',
      };
    }

    const teacherToSave: Teacher = {
      ...newTeacher,
      status: 'ATIVO',
      role: 'PROFESSOR',
      faceImageBase64: newTeacher.faceImageBase64 || newTeacher.photoUrl,
      hasFaceEnrollment: Boolean(newTeacher.faceImageBase64 || newTeacher.photoUrl),
      createdAt: newTeacher.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setTeachers((prev) => [teacherToSave, ...prev]);
    return {
      success: true,
      message: 'Conta criada com sucesso. Professor cadastrado automaticamente em Gerenciar Professores.',
    };
  };

  // 8. Update teacher status
  const handleUpdateTeacherStatus = (teacherId: string, status: 'ATIVO' | 'INATIVO') => {
    if (!requireAdmin()) return;
    setTeachers((prev) =>
      prev.map((t) => {
        if (t.id === teacherId) {
          return {
            ...t,
            status,
            deletedAt: status === 'INATIVO' ? new Date().toISOString() : undefined,
            updatedAt: new Date().toISOString(),
          };
        }
        return t;
      })
    );
  };

  // 9. Update teacher general details
  const handleUpdateTeacher = (updated: Teacher) => {
    if (!requireAdmin()) return;
    if (!isValidSenacAccessCode(updated.passwordOrAccessCode || '')) {
      alert(SENAC_ACCESS_CODE_MESSAGE);
      return;
    }

    if (isDuplicateTeacherData(teachers, updated, updated.id)) {
      alert('Já existe outro professor ativo ou inativo com este e-mail, matrícula ou token.');
      return;
    }

    setTeachers((prev) =>
      prev.map((t) =>
        t.id === updated.id
          ? {
              ...t,
              ...updated,
              hasFaceEnrollment: Boolean(updated.faceImageBase64 || updated.photoUrl || updated.hasFaceEnrollment),
              deletedAt: updated.status === 'INATIVO' ? (updated.deletedAt || new Date().toISOString()) : undefined,
              updatedAt: new Date().toISOString()
            }
          : t
      )
    );
  };

  // 10. Temporarily deactivate a teacher, keeping data for history/reactivation
  const handleSoftDeleteTeacher = (teacherId: string) => {
    if (!requireAdmin()) return;
    setTeachers((prev) =>
      prev.map((t) =>
        t.id === teacherId
          ? {
              ...t,
              status: 'INATIVO',
              deletedAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
  };

  // 10.1 Permanently delete a teacher from every active validation store
  const handlePermanentDeleteTeacher = (teacherId: string) => {
    if (!requireAdmin()) return;
    const targetTeacher = teachers.find(t => t.id === teacherId);
    if (!targetTeacher) return;

    setTeachers((prev) => prev.filter((t) => t.id !== teacherId));

    // Keep historical key records, but anonymize the removed teacher identity.
    setKeyUsages((prevUsages) =>
      prevUsages.map((k) =>
        k.teacherId === teacherId
          ? {
              ...k,
              teacherId: 'cadastro-removido',
              teacherName: `${targetTeacher.name} — cadastro removido permanentemente`,
              updatedAt: new Date().toISOString(),
            }
          : k
      )
    );

    // Remove facial validation attempts so biometric/cadastro data is not retained.
    setFacialAttempts((prevAttempts) => prevAttempts.filter((a) => a.teacherId !== teacherId));

    // Clean any isolated legacy keys that may have existed in localStorage.
    try {
      [
        `faceData_${teacherId}`,
        `professor_${teacherId}`,
        `user_${teacherId}`,
        `teacher_${teacherId}`,
        `face_${teacherId}`,
      ].forEach((key) => localStorage.removeItem(key));
    } catch (error) {
      console.warn('Não foi possível limpar chaves legadas do localStorage:', error);
    }
  };

  // 10. Unified checkout committer for Biometric, 2FA, manual or bypass releases
  const handleCommitCheckout = (
    teacher: Teacher,
    roomCode: string,
    method: 'MANUAL' | 'RECONHECIMENTO_FACIAL' | 'EMAIL_CONFIRMADO' | 'LIBERACAO_RECEPCAO',
    options?: {
      confidence?: number;
      staffName?: string;
      reason?: string;
      obs?: string;
    }
  ) => {
    const usageId = 'usage-' + Math.random().toString(36).substring(2, 9);
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

    const newUsage: KeyUsage = {
      id: usageId,
      roomCode,
      roomId: roomCode,
      roomName: rooms.find(r => r.code === roomCode)?.name || 'Ambiente',
      teacherId: teacher.id,
      teacherName: teacher.name,
      pickupTime: timeStr,
      pickupDate: dateStr,
      date: dateStr,
      status: 'EM_USO',
      hasAC: false,
      hasProjector: false,
      obs: options?.obs || '',
      identificationMethod: method,
      recognitionConfidence: options?.confidence,
      confirmedByEmail: method === 'EMAIL_CONFIRMADO',
      responsibleStaff: options?.staffName,
      manualReason: options?.reason,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    // 1. Save usage
    setKeyUsages(prev => [newUsage, ...prev]);

    // 2. Set room to EM_USO
    setRooms(prevRooms => prevRooms.map(r => {
      if (r.code === roomCode) {
        return { ...r, status: 'EM_USO' };
      }
      return r;
    }));

    // 3. Create General system log
    let detailsText = '';
    if (method === 'RECONHECIMENTO_FACIAL') {
      detailsText = `Chave retirada por ${teacher.name} via Reconhecimento Facial (Confiança: ${(options?.confidence ? options.confidence*100 : 95).toFixed(0)}%).`;
    } else if (method === 'EMAIL_CONFIRMADO') {
      detailsText = `Chave retirada de forma contingencial por ${teacher.name} após Autenticação 2FA por Código de E-mail.`;
    } else if (method === 'LIBERACAO_RECEPCAO') {
      detailsText = `Atenção: Retirada de chave autorizada manualmente pelo operador ${options?.staffName} com a justificativa: ${options?.reason}.`;
    } else {
      detailsText = `Chave retirada por ${teacher.name} de forma manual.`;
    }

    const timestampStr = `${timeStr} - ${now.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}`;
    const newLog: UserLog = {
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      roomCode,
      teacherName: teacher.name,
      timestamp: timestampStr,
      action: 'RETIRADA',
      details: detailsText
    };

    setLogs(prev => [newLog, ...prev]);

    // Give a nice notice that fades in of success
    alert(`Acesso Liberado! Retirada registrada com sucesso:\n\nProfessor: ${teacher.name}\nSala: ${roomCode}\nMétodo: ${method.replace('_', ' ')}`);
    setPortariaMode('scanner'); // Reset portaria mode to camera
    setActiveTab('home');
  };

  return (
    <div className="app-shell min-h-screen bg-[#f6faff] flex flex-col md:flex-row antialiased font-sans text-[#141d23]">
      
      {/* Sidebar Navigation - DESKTOP */}
      <aside className="app-sidebar hidden md:flex flex-col h-full w-64 xl:w-72 fixed left-0 top-0 z-40 bg-white border-r border-[#c1c7d2]/70 shadow-xs py-5">
        <div className="px-6 mb-8 flex flex-col gap-5">
          {/* Institution Header and Logo */}
          <div className="flex items-center gap-3">
            <div className="bg-[#003e6e] text-white p-2.5 rounded-xl flex items-center justify-center">
              <Key className="w-5 h-5" />
            </div>
            <div className="sidebar-brand-text">
              <h1 className="font-title text-base font-extrabold text-[#003e6e] tracking-tight">Controle de Chaves</h1>
              <p className="text-[10px] text-[#727781] tracking-wider uppercase font-semibold">Modo Portaria</p>
            </div>
          </div>

          {/* Connected User Profile block */}
          {currentUser ? (
            <div className="sidebar-profile p-3 bg-[#f6faff] rounded-xl border border-[#c1c7d2]/30 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#005595] text-white flex items-center justify-center font-bold text-sm">
                {currentUser.name.substring(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <span className="block text-xs font-bold text-[#141d23] truncate">{currentUser.name}</span>
                <span className="block text-[10px] text-[#727781] truncate">{currentUser.email}</span>
              </div>
            </div>
          ) : (
            <div className="sidebar-profile p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs text-center">
              Modo Portaria ativo.<br/>
              <button onClick={() => setActiveTab('profile')} className="underline font-bold text-[#005595] mt-1">Acesso Administrativo</button>
            </div>
          )}
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 space-y-1 pr-4">
          <button
            onClick={() => { setActiveTab('home'); setShowMobileSidebar(false); }}
            className={`w-full flex items-center gap-3.5 px-6 py-3.5 font-semibold text-sm rounded-r-full transition-all cursor-pointer ${
              activeTab === 'home'
                ? 'bg-[#d2e4ff] text-[#003e6e] font-bold border-l-4 border-[#005595]'
                : 'text-[#414750] hover:bg-slate-50'
            }`}
          >
            <GraduationCap className="w-4.5 h-4.5" />
            <span>Início Portaria</span>
          </button>

          <button
            onClick={() => { setActiveTab('pickup'); setShowMobileSidebar(false); }}
            className={`w-full flex items-center gap-3.5 px-6 py-3.5 font-semibold text-sm rounded-r-full transition-all cursor-pointer ${
              activeTab === 'pickup'
                ? 'bg-[#d2e4ff] text-[#003e6e] font-bold border-l-4 border-[#005595]'
                : 'text-[#414750] hover:bg-slate-50'
            }`}
          >
            <DoorOpen className="w-4.5 h-4.5" />
            <span>Retirar Chaves</span>
          </button>

          <button
            onClick={() => { setActiveTab('return'); setShowMobileSidebar(false); }}
            className={`w-full flex items-center gap-3.5 px-6 py-3.5 font-semibold text-sm rounded-r-full transition-all cursor-pointer ${
              activeTab === 'return'
                ? 'bg-[#d2e4ff] text-[#003e6e] font-bold border-l-4 border-[#005595]'
                : 'text-[#414750] hover:bg-slate-50'
            }`}
          >
            <Key className="w-4.5 h-4.5" />
            <span>Devolução de Chaves</span>
          </button>

          <button
            onClick={() => { openKeyControl(); setShowMobileSidebar(false); }}
            className={`w-full flex items-center gap-3.5 px-6 py-3.5 font-semibold text-sm rounded-r-full transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-[#d2e4ff] text-[#003e6e] font-bold border-l-4 border-[#005595]'
                : 'text-[#414750] hover:bg-slate-50'
            }`}
          >
            <History className="w-4.5 h-4.5" />
            <span>Controle de Chaves</span>
          </button>

          <button
            onClick={() => { setActiveTab('rooms'); setShowMobileSidebar(false); }}
            className={`w-full flex items-center gap-3.5 px-6 py-3.5 font-semibold text-sm rounded-r-full transition-all cursor-pointer ${
              activeTab === 'rooms'
                ? 'bg-[#d2e4ff] text-[#003e6e] font-bold border-l-4 border-[#005595]'
                : 'text-[#414750] hover:bg-slate-50'
            }`}
          >
            <Building className="w-4.5 h-4.5" />
            <span>Gestão de Salas de Aula</span>
          </button>

          {/* NEW NAV TAB: Portaria Reconhecimento Facial */}
          {isAdmin && (
          <button
            onClick={() => { setActiveTab('facial-recognition'); setShowMobileSidebar(false); }}
            className={`w-full flex items-center gap-3.5 px-6 py-3.5 font-semibold text-sm rounded-r-full transition-all cursor-pointer ${
              activeTab === 'facial-recognition'
                ? 'bg-[#d2e4ff] text-[#003e6e] font-bold border-l-4 border-[#005595]'
                : 'text-[#414750] hover:bg-slate-50'
            }`}
          >
            <Camera className="w-4.5 h-4.5 text-[#005595]" />
            <span className="font-bold text-[#003e6e]">Reconhecimento Facial — Portaria</span>
          </button>
          )}

          {/* NEW NAV TAB: Gestão de Professores */}
          {isAdmin && (
          <button
            onClick={() => { setActiveTab('teachers'); setShowMobileSidebar(false); }}
            className={`w-full flex items-center gap-3.5 px-6 py-3.5 font-semibold text-sm rounded-r-full transition-all cursor-pointer ${
              activeTab === 'teachers'
                ? 'bg-[#d2e4ff] text-[#003e6e] font-bold border-l-4 border-[#005595]'
                : 'text-[#414750] hover:bg-slate-50'
            }`}
          >
            <Users className="w-4.5 h-4.5" />
            <span>Gerenciar Professores</span>
          </button>
          )}

          <button
            onClick={() => { setActiveTab('profile'); setShowMobileSidebar(false); }}
            className={`w-full flex items-center gap-3.5 px-6 py-3.5 font-semibold text-sm rounded-r-full transition-all cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[#d2e4ff] text-[#003e6e] font-bold border-l-4 border-[#005595]'
                : 'text-[#414750] hover:bg-slate-50'
            }`}
          >
            <Smile className="w-4.5 h-4.5 text-slate-500" />
            <span>Acesso Administrativo</span>
          </button>
        </nav>

        {/* Footer info lock */}
        <div className="sidebar-footer px-6 pt-4 border-t border-[#c1c7d2]/30 text-[11px] text-[#727781] space-y-1">
          <p>© 2026 Senac Centro</p>
          <p>Sistema SENAC</p>
        </div>
      </aside>

      {/* MOBILE HEADER BAR */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-[#c1c7d2]/50 sticky top-0 z-50 shadow-xs">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowMobileSidebar(!showMobileSidebar)}
            className="p-1.5 hover:bg-slate-50 rounded-lg text-[#005595] active:scale-95 duration-100"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div>
            <span className="font-title font-extrabold text-[#003e6e] text-sm block">Controle de Chaves</span>
            <span className="text-[9px] text-[#727781] uppercase font-bold tracking-wider block">Senac Centro</span>
          </div>
        </div>

        {/* Notification indicator */}
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse"></div>
          <span className="text-xs font-bold text-red-600 font-mono">Chave pendente</span>
        </div>
      </header>

      {/* MOBILE DRAWER OVERLAY */}
      {showMobileSidebar && (
        <div className="md:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex">
          <div className="bg-white w-72 h-full p-5 space-y-6 flex flex-col justify-between shadow-xl">
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-[#c1c7d2]/30">
                <span className="font-title font-extrabold text-[#003e6e]">Menu Principal</span>
                <button 
                  onClick={() => setShowMobileSidebar(false)}
                  className="p-1 text-slate-400 font-bold"
                >
                  ✕
                </button>
              </div>

              {currentUser && (
                <div className="p-3 bg-[#f6faff] rounded-xl border border-[#c1c7d2]/20 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#005595] text-white flex items-center justify-center font-bold text-xs">
                    {currentUser.name[0]}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#141d23] block truncate">{currentUser.name}</span>
                    <span className="text-[9px] text-[#727781] block truncate">{currentUser.email}</span>
                  </div>
                </div>
              )}

              {/* Mobile options */}
              <div className="space-y-1">
                <button
                  onClick={() => { setActiveTab('home'); setShowMobileSidebar(false); }}
                  className={`w-full text-left font-bold text-xs p-3 rounded-lg flex items-center gap-2 ${activeTab === 'home' ? 'bg-[#d2e4ff] text-[#003e6e]' : 'text-slate-700'}`}
                >
                  <GraduationCap className="w-4 h-4" /> Início
                </button>
                <button
                  onClick={() => { setActiveTab('pickup'); setShowMobileSidebar(false); }}
                  className={`w-full text-left font-bold text-xs p-3 rounded-lg flex items-center gap-2 ${activeTab === 'pickup' ? 'bg-[#d2e4ff] text-[#003e6e]' : 'text-slate-700'}`}
                >
                  <DoorOpen className="w-4 h-4" /> Retirar Chaves
                </button>
                <button
                  onClick={() => { setActiveTab('return'); setShowMobileSidebar(false); }}
                  className={`w-full text-left font-bold text-xs p-3 rounded-lg flex items-center gap-2 ${activeTab === 'return' ? 'bg-[#d2e4ff] text-[#003e6e]' : 'text-slate-700'}`}
                >
                  <Key className="w-4 h-4" /> Devolução de Chaves
                </button>
                <button
                  onClick={() => { openKeyControl(); setShowMobileSidebar(false); }}
                  className={`w-full text-left font-bold text-xs p-3 rounded-lg flex items-center gap-2 ${activeTab === 'dashboard' ? 'bg-[#d2e4ff] text-[#003e6e]' : 'text-slate-700'}`}
                >
                  <History className="w-4 h-4" /> Controle de Chaves
                </button>
                <button
                  onClick={() => { setActiveTab('rooms'); setShowMobileSidebar(false); }}
                  className={`w-full text-left font-bold text-xs p-3 rounded-lg flex items-center gap-2 ${activeTab === 'rooms' ? 'bg-[#d2e4ff] text-[#003e6e]' : 'text-slate-700'}`}
                >
                  <Building className="w-4 h-4" /> Consultar Salas
                </button>
                {isAdmin && (
                <button
                  onClick={() => { setActiveTab('teachers'); setShowMobileSidebar(false); }}
                  className={`w-full text-left font-bold text-xs p-3 rounded-lg flex items-center gap-2 ${activeTab === 'teachers' ? 'bg-[#d2e4ff] text-[#003e6e]' : 'text-slate-700'}`}
                >
                  <Users className="w-4 h-4" /> Gerenciar Professores
                </button>
                )}
                <button
                  onClick={() => { setActiveTab('profile'); setShowMobileSidebar(false); }}
                  className={`w-full text-left font-bold text-xs p-3 rounded-lg flex items-center gap-2 ${activeTab === 'profile' ? 'bg-[#d2e4ff] text-[#003e6e]' : 'text-slate-700'}`}
                >
                  <Smile className="w-4 h-4" /> Acesso Administrativo
                </button>
              </div>
            </div>

            <div className="text-[10px] text-slate-400 border-t border-[#c1c7d2]/20 pt-3">
              © 2026 Senac Centro • Ativos
            </div>
          </div>
          <div className="flex-1" onClick={() => setShowMobileSidebar(false)}></div>
        </div>
      )}

      {/* MAIN LAYOUT STAGE CONTENT CONTAINER */}
      <main className="app-main flex-1 md:ml-64 xl:ml-72 p-4 md:p-8 pb-24 md:pb-8 flex flex-col justify-start">
        
        {/* Senac Branded Topbar / Jumbotron */}
        <div className="app-topbar bg-white rounded-2xl border border-[#c1c7d2]/50 p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#fdc003]/5 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex items-center gap-4">
            {/* SENAC BRAND LOGO LINK MAPPED FROM HTML PREVIEW */}
            <div className="bg-white p-2 rounded-xl border border-[#c1c7d2]/30 inline-flex items-center justify-center">
              <img 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCRJxvHR8FhS2166MmY8otfiqnPZtVI_YMF885hBCThuYcOqk36mgvX_qbpNvQq94wxSmUuKN5lLJNr6Lyq8lU5ZZqOZu68_bwsNHuYxKR_q58FynjSNgAEATQeansL7hzzQXTL1oD7RVETibusc4sVZz-EUPO9lHSC-RApqi-0MO0rJALIGHpKpYi_4LIfAKOhy31S6WhWqsA9YktwKSJBGeE2w1nVQOqMU-qvNcvoGCfnprsBo6nMTlLduKUNs7DyDzABIgNdWYnB" 
                alt="Senac Fecomercio Sesc Logo" 
                className="h-10 md:h-12 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h2 className="font-title text-xl md:text-2xl font-black text-[#003e6e]">Controle de Chaves e Salas</h2>
              <p className="text-xs md:text-sm text-[#414750]">
                Modo portaria: professores retiram/devolvem chaves por token/matrícula ou reconhecimento facial. Login reservado ao administrador.
              </p>
            </div>
          </div>

          <div className="flex gap-1.5 md:self-center">
            {/* Display active state summary */}
            <div className="px-3.5 py-1.5 bg-[#f6faff] rounded-lg text-xs leading-none border border-[#c1c7d2]/20 text-[#005595] font-semibold">
              Data: <strong className="font-mono">{new Date().toLocaleDateString('pt-BR')}</strong>
            </div>
            <div className="px-3.5 py-1.5 bg-[#f6faff] rounded-lg text-xs leading-none border border-[#c1c7d2]/20 text-[#005595] font-semibold">
              Unidade: <strong className="font-mono">SENAC CENTRO</strong>
            </div>
          </div>
        </div>

        {/* TAB CORE ROUTING STAGE */}
        <div className="flex-1 animate-fade-in text-slate-800">
          {activeTab === 'home' && (
            <div className="max-w-6xl mx-auto space-y-6 tablet-home">
              <div className="tablet-hero bg-white border border-[#c1c7d2]/50 rounded-3xl p-7 md:p-10 shadow-sm text-center overflow-hidden relative">
                <div className="absolute -top-24 -right-20 w-72 h-72 bg-[#d2e4ff]/70 rounded-full blur-3xl pointer-events-none"></div>
                <div className="relative">
                  <div className="hero-icon w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-[#003e6e] text-white flex items-center justify-center mx-auto mb-5 shadow-lg">
                    <Key className="w-10 h-10 md:w-12 md:h-12" />
                  </div>
                  <p className="text-xs md:text-sm font-black uppercase tracking-[0.25em] text-[#005595] mb-2">Tela Inicial da Portaria</p>
                  <h3 className="font-title text-3xl md:text-5xl font-black text-[#003e6e] mb-3">Controle de Chaves SENAC</h3>
                  <p className="text-base md:text-lg text-slate-600 max-w-3xl mx-auto">
                    O professor chega na portaria e escolhe direto a ação desejada: retirar chave, devolver chave ou consultar salas.
                  </p>
                </div>
              </div>

              <div className="tablet-home-actions grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                <button onClick={() => setActiveTab('pickup')} className="tablet-action-card bg-[#003e6e] text-white rounded-3xl p-7 md:p-10 text-left shadow-md hover:bg-[#005595] active:scale-[0.99] transition-all min-h-[210px]">
                  <DoorOpen className="w-12 h-12 md:w-14 md:h-14 mb-5" />
                  <h4 className="font-title text-2xl md:text-4xl font-black">Retirar Chaves</h4>
                  <p className="text-sm md:text-lg text-blue-50 mt-3">Identificar professor por token/matrícula ou rosto e selecionar uma sala disponível.</p>
                </button>

                <button onClick={() => setActiveTab('return')} className="tablet-action-card bg-white border border-[#c1c7d2]/50 rounded-3xl p-7 md:p-10 text-left shadow-sm hover:shadow-md hover:border-[#005595] active:scale-[0.99] transition-all min-h-[210px]">
                  <Key className="w-12 h-12 md:w-14 md:h-14 text-[#005595] mb-5" />
                  <h4 className="font-title text-2xl md:text-4xl font-black text-[#003e6e]">Devolução de Chaves</h4>
                  <p className="text-sm md:text-lg text-slate-600 mt-3">Identificar professor e devolver somente as chaves retiradas por ele.</p>
                </button>

                <button onClick={() => setActiveTab('rooms')} className="tablet-action-card bg-white border border-[#c1c7d2]/50 rounded-3xl p-7 md:p-10 text-left shadow-sm hover:shadow-md hover:border-[#005595] active:scale-[0.99] transition-all min-h-[210px]">
                  <Building className="w-12 h-12 md:w-14 md:h-14 text-[#005595] mb-5" />
                  <h4 className="font-title text-2xl md:text-4xl font-black text-[#003e6e]">Gestão de Salas</h4>
                  <p className="text-sm md:text-lg text-slate-600 mt-3">Consultar salas disponíveis, ocupadas, bloqueadas ou em manutenção.</p>
                </button>
              </div>

            </div>
          )}

          {activeTab === 'dashboard' && (
            <AdminDashboard 
              rooms={rooms} 
              keyUsages={keyUsages} 
              logs={logs} 
              facialAttempts={facialAttempts}
              teachers={teachers}
            />
          )}

          {activeTab === 'pickup' && (
            <KeyPickup 
              rooms={rooms} 
              teachers={teachers} 
              onAddKeyUsage={handleAddKeyUsage} 
              onRegisterFacialAttempt={handleRegisterFacialAttempt}
              currentUser={currentUser}
              onFlowComplete={goHome}
            />
          )}

          {activeTab === 'return' && (
            <KeyReturn 
              keyUsages={keyUsages} 
              rooms={rooms} 
              teachers={teachers} 
              onReturnKey={handleReturnKey} 
              currentUser={currentUser}
              onFlowComplete={goHome}
            />
          )}

          {activeTab === 'rooms' && (
            <ClassroomsList 
              rooms={rooms} 
              onAddRoom={handleAddRoom} 
              onUpdateRoomStatus={handleUpdateRoomStatus} 
              currentUserRole={currentUser?.role || 'PROFESSOR'}
            />
          )}

          {activeTab === 'profile' && (
            <Authentication 
              onLogin={handleLogin} 
              currentUser={currentUser} 
              onLogout={handleLogout}
              teachers={teachers}
              onRegisterTeacherAccount={handleRegisterTeacherAccount}
            />
          )}

          {currentUser && isAdmin && activeTab === 'facial-recognition' && (
            <div className="space-y-6">
              {portariaMode === 'scanner' ? (
                <FacialRecognition
                  teachers={teachers}
                  rooms={rooms}
                  onSuccessfulVerification={(teacher, roomCode, method, conf) => {
                    handleCommitCheckout(teacher, roomCode, method, { confidence: conf });
                  }}
                  onInitiateManualId={() => setPortariaMode('manual-id')}
                  logAttempt={handleRegisterFacialAttempt}
                  staffUser={currentUser ? { name: currentUser.name, role: currentUser.role } : null}
                />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-white px-5 py-3 rounded-xl border border-[#c1c7d2]/40">
                    <span className="text-xs font-bold text-slate-500">Fluxo Contingencial de Portaria</span>
                    <button
                      onClick={() => setPortariaMode('scanner')}
                      className="text-xs font-bold text-[#005595] hover:underline"
                    >
                      ← Voltar para Câmeras de Reconhecimento
                    </button>
                  </div>

                  <ManualIdentification
                    teachers={teachers}
                    rooms={rooms}
                    onCancel={() => setPortariaMode('scanner')}
                    activeStaff={currentUser ? { name: currentUser.name, role: currentUser.role } : null}
                    onManualValidated={(teacher, roomCode, reason, obs) => {
                      const token = Math.floor(100000 + Math.random() * 900000).toString();
                      
                      setCachedExpectedCode(token);
                      setCachedTeacherForCode(teacher);
                      setCachedRoomCodeForCode(roomCode);
                      setCachedReasonForCode(reason);
                      setCachedObsForCode(obs);

                      setPendingEmailConfirmation({
                        id: 'conf-' + Math.random().toString(36).substring(2, 9),
                        teacherId: teacher.id,
                        teacherName: teacher.name,
                        email: teacher.email || 'professor@senac.edu.br',
                        roomCode,
                        roomName: rooms.find(r => r.code === roomCode)?.name || 'Ambiente',
                        code: token,
                        status: 'ENVIADO',
                        createdAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
                        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
                      });
                    }}
                    onStaffOverride={(teacher, roomCode, staffName, staffRole, reason, obs) => {
                      handleCommitCheckout(teacher, roomCode, 'LIBERACAO_RECEPCAO', { staffName, reason, obs });
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {currentUser && isAdmin && activeTab === 'teachers' && (
            <TeachersManager
              teachers={teachers}
              keyUsages={keyUsages}
              facialAttempts={facialAttempts}
              onEnrollFace={handleEnrollFace}
              onAddTeacher={handleAddTeacher}
              onUpdateTeacherStatus={handleUpdateTeacherStatus}
              onUpdateTeacher={handleUpdateTeacher}
              onSoftDeleteTeacher={handleSoftDeleteTeacher}
              onPermanentDeleteTeacher={handlePermanentDeleteTeacher}
              currentUserRole={currentUser?.role || 'PROFESSOR'}
            />
          )}

          {/* Core confirmation 2FA Email Modal Backdrop wrapper */}
          {pendingEmailConfirmation && (
            <EmailConfirmationModal
              email={pendingEmailConfirmation.email}
              teacherName={pendingEmailConfirmation.teacherName}
              roomCode={pendingEmailConfirmation.roomCode}
              expectedCode={cachedExpectedCode}
              onConfirm={() => {
                if (cachedTeacherForCode) {
                  handleCommitCheckout(cachedTeacherForCode, cachedRoomCodeForCode, 'EMAIL_CONFIRMADO', {
                    reason: cachedReasonForCode,
                    obs: cachedObsForCode
                  });
                }
                setPendingEmailConfirmation(null);
              }}
              onCancel={() => setPendingEmailConfirmation(null)}
              onResendCode={() => {
                const token = Math.floor(100000 + Math.random() * 900000).toString();
                setCachedExpectedCode(token);
                alert(`Um novo código de autenticação foi reenviado para ${pendingEmailConfirmation.email}:\n\nCódigo: ${token}`);
              }}
            />
          )}
        </div>
      </main>

      {/* BOTTOM NAVIGATION WRAPPER - TABLET/MOBILE */}
      <nav id="bottom-bar" className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-[#c1c7d2]/60 shadow-[0px_-4px_12px_rgba(0,0,0,0.05)] flex justify-around items-center h-16 pb-safe z-40">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center justify-center flex-1 py-1 ${activeTab === 'home' ? 'text-[#005595]' : 'text-[#727781]'}`}
        >
          <GraduationCap className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Início</span>
        </button>

        <button
          onClick={() => setActiveTab('pickup')}
          className={`flex flex-col items-center justify-center flex-1 py-1 ${activeTab === 'pickup' ? 'text-[#005595]' : 'text-[#727781]'}`}
        >
          <DoorOpen className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Retirar</span>
        </button>

        <button
          onClick={() => setActiveTab('return')}
          className={`flex flex-col items-center justify-center flex-1 py-1 ${activeTab === 'return' ? 'text-[#005595]' : 'text-[#727781]'}`}
        >
          <Key className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Devolver</span>
        </button>

        <button
          onClick={() => setActiveTab('rooms')}
          className={`flex flex-col items-center justify-center flex-1 py-1 ${activeTab === 'rooms' ? 'text-[#005595]' : 'text-[#727781]'}`}
        >
          <Building className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Salas</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center justify-center flex-1 py-1 ${activeTab === 'profile' ? 'text-[#005595]' : 'text-[#727781]'}`}
        >
          <ShieldCheck className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5">Admin</span>
        </button>
      </nav>

    </div>
  );
}
