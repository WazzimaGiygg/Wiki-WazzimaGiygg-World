import React, { useEffect, useState } from 'react';
import {
  Camera,
  FileLock2,
  FolderLock,
  ListChecks,
  Paperclip,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  AdminDossierAttachment,
  AdminDossierCategory,
  AdminDossierEntry,
  AdminDossierRecord,
  AdminInternalPolicyRecord,
  AdminInternalPolicyRevision,
  AdminInternalPolicyScope,
  AdminModerationQueueItem,
  AdminSystemSnapshotRecord,
  WikiUser,
} from '../../types/wiki';
import {
  addDossierAttachment,
  addDossierEntry,
  captureSystemSnapshot,
  createAdminDossier,
  createInternalPolicy,
  deleteSystemSnapshot,
  subscribeToAdminDossiers,
  subscribeToDossierAttachments,
  subscribeToDossierEntries,
  subscribeToInternalPolicies,
  subscribeToPolicyRevisions,
  subscribeToSystemSnapshots,
  updateAdminDossierStatus,
  updateInternalPolicyWithRevision,
} from '../../services/adminVaultService';
import {
  subscribeToModerationQueue,
  updateModerationQueueItem,
} from '../../services/adminNotificationService';
import { ADMIN_COLLECTIONS_UPDATE_ID } from '../../utils/spamAlert';
import { UpdateIdBadge } from '../UpdateIdBadge';

interface AdminVaultPanelProps {
  currentUser: WikiUser;
}

type VaultTab = 'dossiers' | 'queue' | 'policies' | 'snapshots';

