import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  MessageSquarePlus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  AdminInternalNote,
  AdminNotificationRecord,
  AdminNotificationStatus,
  WikiUser,
} from '../../types/wiki';
import {
  addNotificationNote,
  deleteAdminNotification,
  subscribeToAdminNotifications,
  subscribeToNotificationNotes,
  updateAdminNotificationStatus,
} from '../../services/adminNotificationService';
import { clearPossibleSpamBannerFromArticle } from '../../services/botVerificationService';
import { getPage } from '../../services/wikiService';
import { ADMIN_COLLECTIONS_UPDATE_ID, SPAM_BOTS_UPDATE_ID } from '../../utils/spamAlert';
import { UpdateIdBadge } from '../UpdateIdBadge';

interface AdminNotificationsPanelProps {
  currentUser: WikiUser;
  onNavigate: (slug: string, options?: { view?: 'read' | 'edit' | 'history' | 'talk' }) => void;
}

const STATUS_LABELS: Record<AdminNotificationStatus, string> = {
  pendente: 'Pendente',
  em_analise: 'Em análise',
  resolvida: 'Resolvida',
  arquivada: 'Arquivada',
};

const SEVERITY_STYLES: Record<AdminNotificationRecord['severity'], string> = {
  critica: 'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
  alta: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800',
  media: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800',
  baixa: 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700',
};

