import React, { useState } from 'react';
import { Room } from '../types';
import { 
  Building, 
  Search, 
  Plus, 
  HelpCircle, 
  Video, 
  Thermometer, 
  DoorOpen, 
  Info, 
  Edit, 
  Check, 
  Users, 
  AlertTriangle 
} from 'lucide-react';

interface ClassroomsListProps {
  rooms: Room[];
  onAddRoom: (room: Room) => void;
  onUpdateRoomStatus: (code: string, status: Room['status']) => void;
  currentUserRole?: 'ADMIN' | 'SECRETARIA' | 'PROFESSOR';
}

export default function ClassroomsList({ rooms, onAddRoom, onUpdateRoomStatus, currentUserRole }: ClassroomsListProps) {
  const canManageRooms = currentUserRole === 'ADMIN';
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('Todos');
  const [selectedStatus, setSelectedStatus] = useState('Todos');

  // New room modal form states
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('Sala multiuso');
  const [newNote, setNewNote] = useState('');
  const [newCapacity, setNewCapacity] = useState(30);
  const [newBlock, setNewBlock] = useState('Bloco A');
  const [newFloor, setNewFloor] = useState('1º Andar');
  const [newHasAC, setNewHasAC] = useState<'SIM' | 'NAO'>('SIM');
  const [newHasProj, setNewHasProj] = useState<'SIM' | 'NAO'>('SIM');

  // Room update states
  const [editingCode, setEditingCode] = useState<string | null>(null);

  // Get unique types from existing rooms
  const uniqueTypes = ['Todos', 'Auditório', 'Biblioteca', 'Inovação', 'Sala multiuso', 'Laboratório'];

  const filteredRooms = rooms.filter(room => {
    const matchesSearch = 
      room.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      room.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      room.note.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = selectedType === 'Todos' || room.type === selectedType;
    const matchesStatus = selectedStatus === 'Todos' || room.status === selectedStatus;

    return matchesSearch && matchesType && matchesStatus;
  });

  const handleCreateRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageRooms) {
      alert('Ação permitida somente para administrador.');
      return;
    }
    if (!newCode || !newName) {
      alert('Por favor, preencha o Código e Nome do Ambiente.');
      return;
    }

    if (rooms.some(r => r.code.toLowerCase() === newCode.toLowerCase())) {
      alert('Já existe um ambiente cadastrado com este Código!');
      return;
    }

    onAddRoom({
      code: newCode.toUpperCase(),
      name: newName,
      type: newType,
      note: newNote || 'Cadastro interno confirmado',
      capacity: Number(newCapacity),
      status: 'DISPONIVEL',
      block: newBlock,
      floor: newFloor,
      airConditionerControl: newHasAC,
      projectorControl: newHasProj
    });

    // Reset Form
    setNewCode('');
    setNewName('');
    setNewNote('');
    setNewCapacity(30);
    setShowAddModal(false);
  };

  return (
    <div id="classrooms-section" className="space-y-6">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-title text-2xl font-bold text-[#003e6e]">Gestão de Ambientes ({rooms.length})</h2>
          <p className="text-sm text-[#414750]">
            Monitore a disponibilidade e gerencie o acesso físico às salas de aula, laboratórios e auditórios.
          </p>
        </div>

        {/* Action Button */}
        {canManageRooms ? (
          <button
            onClick={() => setShowAddModal(true)}
            id="btn-trigger-add-room"
            className="flex items-center justify-center gap-2 bg-[#005595] hover:bg-[#003e6e] text-white font-bold py-2.5 px-4 rounded-xl text-sm transition-all shadow-sm shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Novo Ambiente</span>
          </button>
        ) : (
          <div className="text-xs font-bold text-[#005595] bg-[#ecf5fe] border border-[#d2e4ff] px-4 py-2.5 rounded-xl">
            Modo visualização: somente administradores podem alterar salas.
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#f6faff] p-4 rounded-xl border border-[#c1c7d2]/40 shadow-xs flex flex-col xl:flex-row gap-3 items-center">
        <div className="relative w-full xl:w-96">
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-[#727781]" />
          <input
            type="text"
            placeholder="Buscar por código, andar ou bloco..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-[#c1c7d2] rounded-lg text-sm text-[#141d23] focus:ring-2 focus:ring-[#003e6e] outline-none transition-all"
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full xl:w-auto">
          {/* Type Filters */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#414750]">
            <span>Categorias:</span>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-white border border-[#c1c7d2] rounded-lg text-xs py-1.5 px-3 focus:ring-1 focus:ring-[#003e6e]"
            >
              {uniqueTypes.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Status Filters */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#414750]">
            <span>Disponibilidade:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-white border border-[#c1c7d2] rounded-lg text-xs py-1.5 px-3 focus:ring-1 focus:ring-[#003e6e]"
            >
              <option value="Todos">Todos os Status</option>
              <option value="DISPONIVEL">Disponível</option>
              <option value="EM_USO">Em Uso</option>
              <option value="INDISPONIVEL">Indisponível</option>
            </select>
          </div>
        </div>

        <div className="xl:ml-auto text-xs text-[#727781] font-semibold">
          Exibindo {filteredRooms.length} de {rooms.length} registros
        </div>
      </div>

      {/* Grid listing items visually like the user mockup */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredRooms.map(room => {
          const typeColor = 
            room.type === 'Laboratório' ? 'text-purple-700 bg-purple-50' :
            room.type === 'Auditório' ? 'text-blue-700 bg-blue-50' :
            room.type === 'Biblioteca' ? 'text-amber-700 bg-amber-50' :
            room.type === 'Inovação' ? 'text-emerald-700 bg-emerald-50' :
            'text-[#005595] bg-[#ecf5fe]';

          return (
            <div
              key={room.code}
              className="group bg-white border border-[#c1c7d2]/50 hover:border-[#005595] rounded-xl p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                {/* Header card info */}
                <div className="flex justify-between items-start gap-1 pb-3 mb-3 border-b border-dashed border-[#c1c7d2]/30">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${typeColor}`}>
                    {room.type}
                  </span>

                  {/* Status Indicator */}
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    room.status === 'DISPONIVEL' ? 'bg-green-100 text-green-700' :
                    room.status === 'EM_USO' ? 'bg-yellow-100 text-[#6c5000]' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      room.status === 'DISPONIVEL' ? 'bg-green-600' :
                      room.status === 'EM_USO' ? 'bg-[#fdc003] animate-pulse' :
                      'bg-slate-400'
                    }`} />
                    {room.status === 'DISPONIVEL' ? 'DISPONÍVEL' : room.status === 'EM_USO' ? 'EM USO' : 'MANUTENÇÃO'}
                  </span>
                </div>

                {/* Code, Name & Block */}
                <h4 className="font-title text-base font-bold text-[#141d23] group-hover:text-[#005595] transition-colors">
                  {room.code} - {room.name}
                </h4>
                <p className="text-xs text-[#727781] mt-0.5">{room.block} • {room.floor}</p>

                {/* Note and metadata */}
                <div className="mt-3 text-xs text-[#414750] space-y-1.5 py-2.5 px-3 bg-[#f6faff] rounded-lg">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#727781]" />
                    {room.capacity ? <span>Lotação: <strong>{room.capacity} pessoas</strong></span> : <span>Lotação não informada</span>}
                  </div>
                  {room.note && (
                    <p className="text-[11px] italic text-[#414750] line-clamp-2 pt-1 border-t border-[#c1c7d2]/20">
                      "{room.note}"
                    </p>
                  )}
                </div>

                {/* Accessories Support Status */}
                <div className="flex gap-2 mt-3 text-[10px] font-bold">
                  <span className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded ${room.airConditionerControl === 'SIM' ? 'bg-blue-50 text-blue-800' : 'bg-slate-50 text-slate-400'}`}>
                    <Thermometer className="w-3 h-3" /> Ar-Cond: {room.airConditionerControl}
                  </span>
                  <span className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded ${room.projectorControl === 'SIM' ? 'bg-blue-50 text-blue-800' : 'bg-slate-50 text-slate-400'}`}>
                    <Video className="w-3 h-3" /> Proj: {room.projectorControl}
                  </span>
                </div>
              </div>

              {/* Card Actions */}
              {canManageRooms && (
              <>
              <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#c1c7d2]/20">
                <div className="flex gap-1.5">
                  <button
                    onClick={() => onUpdateRoomStatus(room.code, 'DISPONIVEL')}
                    className={`px-2 py-1 rounded text-[10px] font-bold ${room.status === 'DISPONIVEL' ? 'bg-green-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-[#414750]'}`}
                  >
                    Disponível
                  </button>
                  <button
                    onClick={() => onUpdateRoomStatus(room.code, 'INDISPONIVEL')}
                    className={`px-2 py-1 rounded text-[10px] font-bold ${room.status === 'INDISPONIVEL' ? 'bg-red-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-[#414750]'}`}
                  >
                    Manutenção
                  </button>
                </div>

                {editingCode === room.code ? (
                  <button
                    onClick={() => setEditingCode(null)}
                    className="p-1.5 bg-green-500 rounded-full text-white"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => setEditingCode(room.code)}
                    className="p-1.5 bg-slate-50 hover:bg-slate-100 rounded-full text-[#414750] transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Quick note update option inside editing mode */}
              {editingCode === room.code && (
                <div className="mt-2 pt-2 border-t border-[#c1c7d2]/10 space-y-1.5">
                  <input
                    type="text"
                    defaultValue={room.note}
                    onBlur={(e) => {
                      room.note = e.target.value;
                    }}
                    placeholder="Alterar observação..."
                    className="w-full text-xs p-1.5 border border-[#c1c7d2] rounded focus:ring-1 focus:ring-[#003e6e]"
                  />
                  <span className="text-[9px] text-[#727781] block">Pressione Enter ou clique fora para arquivar.</span>
                </div>
              )}
              </>
              )}
            </div>
          );
        })}

        {/* Empty list search */}
        {filteredRooms.length === 0 && (
          <div className="col-span-full py-12 text-center bg-slate-50 rounded-xl border-2 border-dashed border-[#c1c7d2]">
            <p className="text-sm text-[#414750] font-medium">Nenhum ambiente corresponde aos filtros informados.</p>
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedType('Todos');
                setSelectedStatus('Todos');
              }}
              className="text-xs text-[#005595] hover:underline mt-1 font-semibold"
            >
              Limpar Filtros de Busca
            </button>
          </div>
        )}
      </div>

      {/* Add New Room Backdrop Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-[#c1c7d2]/40 p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-[#c1c7d2]/20 pb-2">
              <h3 className="font-title text-lg font-bold text-[#003e6e] flex items-center gap-1.5">
                <Building className="w-5 h-5 text-[#005595]" />
                Cadastrar Novo Ambiente Acadêmico
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 text-base"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRoomSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Código do Ativo *</label>
                  <input
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="Ex: P1-SA-03, P2-CRIVI"
                    className="w-full p-2 border border-[#c1c7d2] rounded-lg focus:ring-1 focus:ring-[#003e6e]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Nome do Ambiente *</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex: Laboratório de Redes, Sala Multiuso"
                    className="w-full p-2 border border-[#c1c7d2] rounded-lg focus:ring-1 focus:ring-[#003e6e]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Tipo de Sala</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full p-2 border border-[#c1c7d2] rounded-lg"
                  >
                    <option value="Sala multiuso">Sala multiuso</option>
                    <option value="Laboratório">Laboratório</option>
                    <option value="Auditório">Auditório</option>
                    <option value="Biblioteca">Biblioteca</option>
                    <option value="Inovação">Inovação</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Lotação Máxima (Pessoas)</label>
                  <input
                    type="number"
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(Number(e.target.value))}
                    placeholder="40"
                    className="w-full p-2 border border-[#c1c7d2] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Bloco Físico</label>
                  <input
                    type="text"
                    value={newBlock}
                    onChange={(e) => setNewBlock(e.target.value)}
                    className="w-full p-2 border border-[#c1c7d2] rounded-lg"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Andar</label>
                  <input
                    type="text"
                    value={newFloor}
                    onChange={(e) => setNewFloor(e.target.value)}
                    className="w-full p-2 border border-[#c1c7d2] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-[#c1c7d2]/10">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Ar-Condicionado Disponível</label>
                  <select
                    value={newHasAC}
                    onChange={(e) => setNewHasAC(e.target.value as any)}
                    className="w-full p-1.5 border border-[#c1c7d2] rounded"
                  >
                    <option value="SIM">SIM (Possui Controle)</option>
                    <option value="NAO">NÃO</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#414750]">Projetor Disponível</label>
                  <select
                    value={newHasProj}
                    onChange={(e) => setNewHasProj(e.target.value as any)}
                    className="w-full p-1.5 border border-[#c1c7d2] rounded"
                  >
                    <option value="SIM">SIM (Possui Controle)</option>
                    <option value="NAO">NÃO</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#414750]">Observação / Observações Adicionais</label>
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Ex: Capacidade informada publicamente: 40 pessoas, cadastro interno a confirmar, etc."
                  rows={2}
                  className="w-full p-2 border border-[#c1c7d2] rounded-lg focus:ring-1 focus:ring-[#003e6e] resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-[#c1c7d2] hover:bg-slate-50 font-semibold rounded-lg text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#005595] hover:bg-[#003e6e] text-white font-bold rounded-lg text-xs"
                >
                  Confirmar Cadastro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