export const AdminVaultPanel: React.FC<AdminVaultPanelProps> = ({ currentUser }) => {
  const [tab, setTab] = useState<VaultTab>('dossiers');
  const [dossiers, setDossiers] = useState<AdminDossierRecord[]>([]);
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(null);
  const [entries, setEntries] = useState<AdminDossierEntry[]>([]);
  const [attachments, setAttachments] = useState<AdminDossierAttachment[]>([]);

  const [queueItems, setQueueItems] = useState<AdminModerationQueueItem[]>([]);
  const [policies, setPolicies] = useState<AdminInternalPolicyRecord[]>([]);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);
  const [policyRevs, setPolicyRevs] = useState<AdminInternalPolicyRevision[]>([]);
  const [snapshots, setSnapshots] = useState<AdminSystemSnapshotRecord[]>([]);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Forms
  const [dosTitle, setDosTitle] = useState('');
  const [dosCat, setDosCat] = useState<AdminDossierCategory>('investigacao');
  const [dosSummary, setDosSummary] = useState('');
  const [entryText, setEntryText] = useState('');
  const [attachLabel, setAttachLabel] = useState('');
  const [attachRef, setAttachRef] = useState('');

  const [polTitle, setPolTitle] = useState('');
  const [polScope, setPolScope] = useState<AdminInternalPolicyScope>('moderacao');
  const [polContent, setPolContent] = useState('');
  const [polEditContent, setPolEditContent] = useState('');
  const [polChangeSummary, setPolChangeSummary] = useState('');

  const [snapLabel, setSnapLabel] = useState('');
  const [snapSummary, setSnapSummary] = useState('');

  useEffect(() => {
    const u1 = subscribeToAdminDossiers(list => {
      setDossiers(list);
      setSelectedDossierId(prev => prev || list[0]?.id || null);
    });
    const u2 = subscribeToModerationQueue(setQueueItems);
    const u3 = subscribeToInternalPolicies(list => {
      setPolicies(list);
      setSelectedPolicyId(prev => prev || list[0]?.id || null);
    });
    const u4 = currentUser.isBureaucrat ? subscribeToSystemSnapshots(setSnapshots) : () => {};
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [currentUser.isBureaucrat]);

  useEffect(() => {
    if (!selectedDossierId) {
      setEntries([]);
      setAttachments([]);
      return;
    }
    const u1 = subscribeToDossierEntries(selectedDossierId, setEntries);
    const u2 = subscribeToDossierAttachments(selectedDossierId, setAttachments);
    return () => {
      u1();
      u2();
    };
  }, [selectedDossierId]);

  useEffect(() => {
    if (!selectedPolicyId) {
      setPolicyRevs([]);
      return;
    }
    const pol = policies.find(p => p.id === selectedPolicyId);
    if (pol) setPolEditContent(pol.content);
    const unsub = subscribeToPolicyRevisions(selectedPolicyId, setPolicyRevs);
    return () => unsub();
  }, [selectedPolicyId, policies]);

  const selectedDossier = dossiers.find(d => d.id === selectedDossierId) || null;
  const selectedPolicy = policies.find(p => p.id === selectedPolicyId) || null;

  const handleCreateDossier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosTitle.trim() || !dosSummary.trim()) return;
    setBusy(true);
    try {
      const id = await createAdminDossier({
        title: dosTitle,
        category: dosCat,
        status: 'ativo',
        summary: dosSummary,
        author: currentUser.username,
      });
      setSelectedDossierId(id);
      setDosTitle('');
      setDosSummary('');
      setFeedback('Dossiê criado com sucesso em admin_dossiers.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao criar dossiê.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDossier || !entryText.trim()) return;
    setBusy(true);
    try {
      await addDossierEntry({
        dossierId: selectedDossier.id,
        entryType: 'nota',
        content: entryText,
        author: currentUser.username,
        authorRole: currentUser.isBureaucrat ? 'Burocrata' : 'Administrador',
      });
      setEntryText('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao gravar registro.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddAttachment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDossier || !attachLabel.trim() || !attachRef.trim()) return;
    setBusy(true);
    try {
      await addDossierAttachment({
        dossierId: selectedDossier.id,
        label: attachLabel,
        referenceType: /^https?:\/\//i.test(attachRef.trim()) ? 'link_externo' : 'pagina_wiki',
        referenceValue: attachRef,
        addedBy: currentUser.username,
      });
      setAttachLabel('');
      setAttachRef('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao anexar referência.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser.isBureaucrat || !polTitle.trim() || !polContent.trim()) return;
    setBusy(true);
    try {
      const id = await createInternalPolicy({
        title: polTitle,
        scope: polScope,
        status: 'vigente',
        content: polContent,
        author: currentUser.username,
      });
      setSelectedPolicyId(id);
      setPolTitle('');
      setPolContent('');
      setFeedback('Política interna criada (v1) com revisão imutável.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao criar política.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdatePolicy = async () => {
    if (!currentUser.isBureaucrat || !selectedPolicy || !polEditContent.trim()) return;
    setBusy(true);
    try {
      await updateInternalPolicyWithRevision({
        policy: selectedPolicy,
        content: polEditContent,
        status: selectedPolicy.status,
        changeSummary: polChangeSummary || 'Atualização administrativa',
        author: currentUser.username,
      });
      setPolChangeSummary('');
      setFeedback('Nova revisão gravada em admin_policies_internal/{id}/revisions.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao atualizar política.');
    } finally {
      setBusy(false);
    }
  };

  const handleCaptureSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser.isBureaucrat || !snapLabel.trim()) return;
    setBusy(true);
    try {
      await captureSystemSnapshot({
        label: snapLabel,
        summary: snapSummary || 'Snapshot manual das coleções Firestore',
        author: currentUser.username,
      });
      setSnapLabel('');
      setSnapSummary('');
      setFeedback('Snapshot estrutural salvo em admin_system_snapshots.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao gerar snapshot.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-200 dark:border-gray-700 pb-3">
        <div>
          <h2 className="text-lg font-serif font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <FolderLock className="w-5 h-5 text-[#0645ad] dark:text-[#6ba4ff]" />
            Coleções e Subcoleções Exclusivas da Administração
          </h2>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Acesso restrito exclusivamente a administradores e burocratas com 2FA ativo — nenhuma leitura pública permitida nas regras Firestore.
          </p>
        </div>
        <UpdateIdBadge id={ADMIN_COLLECTIONS_UPDATE_ID} />
      </div>

      {feedback && (
        <div className="p-2.5 rounded border border-blue-300 bg-blue-50 dark:bg-blue-950/40 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 border-b border-gray-200 dark:border-gray-700 pb-2">
        <button
          type="button"
          onClick={() => setTab('dossiers')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border cursor-pointer ${
            tab === 'dossiers'
              ? 'bg-[#0645ad] text-white border-[#0645ad]'
              : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700'
          }`}
        >
          <FolderLock className="w-3.5 h-3.5" />
          Dossiês ({dossiers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('queue')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border cursor-pointer ${
            tab === 'queue'
              ? 'bg-[#0645ad] text-white border-[#0645ad]'
              : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5" />
          Fila de Moderação ({queueItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('policies')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border cursor-pointer ${
            tab === 'policies'
              ? 'bg-[#0645ad] text-white border-[#0645ad]'
              : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700'
          }`}
        >
          <FileLock2 className="w-3.5 h-3.5" />
          Políticas Internas ({policies.length})
        </button>
        {currentUser.isBureaucrat && (
          <button
            type="button"
            onClick={() => setTab('snapshots')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border cursor-pointer ${
              tab === 'snapshots'
                ? 'bg-[#0645ad] text-white border-[#0645ad]'
                : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Snapshots ({snapshots.length})
          </button>
        )}
      </div>

      {/* DOSSIÊS */}
      {tab === 'dossiers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 space-y-3">
            <form onSubmit={handleCreateDossier} className="p-3 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 space-y-2 text-xs">
              <div className="font-semibold">Novo Dossiê (admin_dossiers)</div>
              <input
                type="text"
                value={dosTitle}
                onChange={e => setDosTitle(e.target.value)}
                placeholder="Título do dossiê"
                className="w-full px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
              />
              <select
                value={dosCat}
                onChange={e => setDosCat(e.target.value as AdminDossierCategory)}
                className="w-full px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
              >
                <option value="investigacao">Investigação</option>
                <option value="seguranca">Segurança</option>
                <option value="governanca">Governança</option>
                <option value="auditoria">Auditoria</option>
                <option value="incidente">Incidente</option>
              </select>
              <textarea
                rows={2}
                value={dosSummary}
                onChange={e => setDosSummary(e.target.value)}
                placeholder="Resumo inicial confidencial..."
                className="w-full px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
              />
              <button
                type="submit"
                disabled={busy || !dosTitle.trim() || !dosSummary.trim()}
                className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-[#0645ad] text-white font-medium cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar dossiê
              </button>
            </form>

            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              {dossiers.map(d => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDossierId(d.id)}
                  className={`w-full text-left p-2.5 rounded border text-xs cursor-pointer ${
                    selectedDossierId === d.id
                      ? 'border-[#0645ad] bg-[#eaf3ff] dark:bg-blue-950/40'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900'
                  }`}
                >
                  <div className="font-mono text-[10px] text-gray-500">{d.code} · {d.status}</div>
                  <div className="font-semibold text-gray-900 dark:text-gray-100">{d.title}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 p-4 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-4 text-xs">
            {!selectedDossier ? (
              <div className="text-center text-gray-500 py-10">Selecione ou crie um dossiê administrativo.</div>
            ) : (
              <>
                <div className="border-b border-gray-200 dark:border-gray-700 pb-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">{selectedDossier.code} — {selectedDossier.title}</h3>
                    <select
                      value={selectedDossier.status}
                      onChange={e =>
                        void updateAdminDossierStatus(
                          selectedDossier.id,
                          e.target.value as AdminDossierRecord['status']
                        )
                      }
                      className="px-2 py-0.5 text-[11px] rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                    >
                      <option value="ativo">Ativo</option>
                      <option value="em_sigilo">Em sigilo</option>
                      <option value="encerrado">Encerrado</option>
                      <option value="arquivado">Arquivado</option>
                    </select>
                  </div>
                  <p className="text-gray-600 dark:text-gray-300">{selectedDossier.summary}</p>
                </div>

                {/* Subcoleção entries */}
                <div className="space-y-2">
                  <div className="font-semibold">Registros (subcoleção /entries · {entries.length})</div>
                  <form onSubmit={handleAddEntry} className="flex gap-2">
                    <input
                      type="text"
                      value={entryText}
                      onChange={e => setEntryText(e.target.value)}
                      placeholder="Adicionar nota ou evidência..."
                      className="flex-1 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                    />
                    <button
                      type="submit"
                      disabled={busy || !entryText.trim()}
                      className="px-3 py-1 rounded bg-[#0645ad] text-white cursor-pointer disabled:opacity-50"
                    >
                      Registrar
                    </button>
                  </form>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {entries.map(en => (
                      <div key={en.id} className="p-2 rounded bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                        <div className="text-[10px] text-gray-500">
                          {en.author} ({en.authorRole}) · {new Date(en.createdAt).toLocaleString('pt-BR')}
                        </div>
                        <div>{en.content}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Subcoleção attachments */}
                <div className="space-y-2 border-t border-gray-200 dark:border-gray-700 pt-3">
                  <div className="font-semibold flex items-center gap-1">
                    <Paperclip className="w-3.5 h-3.5" />
                    Anexos e Referências (subcoleção /attachments · {attachments.length})
                  </div>
                  <form onSubmit={handleAddAttachment} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={attachLabel}
                      onChange={e => setAttachLabel(e.target.value)}
                      placeholder="Rótulo do anexo"
                      className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                    />
                    <input
                      type="text"
                      value={attachRef}
                      onChange={e => setAttachRef(e.target.value)}
                      placeholder="Slug da página ou URL https://"
                      className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                    />
                    <button
                      type="submit"
                      disabled={busy || !attachLabel.trim() || !attachRef.trim()}
                      className="px-3 py-1 rounded bg-emerald-600 text-white cursor-pointer disabled:opacity-50"
                    >
                      Anexar
                    </button>
                  </form>
                  <ul className="space-y-1">
                    {attachments.map(at => (
                      <li key={at.id} className="text-[11px] flex justify-between border-b border-gray-100 dark:border-gray-800 pb-1">
                        <span>
                          <strong>{at.label}</strong> — <code>{at.referenceValue}</code>
                        </span>
                        <span className="text-gray-400">{at.addedBy}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* FILA DE MODERAÇÃO */}
      {tab === 'queue' && (
        <div className="space-y-2 text-xs">
          {queueItems.length === 0 ? (
            <div className="p-6 text-center text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded">
              A fila de moderação exclusiva está limpa.
            </div>
          ) : (
            queueItems.map(item => (
              <div key={item.id} className="p-3 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-1.5">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold text-gray-900 dark:text-gray-100">{item.title}</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
                    {item.kind} · {item.priority} · {item.status}
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-300">{item.reason}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(['aberto', 'em_revisao', 'concluido', 'descartado'] as AdminModerationQueueItem['status'][]).map(st => (
                    <button
                      key={st}
                      type="button"
                      disabled={item.status === st}
                      onClick={() =>
                        void updateModerationQueueItem({
                          itemId: item.id,
                          status: st,
                          assignedTo: currentUser.username,
                        })
                      }
                      className="px-2 py-0.5 text-[11px] rounded border border-gray-300 dark:border-gray-600 disabled:opacity-40 cursor-pointer"
                    >
                      {st}
                    </button>
                  ))}
                  <span className="ml-auto text-[10px] text-gray-400">
                    Por {item.submittedBy} em {new Date(item.createdAt).toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* POLÍTICAS INTERNAS */}
      {tab === 'policies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
          <div className="lg:col-span-4 space-y-3">
            {currentUser.isBureaucrat && (
              <form onSubmit={handleCreatePolicy} className="p-3 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 space-y-2">
                <div className="font-semibold">Nova Política Interna (Burocrata)</div>
                <input
                  type="text"
                  value={polTitle}
                  onChange={e => setPolTitle(e.target.value)}
                  placeholder="Título da norma interna"
                  className="w-full px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                />
                <select
                  value={polScope}
                  onChange={e => setPolScope(e.target.value as AdminInternalPolicyScope)}
                  className="w-full px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                >
                  <option value="moderacao">Moderação</option>
                  <option value="bots_antispam">Bots Anti-Spam</option>
                  <option value="administracao">Administração</option>
                  <option value="burocracia">Burocracia</option>
                  <option value="seguranca_dados">Segurança de Dados</option>
                </select>
                <textarea
                  rows={3}
                  value={polContent}
                  onChange={e => setPolContent(e.target.value)}
                  placeholder="Texto normativo interno..."
                  className="w-full px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                />
                <button
                  type="submit"
                  disabled={busy || !polTitle.trim() || !polContent.trim()}
                  className="w-full px-2.5 py-1.5 rounded bg-[#0645ad] text-white font-medium cursor-pointer disabled:opacity-50"
                >
                  Publicar política v1
                </button>
              </form>
            )}
            <div className="space-y-1.5">
              {policies.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPolicyId(p.id)}
                  className={`w-full text-left p-2.5 rounded border cursor-pointer ${
                    selectedPolicyId === p.id
                      ? 'border-[#0645ad] bg-[#eaf3ff] dark:bg-blue-950/40'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900'
                  }`}
                >
                  <div className="font-mono text-[10px] text-gray-500">{p.code} · v{p.version} · {p.status}</div>
                  <div className="font-semibold">{p.title}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 p-4 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-3">
            {!selectedPolicy ? (
              <div className="text-center text-gray-500 py-10">Selecione uma política interna.</div>
            ) : (
              <>
                <div className="font-bold text-sm">{selectedPolicy.code} — {selectedPolicy.title} (v{selectedPolicy.version})</div>
                {currentUser.isBureaucrat ? (
                  <div className="space-y-2">
                    <textarea
                      rows={5}
                      value={polEditContent}
                      onChange={e => setPolEditContent(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={polChangeSummary}
                        onChange={e => setPolChangeSummary(e.target.value)}
                        placeholder="Resumo da revisão..."
                        className="flex-1 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleUpdatePolicy()}
                        className="px-3 py-1 rounded bg-[#0645ad] text-white cursor-pointer disabled:opacity-50"
                      >
                        Salvar nova revisão
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{selectedPolicy.content}</p>
                )}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-2 space-y-1">
                  <div className="font-semibold">Histórico imutável (/revisions · {policyRevs.length})</div>
                  {policyRevs.map(r => (
                    <div key={r.id} className="text-[11px] flex justify-between border-b border-gray-100 dark:border-gray-800 pb-1">
                      <span><strong>v{r.version}</strong> — {r.changeSummary} ({r.author})</span>
                      <span className="text-gray-400">{new Date(r.createdAt).toLocaleString('pt-BR')}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* SNAPSHOTS */}
      {tab === 'snapshots' && currentUser.isBureaucrat && (
        <div className="space-y-3 text-xs">
          <form onSubmit={handleCaptureSnapshot} className="p-3 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={snapLabel}
              onChange={e => setSnapLabel(e.target.value)}
              placeholder="Nome do snapshot (ex.: Pré-update)"
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
            />
            <input
              type="text"
              value={snapSummary}
              onChange={e => setSnapSummary(e.target.value)}
              placeholder="Observação curta"
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950"
            />
            <button
              type="submit"
              disabled={busy || !snapLabel.trim()}
              className="px-3 py-1 rounded bg-[#0645ad] text-white font-medium cursor-pointer disabled:opacity-50"
            >
              Capturar snapshot agora
            </button>
          </form>

          <div className="space-y-2">
            {snapshots.map(s => (
              <div key={s.id} className="p-3 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 flex flex-wrap justify-between gap-2 items-center">
                <div>
                  <div className="font-semibold">{s.label} · {s.totalDocuments} docs em {s.totalCollections} coleções</div>
                  <div className="text-[11px] text-gray-500">
                    {s.summary} · Por {s.createdBy} em {new Date(s.createdAt).toLocaleString('pt-BR')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteSystemSnapshot(s.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-red-300 text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Excluir
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