export const AdminNotificationsPanel: React.FC<AdminNotificationsPanelProps> = ({
  currentUser,
  onNavigate,
}) => {
  const [items, setItems] = useState<AdminNotificationRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | AdminNotificationStatus>('all');
  const [notes, setNotes] = useState<AdminInternalNote[]>([]);
  const [newNote, setNewNote] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const unsub = subscribeToAdminNotifications(list => {
      setItems(list);
      setSelectedId(prev => prev || list[0]?.id || null);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setNotes([]);
      return;
    }
    const unsub = subscribeToNotificationNotes(selectedId, setNotes);
    return () => unsub();
  }, [selectedId]);

  const filtered = items.filter(i => statusFilter === 'all' || i.status === statusFilter);
  const selected = items.find(i => i.id === selectedId) || null;
  const pendingCount = items.filter(i => i.status === 'pendente').length;

  const handleStatusChange = async (notif: AdminNotificationRecord, status: AdminNotificationStatus) => {
    setBusy(true);
    setFeedback(null);
    try {
      await updateAdminNotificationStatus({
        notifId: notif.id,
        status,
        handledBy: currentUser.username,
      });
      setFeedback(`Status atualizado para "${STATUS_LABELS[status]}".`);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Erro ao atualizar notificação.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newNote.trim()) return;
    setBusy(true);
    try {
      await addNotificationNote({
        notifId: selected.id,
        content: newNote,
        author: currentUser.username,
        authorRole: currentUser.isBureaucrat ? 'Burocrata' : 'Administrador',
      });
      setNewNote('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao gravar nota interna.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearSpamBanner = async (notif: AdminNotificationRecord) => {
    if (!notif.pageSlug) return;
    setBusy(true);
    setFeedback(null);
    try {
      const page = await getPage(notif.pageSlug);
      if (!page) {
        setFeedback('Artigo não encontrado no banco de dados.');
        return;
      }
      await clearPossibleSpamBannerFromArticle({
        page,
        actingUser: currentUser,
        note: 'Liberado pela caixa de notificações da administração.',
      });
      await updateAdminNotificationStatus({
        notifId: notif.id,
        status: 'resolvida',
        handledBy: currentUser.username,
        resolutionNote: 'Predefinição {{Possível_spam}} removida após revisão.',
      });
      setFeedback(`Marcação de spam removida de "${page.title}".`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao liberar artigo.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!currentUser.isBureaucrat) return;
    setBusy(true);
    try {
      await deleteAdminNotification(id);
      if (selectedId === id) setSelectedId(null);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao excluir notificação.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-200 dark:border-gray-700 pb-3">
        <div>
          <h2 className="text-lg font-serif font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Bell className="w-5 h-5 text-red-600 dark:text-red-400" />
            Notificações da Administração e Burocrata
            {pendingCount > 0 && (
              <span className="text-xs font-sans font-semibold px-2 py-0.5 rounded-full bg-red-600 text-white">
                {pendingCount} pendente(s)
              </span>
            )}
          </h2>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Alertas automáticos de robôs anti-spam quando editores ignoram irregularidades, com subcoleção de notas internas de triagem (<code>admin_notifications/{'{id}'}/notes</code>).
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <UpdateIdBadge id={SPAM_BOTS_UPDATE_ID} />
          <UpdateIdBadge id={ADMIN_COLLECTIONS_UPDATE_ID} />
        </div>
      </div>

      {feedback && (
        <div className="p-2.5 rounded border border-blue-300 bg-blue-50 dark:bg-blue-950/40 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'pendente', 'em_analise', 'resolvida', 'arquivada'] as const).map(st => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
              statusFilter === st
                ? 'bg-[#0645ad] text-white border-[#0645ad]'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
          >
            {st === 'all' ? `Todas (${items.length})` : STATUS_LABELS[st]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Lista */}
        <div className="lg:col-span-5 space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded">
              Nenhuma notificação nesta visualização.
            </div>
          ) : (
            filtered.map(n => (
              <button
                key={n.id}
                type="button"
                onClick={() => setSelectedId(n.id)}
                className={`w-full text-left p-3 rounded border transition-colors cursor-pointer space-y-1 ${
                  selectedId === n.id
                    ? 'border-[#0645ad] bg-[#eaf3ff] dark:bg-blue-950/40'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 line-clamp-2">
                    {n.title}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${SEVERITY_STYLES[n.severity]}`}>
                    {n.severity}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                  <span>{STATUS_LABELS[n.status]} · {n.createdBy}</span>
                  <span>{new Date(n.createdAt).toLocaleString('pt-BR')}</span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Detalhes + Notas Internas */}
        <div className="lg:col-span-7 border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-900 p-4 space-y-4">
          {!selected ? (
            <div className="py-12 text-center text-xs text-gray-500">
              Selecione uma notificação para inspecionar e adicionar notas de triagem.
            </div>
          ) : (
            <>
              <div className="space-y-2 border-b border-gray-200 dark:border-gray-700 pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                    {selected.title}
                  </h3>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700">
                    {selected.updateId || SPAM_BOTS_UPDATE_ID}
                  </span>
                </div>
                <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {selected.message}
                </p>
                {selected.botNames && selected.botNames.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {selected.botNames.map(b => (
                      <span
                        key={b}
                        className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {selected.pageSlug && (
                    <button
                      type="button"
                      onClick={() => onNavigate(selected.pageSlug!, { view: 'read' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Abrir artigo
                    </button>
                  )}
                  {selected.pageSlug && selected.type === 'spam_ignored' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleClearSpamBanner(selected)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Remover alerta de spam
                    </button>
                  )}
                  {(['pendente', 'em_analise', 'resolvida', 'arquivada'] as AdminNotificationStatus[]).map(st => (
                    <button
                      key={st}
                      type="button"
                      disabled={busy || selected.status === st}
                      onClick={() => void handleStatusChange(selected, st)}
                      className={`px-2 py-1 text-[11px] rounded border cursor-pointer disabled:opacity-40 ${
                        selected.status === st
                          ? 'bg-gray-200 dark:bg-gray-700 font-semibold border-gray-400'
                          : 'border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {STATUS_LABELS[st]}
                    </button>
                  ))}
                  {currentUser.isBureaucrat && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(selected.id)}
                      className="ml-auto inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-red-300 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Excluir
                    </button>
                  )}
                </div>
              </div>

              {/* Subcoleção notes */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  Notas internas de triagem ({notes.length})
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {notes.length === 0 ? (
                    <p className="text-[11px] text-gray-500">Nenhuma nota interna registrada ainda.</p>
                  ) : (
                    notes.map(note => (
                      <div
                        key={note.id}
                        className="p-2 rounded bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 text-xs"
                      >
                        <div className="flex justify-between text-[10px] text-gray-500 mb-0.5">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">
                            {note.author} ({note.authorRole})
                          </span>
                          <span>{new Date(note.createdAt).toLocaleString('pt-BR')}</span>
                        </div>
                        <div className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{note.content}</div>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    type="text"
                    value={newNote}
                    onChange={e => setNewNote(e.target.value)}
                    placeholder="Adicionar nota interna restrita à administração..."
                    className="flex-1 px-2.5 py-1.5 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                  />
                  <button
                    type="submit"
                    disabled={busy || !newNote.trim()}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-[#0645ad] hover:bg-[#053586] text-white cursor-pointer disabled:opacity-50"
                  >
                    Salvar nota
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
