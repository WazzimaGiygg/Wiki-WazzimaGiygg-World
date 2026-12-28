import React, { useEffect, useState } from 'react';
import {
  Activity,
  Flag,
  Gavel,
  Scale,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import { DEFAULT_SUPER_ADMIN_EMAIL } from '../services/wikiService';
import {
  subscribeToAdminParticipationLogs,
  subscribeToCoiDeclarations,
  subscribeToGovernanceAppeals,
  subscribeToGovernanceDecisions,
  subscribeToProtectionRequests,
  subscribeToSanctionRecords,
} from '../services/governanceService';
import type {
  AdminParticipationLog,
  ConflictOfInterestDeclaration,
  GovernanceAppeal,
  GovernanceDecision,
  PageProtectionRequest,
  SanctionRecord,
} from '../types/wiki';
import { DecisionsLogTab } from './governance/DecisionsLogTab';
import { SanctionsTab } from './governance/SanctionsTab';
import { AppealsTab, PrefilledAppealTarget } from './governance/AppealsTab';
import { ProtectionRequestsTab } from './governance/ProtectionRequestsTab';
import { ConflictOfInterestTab } from './governance/ConflictOfInterestTab';
import { AdminParticipationTab } from './governance/AdminParticipationTab';

export type GovernanceTabId =
  | 'decisions'
  | 'sanctions'
  | 'appeals'
  | 'protection'
  | 'coi'
  | 'participation';

interface SpecialGovernanceProps {
  initialTab?: GovernanceTabId;
}

export const SpecialGovernance: React.FC<SpecialGovernanceProps> = ({
  initialTab = 'decisions',
}) => {
  const { currentUser, isAdmin, isBureaucrat, loginWithGoogle, navigateToPage } = useWiki();
  const isStaff = isAdmin || isBureaucrat;
  const isSignedIn = !currentUser.isAnonymous;
  const isFounder =
    (currentUser.email || '').toLowerCase() === DEFAULT_SUPER_ADMIN_EMAIL.toLowerCase();

  const [activeTab, setActiveTab] = useState<GovernanceTabId>(initialTab);
  const [decisions, setDecisions] = useState<GovernanceDecision[]>([]);
  const [sanctions, setSanctions] = useState<SanctionRecord[]>([]);
  const [appeals, setAppeals] = useState<GovernanceAppeal[]>([]);
  const [protectionRequests, setProtectionRequests] = useState<PageProtectionRequest[]>([]);
  const [coiDeclarations, setCoiDeclarations] = useState<ConflictOfInterestDeclaration[]>([]);
  const [participationLogs, setParticipationLogs] = useState<AdminParticipationLog[]>([]);
  const [prefilledAppeal, setPrefilledAppeal] = useState<PrefilledAppealTarget | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const unsubs = [
      subscribeToGovernanceDecisions(setDecisions),
      subscribeToSanctionRecords(setSanctions),
      subscribeToProtectionRequests(setProtectionRequests),
      subscribeToAdminParticipationLogs(setParticipationLogs),
      subscribeToCoiDeclarations(
        { isStaff, currentUid: currentUser.uid },
        setCoiDeclarations
      ),
      subscribeToGovernanceAppeals(
        { isStaff, currentUid: isSignedIn ? currentUser.uid : undefined },
        setAppeals
      ),
    ];
    return () => {
      unsubs.forEach(fn => fn());
    };
  }, [isStaff, isSignedIn, currentUser.uid]);

  const handleContestDecision = (decision: GovernanceDecision) => {
    setPrefilledAppeal({
      targetKind: decision.kind === 'arbcom' ? 'arbcom' : decision.kind === 'protection' ? 'protection' : 'decision',
      targetRefId: decision.code,
      targetTitle: decision.title,
      originalActorUid: decision.decidedByUid,
      originalActorName: decision.decidedBy,
    });
    setActiveTab('appeals');
  };

  const handleAppealSanction = (sanction: SanctionRecord) => {
    setPrefilledAppeal({
      targetKind: 'sanction',
      targetRefId: sanction.code,
      targetTitle: `Sanção ${sanction.code} (${sanction.targetUsername})`,
      originalActorUid: sanction.humanReviewedByUid,
      originalActorName: sanction.humanReviewedBy,
    });
    setActiveTab('appeals');
  };

  const tabs: Array<{ id: GovernanceTabId; label: string; count: number; icon: React.FC<{ className?: string }> }> = [
    { id: 'decisions', label: 'Decisões', count: decisions.length, icon: ShieldCheck },
    { id: 'sanctions', label: 'Sanções', count: sanctions.length, icon: Gavel },
    { id: 'appeals', label: 'Recursos', count: appeals.length, icon: Scale },
    { id: 'protection', label: 'Proteção de páginas', count: protectionRequests.length, icon: Shield },
    { id: 'coi', label: 'Conflito de interesse', count: coiDeclarations.length, icon: ShieldAlert },
    { id: 'participation', label: 'Participação admin', count: participationLogs.length, icon: Activity },
  ];

  const openAppealsCount = appeals.filter(a => ['aberto', 'triagem_coi', 'em_revisao'].includes(a.status)).length;
  const activeSanctionsCount = sanctions.filter(s => s.status === 'ativa').length;
  const pendingProtectionCount = protectionRequests.filter(r => r.status === 'pendente' || r.status === 'em_analise').length;

  return (
    <div className="py-2 space-y-5 text-xs">
      {/* Header */}
      <header className="border-b border-[#a2a9b1] dark:border-gray-700 pb-3 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-[#0645ad] dark:text-[#6ba4ff]" />
              <span>Central de Governança e Transparência</span>
            </h1>
            <p className="text-xs text-gray-600 dark:text-gray-300 max-w-3xl leading-relaxed">
              Sistema auditável e transparente de procedimentos administrativos do Wiki WazzimaGiygg World.
              Toda decisão exige justificativa e revisão humana — não existem punições automáticas e os registros
              permanentes não podem ser apagados pela administração.
            </p>
          </div>

          {!isSignedIn && (
            <button
              type="button"
              onClick={loginWithGoogle}
              className="px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-xs font-medium cursor-pointer"
            >
              Entrar com Google
            </button>
          )}
        </div>

        {/* Cross-links to dedicated governance channels */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigateToPage('Especial:Conselho_de_Arbitragem')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] font-medium text-[#0645ad] dark:text-[#6ba4ff] cursor-pointer"
          >
            <Scale className="w-3 h-3" />
            <span>Conselho de Arbitragem (ArbCom)</span>
          </button>
          <button
            type="button"
            onClick={() => navigateToPage('Especial:Denúncias')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] font-medium text-rose-700 dark:text-rose-300 cursor-pointer"
          >
            <Flag className="w-3 h-3" />
            <span>Denúncias confidenciais (UCoC)</span>
          </button>
          <button
            type="button"
            onClick={() => navigateToPage('Especial:Desbloqueio')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] font-medium text-purple-700 dark:text-purple-300 cursor-pointer"
          >
            <Unlock className="w-3 h-3" />
            <span>Pedidos de desbloqueio</span>
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 pt-1">
          <div className="bg-[#f8f9fa] dark:bg-gray-900 border border-[#c8ccd1] dark:border-gray-700 rounded p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">Decisões públicas</div>
            <div className="text-lg font-serif font-bold text-gray-900 dark:text-gray-100 tabular-nums">{decisions.length}</div>
          </div>
          <div className="bg-[#f8f9fa] dark:bg-gray-900 border border-[#c8ccd1] dark:border-gray-700 rounded p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">Sanções ativas</div>
            <div className="text-lg font-serif font-bold text-rose-700 dark:text-rose-400 tabular-nums">{activeSanctionsCount}</div>
          </div>
          <div className="bg-[#f8f9fa] dark:bg-gray-900 border border-[#c8ccd1] dark:border-gray-700 rounded p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">Recursos em aberto</div>
            <div className="text-lg font-serif font-bold text-[#0645ad] dark:text-[#6ba4ff] tabular-nums">{openAppealsCount}</div>
          </div>
          <div className="bg-[#f8f9fa] dark:bg-gray-900 border border-[#c8ccd1] dark:border-gray-700 rounded p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">Proteções pendentes</div>
            <div className="text-lg font-serif font-bold text-amber-700 dark:text-amber-400 tabular-nums">{pendingProtectionCount}</div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <nav
        aria-label="Seções de governança"
        className="flex flex-wrap gap-1 border-b border-[#a2a9b1] dark:border-gray-700 pb-0"
      >
        {tabs.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-b-0 rounded-t transition-colors cursor-pointer ${
                active
                  ? 'bg-white dark:bg-gray-950 border-[#a2a9b1] dark:border-gray-700 text-[#0645ad] dark:text-[#6ba4ff] -mb-px'
                  : 'bg-[#f8f9fa] dark:bg-gray-900 border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span className="font-mono text-[10px] text-gray-500 dark:text-gray-400 tabular-nums">
                ({tab.count})
              </span>
            </button>
          );
        })}
      </nav>

      {/* Active tab body */}
      <section>
        {activeTab === 'decisions' && (
          <DecisionsLogTab
            decisions={decisions}
            isStaff={isStaff}
            isBureaucrat={isBureaucrat}
            isFounder={isFounder}
            currentUserName={currentUser.username}
            onNavigateToPage={navigateToPage}
            onContestDecision={handleContestDecision}
          />
        )}

        {activeTab === 'sanctions' && (
          <SanctionsTab
            sanctions={sanctions}
            isStaff={isStaff}
            isBureaucrat={isBureaucrat}
            isFounder={isFounder}
            currentUserName={currentUser.username}
            currentUid={currentUser.uid}
            onAppealSanction={handleAppealSanction}
            onNavigateToPage={navigateToPage}
          />
        )}

        {activeTab === 'appeals' && (
          <AppealsTab
            appeals={appeals}
            isStaff={isStaff}
            isBureaucrat={isBureaucrat}
            isFounder={isFounder}
            isSignedIn={isSignedIn}
            currentUserName={currentUser.username}
            currentUid={currentUser.uid}
            prefilledTarget={prefilledAppeal}
            onClearPrefilled={() => setPrefilledAppeal(null)}
            onLogin={loginWithGoogle}
          />
        )}

        {activeTab === 'protection' && (
          <ProtectionRequestsTab
            requests={protectionRequests}
            isStaff={isStaff}
            isBureaucrat={isBureaucrat}
            isFounder={isFounder}
            isSignedIn={isSignedIn}
            currentUserName={currentUser.username}
            onNavigateToPage={navigateToPage}
            onLogin={loginWithGoogle}
          />
        )}

        {activeTab === 'coi' && (
          <ConflictOfInterestTab
            declarations={coiDeclarations}
            isStaff={isStaff}
            isBureaucrat={isBureaucrat}
            isFounder={isFounder}
            isSignedIn={isSignedIn}
            currentUserName={currentUser.username}
            onLogin={loginWithGoogle}
          />
        )}

        {activeTab === 'participation' && (
          <AdminParticipationTab logs={participationLogs} />
        )}
      </section>
    </div>
  );
};
