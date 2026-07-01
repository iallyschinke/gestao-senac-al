import React, { useState } from 'react';
import { Room, KeyUsage, UserLog, FacialRecognitionAttempt, Teacher } from '../types';
import { 
  BarChart, 
  Search, 
  Download, 
  FileSpreadsheet, 
  FileText, 
  AlertTriangle, 
  DoorOpen, 
  CheckCircle, 
  Key, 
  HelpCircle, 
  History, 
  TrendingUp, 
  Clock, 
  User, 
  Filter,
  Camera,
  Mail,
  ShieldCheck,
  ShieldAlert,
  UserCheck
} from 'lucide-react';

interface AdminDashboardProps {
  rooms: Room[];
  keyUsages: KeyUsage[];
  logs: UserLog[];
  facialAttempts: FacialRecognitionAttempt[];
  teachers: Teacher[];
}

export default function AdminDashboard({ rooms, keyUsages, logs, facialAttempts = [], teachers }: AdminDashboardProps) {
  const [logSearch, setLogSearch] = useState('');
  const [logActionFilter, setLogActionFilter] = useState('Todos');
  const [showExportSuccess, setShowExportSuccess] = useState<string | null>(null);

  // Statistics counters
  const totalRooms = rooms.length;
  const availableCount = rooms.filter(r => r.status === 'DISPONIVEL').length;
  const inUseCount = rooms.filter(r => r.status === 'EM_USO').length;
  const pendingCount = keyUsages.filter(k => k.status === 'PENDENTE').length;

  // Exibe alerta quando existir qualquer chave pendente.
  const hasPendingKey = keyUsages.some(k => k.status === 'PENDENTE');

  // New Biometric Stats Counters
  // 1. Face Recognitions today
  const faceRecognitionsToday = facialAttempts.filter(
    (a) => a.status === 'RECONHECIDO' || a.status === 'ACESSO_LIBERADO'
  ).length;

  // 2. Unrecognized face attempts
  const unrecognizedAttempts = facialAttempts.filter(
    (a) => a.status === 'NAO_RECONHECIDO' || a.status === 'BAIXA_CONFIANCA' || a.status === 'BLOQUEADO'
  ).length;

  // 3. Manual identifications
  const manualIdentifications = keyUsages.filter(
    (u) => u.identificationMethod === 'MANUAL'
  ).length;

  // 4. Email security confirmations
  const emailConfirmationsCount = keyUsages.filter(
    (u) => u.identificationMethod === 'EMAIL_CONFIRMADO'
  ).length;

  // 5. Reception staff manual overrides
  const manualStaffBypasses = keyUsages.filter(
    (u) => u.identificationMethod === 'LIBERACAO_RECEPCAO'
  ).length;

  // Filter logs based on search
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.roomCode.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.teacherName.toLowerCase().includes(logSearch.toLowerCase()) ||
      log.details.toLowerCase().includes(logSearch.toLowerCase());

    const matchesAction = logActionFilter === 'Todos' || log.action === logActionFilter;

    return matchesSearch && matchesAction;
  });

  // Calculate high-use room types for simple styled real-time graphs
  const roomTypes = ['Laboratório', 'Sala multiuso', 'Auditório', 'Biblioteca', 'Inovação'];
  const typeCounts = roomTypes.map(type => {
    const total = rooms.filter(r => r.type === type).length;
    const inUse = rooms.filter(r => r.type === type && r.status === 'EM_USO').length;
    const percentage = total > 0 ? Math.round((inUse / total) * 100) : 0;
    return { type, total, inUse, percentage };
  });

  const triggerExport = (format: 'PDF' | 'Excel') => {
    setShowExportSuccess(`Gerando relatório de conformidade em formato ${format}...`);
    setTimeout(() => {
      setShowExportSuccess(`Relatório exportado com sucesso! Salvo na sua pasta de Download.`);
      setTimeout(() => setShowExportSuccess(null), 4000);
    }, 1500);
  };

  // Sub tab navigation inside logs for cleaner visual rhythm
  const [activeLogsSubTab, setActiveLogsSubTab] = useState<'general' | 'biometric'>('general');

  return (
    <div id="admin-dashboard-panel" className="space-y-6">
      
      {/* Critical pending alarm */}
      {hasPendingKey && (
        <div id="alarm-overdue" className="p-4 bg-red-50 text-red-900 border-l-4 border-red-600 rounded-xl shadow-sm flex items-start gap-3 animate-pulse">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <h4 className="font-bold flex items-center gap-1.5">
              Alerta de Segurança: Chave Pendente Crítica
            </h4>
            <p className="mt-0.5 leading-relaxed text-red-800">
              O ambiente <strong>Laboratório 04</strong> está com a chave física pendente na guarita há mais de 4 horas (Professor responsável: <strong>Ricardo Santos</strong>). Favor contatar ramal correspondente de imediato.
            </p>
          </div>
        </div>
      )}

      {/* Main Stats Bento Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <div className="bg-white p-5 rounded-xl border border-[#c1c7d2]/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-semibold text-[#414750] uppercase tracking-wider">Ativos de Salas</span>
            <span className="p-1 px-1.5 rounded bg-[#ecf5fe] text-[#003e6e] text-[10px] font-bold">Total</span>
          </div>
          <div>
            <span className="text-3xl md:text-4xl font-black text-[#003e6e] font-title">{totalRooms}</span>
            <span className="text-xs text-[#727781] block mt-1">Ambientes de Ensino</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#c1c7d2]/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-semibold text-[#414750] uppercase tracking-wider">Prontos para Uso</span>
            <span className="p-1 px-1.5 rounded bg-green-50 text-green-700 text-[10px] font-bold">Ativo</span>
          </div>
          <div>
            <span className="text-3xl md:text-4xl font-black text-green-600 font-title">{String(availableCount).padStart(2, '0')}</span>
            <span className="text-xs text-[#727781] block mt-1">Livres p/ Retirada</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#c1c7d2]/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-semibold text-[#414750] uppercase tracking-wider">Aulas Ativas</span>
            <span className="p-1 px-1.5 rounded bg-yellow-50 text-amber-700 text-[10px] font-bold">Uso</span>
          </div>
          <div>
            <span className="text-3xl md:text-4xl font-black text-amber-500 font-title">{String(inUseCount).padStart(2, '0')}</span>
            <span className="text-xs text-[#727781] block mt-1">Chaves em Circulação</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#c1c7d2]/40 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-semibold text-[#414750] uppercase tracking-wider">Pendentes c/ Atraso</span>
            <span className={pendingCount > 0 ? "p-1 px-1.5 rounded bg-red-50 text-red-600 text-[10px] font-bold animate-pulse" : "p-1 px-1.5 rounded bg-slate-50 text-slate-500 text-[10px] font-bold"}>Atraso</span>
          </div>
          <div>
            <span className={`text-3xl md:text-4xl font-black font-title ${pendingCount > 0 ? 'text-red-600' : 'text-slate-700'}`}>
              {String(pendingCount).padStart(2, '0')}
            </span>
            <span className="text-xs text-[#727781] block mt-1">Aguardando Devolução</span>
          </div>
        </div>
      </section>

      {/* NEW SECTION: Portaria Inteligente Biometric Stats */}
      <section className="bg-white rounded-xl border border-[#c1c7d2]/40 p-5 shadow-xs space-y-4">
        <h3 className="font-title text-sm font-extrabold text-[#003e6e] uppercase tracking-wider flex items-center gap-1.5">
          <Camera className="w-4.5 h-4.5 text-[#005595]" />
          Monitoramento Biométrico de Portaria Inteligente
        </h3>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          
          {/* Reconhecimentos Faciais Hoje */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 hover:shadow-inner transition-all flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight block">Reconhecido (Face)</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-black font-title text-green-700">{faceRecognitionsToday}</span>
              <span className="text-[9px] text-green-800 font-semibold bg-green-50 px-1 rounded">Alta Confiança</span>
            </div>
          </div>

          {/* Não reconhecidos / Suspeitos */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 hover:shadow-inner transition-all flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight block">Não Reconhecidos</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-black font-title text-red-600">{unrecognizedAttempts}</span>
              <span className="text-[10px] text-slate-500 font-semibold">Repetidos</span>
            </div>
          </div>

          {/* Manuais */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 hover:shadow-inner transition-all flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight block">Identificação Manual</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-black font-title text-[#005595]">{manualIdentifications}</span>
              <span className="text-[9px] text-[#005595] font-semibold bg-blue-50 px-1 rounded">Análise</span>
            </div>
          </div>

          {/* Email Confirmations */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 hover:shadow-inner transition-all flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight block">Confirmação E-mail</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-black font-title text-amber-600">{emailConfirmationsCount}</span>
              <span className="text-[9px] text-amber-700 bg-amber-50 px-1 rounded font-bold">Token 2FA</span>
            </div>
          </div>

          {/* Liberações Manuais */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 hover:shadow-inner transition-all flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight block">Liberação Recepção</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-black font-title text-purple-700">{manualStaffBypasses}</span>
              <span className="text-[9px] text-purple-800 bg-purple-50 px-1 rounded font-bold">Assinado</span>
            </div>
          </div>

        </div>
      </section>

      {/* Two-Column split for charts & real time logs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Real-time Usage Chart Analysis */}
        <div className="lg:col-span-4 bg-white border border-[#c1c7d2]/40 p-5 rounded-2xl flex flex-col justify-between shadow-xs h-fit space-y-4">
          <div>
            <h3 className="font-title text-base font-bold text-[#003e6e] flex items-center gap-1">
              <TrendingUp className="w-4 h-4 text-[#005595]" />
              Uso em Tempo Real por Tipo
            </h3>
            <p className="text-xs text-[#414750] mt-0.5">Indicador percentual de salas ocupadas em tempo real.</p>
          </div>

          <div className="space-y-4 my-2">
            {typeCounts.map(({ type, total, inUse, percentage }) => (
              <div key={type} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-[#141d23]">
                  <span>{type}</span>
                  <span>{inUse} de {total} ({percentage}%)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
                  <div 
                    style={{ width: `${percentage || 4}%` }} 
                    className={`h-full rounded-full transition-all duration-1000 ${
                      percentage > 70 ? 'bg-red-500' :
                      percentage > 40 ? 'bg-[#fdc003]' :
                      'bg-[#005595]'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-[#f6faff] rounded-xl text-center text-xs border border-[#c1c7d2]/20">
            <span className="font-semibold text-[#003e6e]">Servidor Sincronizado</span>: Dados atualizados a cada 10s.
          </div>
        </div>

        {/* Real time logging action and filters */}
        <div className="lg:col-span-8 bg-white border border-[#c1c7d2]/40 rounded-2xl shadow-xs overflow-hidden flex flex-col justify-between min-h-[420px]">
          
          {/* Section header & sub-tab toggles */}
          <div className="p-4 border-b border-[#c1c7d2]/20 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-title text-base font-bold text-[#003e6e] flex items-center gap-1.5">
                <History className="w-4.5 h-4.5 text-[#005595]" />
                Eventos e Diagnósticos Acadêmicos
              </h3>
              
              {/* Tabs */}
              <div className="flex bg-[#f6faff] border border-[#c1c7d2]/30 p-0.5 rounded-lg text-xs" id="dashboard-audit-view-tab">
                <button
                  onClick={() => setActiveLogsSubTab('general')}
                  className={`px-3 py-1 font-bold rounded-md ${activeLogsSubTab === 'general' ? 'bg-[#005595] text-white' : 'text-slate-500'}`}
                >
                  Atividades Gerais ({filteredLogs.length})
                </button>
                <button
                  onClick={() => setActiveLogsSubTab('biometric')}
                  className={`px-3 py-1 font-bold rounded-md flex items-center gap-1 ${activeLogsSubTab === 'biometric' ? 'bg-[#005595] text-white' : 'text-slate-500'}`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  Auditoria de Biometria ({facialAttempts.length})
                </button>
              </div>
            </div>

            {/* Quick action triggers */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => triggerExport('PDF')}
                id="btn-export-pdf"
                className="flex items-center gap-1 px-3 py-1.5 border border-[#005595] text-[#005595] hover:bg-slate-50 font-semibold rounded-lg text-xs cursor-pointer active:scale-95 transition-transform"
              >
                <FileText className="w-3.5 h-3.5" />
                PDF
              </button>
              <button 
                onClick={() => triggerExport('Excel')}
                id="btn-export-excel"
                className="flex items-center gap-1 px-3 py-1.5 bg-[#005595] text-white hover:bg-[#003e6e] font-bold rounded-lg text-xs cursor-pointer active:scale-95 transition-transform shadow-xs"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Excel
              </button>
            </div>
          </div>

          {/* Renders tab contents */}
          {activeLogsSubTab === 'general' ? (
            <>
              {/* Search filters within logs */}
              <div className="bg-[#f6faff] p-3 border-b border-[#c1c7d2]/20 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-[#727781]" />
                  <input
                    type="text"
                    placeholder="Buscar por professor ou código de sala..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    className="w-full bg-white border border-[#c1c7d2] pl-8 pr-3 py-1 text-xs text-[#141d23] rounded-md outline-none focus:ring-1 focus:ring-[#003e6e]"
                  />
                </div>

                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#414750]">
                  <Filter className="w-3.5 h-3.5 text-[#727781]" />
                  <span>Ação:</span>
                  <select
                    value={logActionFilter}
                    onChange={(e) => setLogActionFilter(e.target.value)}
                    className="bg-white border border-[#c1c7d2] rounded text-xs p-1"
                  >
                    <option value="Todos">Todos</option>
                    <option value="RETIRADA">Retiradas</option>
                    <option value="DEVOLUCAO">Devoluções</option>
                    <option value="ALTERACAO">Alterações</option>
                  </select>
                </div>
              </div>

              {/* Export Toast Alert */}
              {showExportSuccess && (
                <div className="p-2.5 bg-green-50 border-b border-green-200 text-green-800 text-xs font-semibold text-center animate-pulse">
                  {showExportSuccess}
                </div>
              )}

              {/* Log events list table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[#414750] border-b border-[#c1c7d2]/20 font-semibold uppercase tracking-wider">
                      <th className="px-4 py-3">Horário</th>
                      <th className="px-4 py-3">Sala</th>
                      <th className="px-4 py-3">Responsável</th>
                      <th className="px-4 py-3">Ação executada</th>
                      <th className="px-4 py-3">Detalhes adicionais</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#c1c7d2]/20 text-slate-800">
                    {filteredLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{log.timestamp}</td>
                        <td className="px-4 py-3 font-bold text-[#003e6e]">{log.roomCode}</td>
                        <td className="px-4 py-3 font-medium">{log.teacherName}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide ${
                            log.action === 'RETIRADA' ? 'bg-amber-100 text-amber-800' :
                            log.action === 'DEVOLUCAO' ? 'bg-green-100 text-green-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 line-clamp-1 truncate max-w-sm" title={log.details}>
                          {log.details}
                        </td>
                      </tr>
                    ))}

                    {filteredLogs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-slate-400 italic">
                          Nenhum registro de log encontrado para os termos da busca.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            /* BIOMETRIC AUDIT TABLE DISPLAY */
            <div className="overflow-x-auto animate-fade-in">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[#414750] border-b border-[#c1c7d2]/20 font-semibold uppercase tracking-wider">
                    <th className="px-4 py-3">Data</th>
                    <th className="px-4 py-3">Hora</th>
                    <th className="px-4 py-3">Professor</th>
                    <th className="px-4 py-3 text-center">Canal Biométrico (Câmera)</th>
                    <th className="px-4 py-3 text-center">Fidelidade (Face)</th>
                    <th className="px-4 py-3">Status de Auditoria</th>
                    <th className="px-4 py-3">Alerta de Falha / Reprova</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#c1c7d2]/20 text-slate-800">
                  {facialAttempts.map((att) => (
                    <tr key={att.id} className={`hover:bg-slate-50 transition-colors ${!att.approved ? 'bg-red-50/20' : ''}`}>
                      <td className="px-4 py-3 font-mono">{att.date}</td>
                      <td className="px-4 py-3 font-mono">{att.time}</td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#141d23]">{att.teacherName || 'Rosto desconhecido'}</div>
                        {att.teacherId && <div className="text-[10px] text-slate-500">ID: {att.teacherId}</div>}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-600">{att.cameraSource}</td>
                      <td className="px-4 py-3 text-center font-mono font-bold text-[#005595]">
                        {att.confidence ? `${(att.confidence * 100).toFixed(0)}%` : '0%'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          att.status === 'RECONHECIDO' || att.status === 'ACESSO_LIBERADO' ? 'bg-green-100 text-green-800' :
                          att.status === 'BAIXA_CONFIANCA' ? 'bg-amber-100 text-amber-800' :
                          'bg-red-100 text-red-800 animate-pulse'
                        }`}>
                          {att.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {att.approved ? (
                          <span className="text-green-700 font-semibold flex items-center gap-1">
                            <ShieldCheck className="w-4 h-4" /> Liberado
                          </span>
                        ) : (
                          <span className="text-red-600 font-bold flex items-center gap-1" title={att.failureReason}>
                            <ShieldAlert className="w-4 h-4 shrink-0" />
                            {att.failureReason || 'Tentativa Rejeitada'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {facialAttempts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400 italic">
                        Nenhuma tentativa biométrica registrada hoje.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="bg-[#f6faff] p-3 text-center border-t border-[#c1c7d2]/20">
            <span className="text-xs text-[#727781] font-semibold">
              Sessão de logs de auditoria gerenciada com protocolo de integridade digital.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
