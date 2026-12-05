import {
  RecentChange,
  UserRightsRecord,
  BureaucratLogEntry,
  WikiPage,
  UserGroup,
} from '../types/wiki';
import { getRecentChangesList, getAllPagesList } from './wikiService';

export interface CheckUserDataset {
  recentChanges: RecentChange[];
  pages: WikiPage[];
}

export interface EditedPageSummary {
  pageId: string;
  pageTitle: string;
  count: number;
  lastTimestamp: string;
  totalAddedBytes: number;
}

export interface AccountForensicProfile {
  identifier: string;
  username: string;
  resolvedUids: string[];
  rightsRecord: UserRightsRecord | null;
  groups: UserGroup[];
  isBlocked: boolean;
  edits: RecentChange[];
  editedPages: Map<string, EditedPageSummary>;
  hourlyHistogram: number[]; // length 24 (0..23)
  minorEditRatio: number;
  avgAbsByteDelta: number;
  summaryTokens: Set<string>;
  customSummaries: string[];
  firstSeenAt: string | null;
  lastSeenAt: string | null;
  bureaucratHistory: BureaucratLogEntry[];
}

export interface CoincidentEditPair {
  pageId: string;
  pageTitle: string;
  samePage: boolean;
  gapMinutes: number;
  editA: RecentChange;
  editB: RecentChange;
}

export interface SharedPageCorrelation {
  pageId: string;
  pageTitle: string;
  primaryEdits: number;
  suspectEdits: number;
  minGapMinutes: number | null;
}

export interface ForensicSignalDetail {
  label: string;
  valueText: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'neutral';
}

export type ForensicConfidenceLevel =
  | 'deterministica'
  | 'alta'
  | 'media'
  | 'baixa'
  | 'insuficiente';

export interface AccountComparisonResult {
  primaryUsername: string;
  suspectUsername: string;
  suspectProfile: AccountForensicProfile;
  sharedUids: string[];
  sharedPages: SharedPageCorrelation[];
  pageJaccardPercent: number;
  coincidentEdits: CoincidentEditPair[];
  minEditGapMinutes: number | null;
  samePageRapidCount: number; // edits on same page <= 30 min apart
  scheduleCosinePercent: number;
  summaryOverlapPercent: number;
  sharedSummaryTokens: string[];
  minorRatioDeltaPercent: number;
  score: number; // 0..100
  confidence: ForensicConfidenceLevel;
  signals: ForensicSignalDetail[];
}

export interface RecentAnomalyAlert {
  id: string;
  kind: 'shared_uid' | 'rapid_same_page' | 'governance_focus';
  severity: 'critical' | 'high' | 'medium';
  title: string;
  description: string;
  accountA: string;
  accountB?: string;
  uid?: string;
  pageId?: string;
  pageTitle?: string;
  gapMinutes?: number;
  timestamp: string;
}

const SYSTEM_AUTHORS = new Set([
  'system',
  'anonymous',
  'sistema',
  'sistema mediawiki',
  'mediawiki',
  'burocrata fundador',
]);

const GENERIC_SUMMARIES = new Set([
  'edição de conteúdo',
  'criação de nova página',
  'atualização',
  'update',
  'edição menor',
  'criação inicial',
]);

function isValidRealUid(uid?: string): boolean {
  if (!uid) return false;
  const lower = uid.trim().toLowerCase();
  return Boolean(
    lower &&
      lower !== 'system' &&
      lower !== 'anonymous' &&
      lower !== 'bureaucrat_owner' &&
      !lower.startsWith('seed_')
  );
}

function tokenizeSummary(summary?: string): string[] {
  if (!summary) return [];
  const norm = summary
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  if (!norm || GENERIC_SUMMARIES.has(norm)) return [];
  return norm
    .split(/[^a-z0-9_]+/)
    .map(t => t.trim())
    .filter(t => t.length >= 4);
}

export async function fetchCheckUserTelemetryDataset(): Promise<CheckUserDataset> {
  const [recentChanges, pages] = await Promise.all([
    getRecentChangesList(500),
    getAllPagesList(),
  ]);
  return { recentChanges, pages };
}

export function extractKnownAccountsList(
  recentChanges: RecentChange[],
  userRights: UserRightsRecord[],
  pages: WikiPage[]
): Array<{ username: string; uid?: string; editCount: number; isBlocked: boolean }> {
  const map = new Map<
    string,
    { username: string; uid?: string; editCount: number; isBlocked: boolean }
  >();

  for (const r of userRights) {
    if (!r.username) continue;
    const key = r.username.trim().toLowerCase();
    map.set(key, {
      username: r.username.trim(),
      uid: isValidRealUid(r.uid) ? r.uid : undefined,
      editCount: 0,
      isBlocked: r.groups.includes('bloqueado'),
    });
  }

  for (const rc of recentChanges) {
    const rawName = (rc.author || '').trim();
    if (!rawName || SYSTEM_AUTHORS.has(rawName.toLowerCase())) continue;
    const key = rawName.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.editCount += 1;
      if (!existing.uid && isValidRealUid(rc.authorId)) {
        existing.uid = rc.authorId;
      }
    } else {
      map.set(key, {
        username: rawName,
        uid: isValidRealUid(rc.authorId) ? rc.authorId : undefined,
        editCount: 1,
        isBlocked: false,
      });
    }
  }

  for (const p of pages) {
    const rawName = (p.author || '').trim();
    if (!rawName || SYSTEM_AUTHORS.has(rawName.toLowerCase())) continue;
    const key = rawName.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        username: rawName,
        uid: isValidRealUid(p.authorId) ? p.authorId : undefined,
        editCount: 0,
        isBlocked: false,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.editCount - a.editCount || a.username.localeCompare(b.username));
}

export function resolveRealUidForAccount(
  username: string,
  recentChanges: RecentChange[],
  userRights: UserRightsRecord[],
  pages: WikiPage[] = []
): string {
  const target = username.trim().toLowerCase();
  const rights = userRights.find(
    r => r.username.trim().toLowerCase() === target || r.uid.toLowerCase() === target
  );
  if (rights && isValidRealUid(rights.uid)) return rights.uid;

  const rc = recentChanges.find(
    c => c.author.trim().toLowerCase() === target && isValidRealUid(c.authorId)
  );
  if (rc) return rc.authorId;

  const page = pages.find(
    p => (p.author || '').trim().toLowerCase() === target && isValidRealUid(p.authorId)
  );
  if (page) return page.authorId;

  return `user_${target.replace(/\s+/g, '_')}`;
}

export function buildAccountForensicProfile(
  identifier: string,
  recentChanges: RecentChange[],
  userRights: UserRightsRecord[],
  bureaucratLogs: BureaucratLogEntry[],
  pages: WikiPage[] = []
): AccountForensicProfile {
  const cleanId = identifier.trim();
  const needle = cleanId.toLowerCase();

  const rightsRecord =
    userRights.find(
      r =>
        r.username.trim().toLowerCase() === needle ||
        r.uid.trim().toLowerCase() === needle ||
        (r.email && r.email.trim().toLowerCase() === needle)
    ) || null;

  const uidSet = new Set<string>();
  if (rightsRecord && isValidRealUid(rightsRecord.uid)) {
    uidSet.add(rightsRecord.uid);
  }

  // Match edits by username or UID
  const edits = recentChanges
    .filter(rc => {
      const matchName = rc.author.trim().toLowerCase() === needle;
      const matchUid = rc.authorId.trim().toLowerCase() === needle;
      const matchRightsUid = rightsRecord ? rc.authorId === rightsRecord.uid : false;
      return matchName || matchUid || matchRightsUid;
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  let canonicalUsername = rightsRecord?.username || cleanId;
  for (const rc of edits) {
    if (isValidRealUid(rc.authorId)) uidSet.add(rc.authorId);
    if (!rightsRecord && rc.author && rc.author.trim().toLowerCase() === needle) {
      canonicalUsername = rc.author.trim();
    }
  }

  for (const p of pages) {
    if ((p.author || '').trim().toLowerCase() === needle && isValidRealUid(p.authorId)) {
      uidSet.add(p.authorId);
    }
  }

  const editedPages = new Map<string, EditedPageSummary>();
  const hourlyHistogram = new Array<number>(24).fill(0);
  const summaryTokens = new Set<string>();
  const customSummaries: string[] = [];
  let minorCount = 0;
  let absDeltaSum = 0;

  for (const rc of edits) {
    if (rc.minorEdit) minorCount += 1;
    absDeltaSum += Math.abs((rc.newLen || 0) - (rc.oldLen || 0));

    const dt = new Date(rc.timestamp);
    if (!Number.isNaN(dt.getTime())) {
      hourlyHistogram[dt.getHours()] += 1;
    }

    const tokens = tokenizeSummary(rc.summary);
    if (tokens.length > 0 && rc.summary) {
      customSummaries.push(rc.summary.trim());
      tokens.forEach(t => summaryTokens.add(t));
    }

    const prev = editedPages.get(rc.pageId);
    const delta = (rc.newLen || 0) - (rc.oldLen || 0);
    if (prev) {
      prev.count += 1;
      prev.totalAddedBytes += delta;
      if (rc.timestamp > prev.lastTimestamp) prev.lastTimestamp = rc.timestamp;
    } else {
      editedPages.set(rc.pageId, {
        pageId: rc.pageId,
        pageTitle: rc.pageTitle || rc.pageId,
        count: 1,
        lastTimestamp: rc.timestamp,
        totalAddedBytes: delta,
      });
    }
  }

  const bureaucratHistory = bureaucratLogs.filter(
    log =>
      log.targetName.trim().toLowerCase() === canonicalUsername.toLowerCase() ||
      uidSet.has(log.targetUid)
  );

  const groups: UserGroup[] = rightsRecord?.groups || [];

  return {
    identifier: cleanId,
    username: canonicalUsername,
    resolvedUids: Array.from(uidSet),
    rightsRecord,
    groups,
    isBlocked: groups.includes('bloqueado'),
    edits,
    editedPages,
    hourlyHistogram,
    minorEditRatio: edits.length > 0 ? minorCount / edits.length : 0,
    avgAbsByteDelta: edits.length > 0 ? Math.round(absDeltaSum / edits.length) : 0,
    summaryTokens,
    customSummaries: Array.from(new Set(customSummaries)).slice(0, 20),
    firstSeenAt: edits.length > 0 ? edits[edits.length - 1].timestamp : null,
    lastSeenAt: edits.length > 0 ? edits[0].timestamp : null,
    bureaucratHistory,
  };
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export function compareAccountsForensics(
  primary: AccountForensicProfile,
  suspect: AccountForensicProfile
): AccountComparisonResult {
  // 1. Deterministic UID overlap
  const primaryUidSet = new Set(primary.resolvedUids);
  const sharedUids = suspect.resolvedUids.filter(uid => primaryUidSet.has(uid));

  // 2. Shared pages & per-page min time gap
  const sharedPages: SharedPageCorrelation[] = [];
  const unionPageIds = new Set<string>([
    ...Array.from(primary.editedPages.keys()),
    ...Array.from(suspect.editedPages.keys()),
  ]);

  for (const [pageId, pSummary] of primary.editedPages.entries()) {
    const sSummary = suspect.editedPages.get(pageId);
    if (!sSummary) continue;

    const pEditsOnPage = primary.edits.filter(e => e.pageId === pageId);
    const sEditsOnPage = suspect.edits.filter(e => e.pageId === pageId);
    let minPageGap: number | null = null;
    for (const pe of pEditsOnPage) {
      const pt = new Date(pe.timestamp).getTime();
      for (const se of sEditsOnPage) {
        const st = new Date(se.timestamp).getTime();
        const gapMin = Math.round(Math.abs(pt - st) / 60000);
        if (minPageGap === null || gapMin < minPageGap) minPageGap = gapMin;
      }
    }

    sharedPages.push({
      pageId,
      pageTitle: pSummary.pageTitle || sSummary.pageTitle,
      primaryEdits: pSummary.count,
      suspectEdits: sSummary.count,
      minGapMinutes: minPageGap,
    });
  }

  sharedPages.sort((a, b) => b.primaryEdits + b.suspectEdits - (a.primaryEdits + a.suspectEdits));
  const pageJaccardPercent =
    unionPageIds.size > 0 ? Math.round((sharedPages.length / unionPageIds.size) * 100) : 0;

  // 3. Coincident edits within <= 60 minutes (and min global gap)
  const coincidentEdits: CoincidentEditPair[] = [];
  let minEditGapMinutes: number | null = null;
  let samePageRapidCount = 0;

  for (const editA of primary.edits) {
    const timeA = new Date(editA.timestamp).getTime();
    if (Number.isNaN(timeA)) continue;
    for (const editB of suspect.edits) {
      const timeB = new Date(editB.timestamp).getTime();
      if (Number.isNaN(timeB)) continue;
      const gapMinutes = Math.round(Math.abs(timeA - timeB) / 60000);
      if (minEditGapMinutes === null || gapMinutes < minEditGapMinutes) {
        minEditGapMinutes = gapMinutes;
      }
      const samePage = editA.pageId === editB.pageId;
      if (samePage && gapMinutes <= 30) {
        samePageRapidCount += 1;
      }
      if (gapMinutes <= 60 || (samePage && gapMinutes <= 240)) {
        coincidentEdits.push({
          pageId: editA.pageId,
          pageTitle: editA.pageTitle || editB.pageTitle,
          samePage,
          gapMinutes,
          editA,
          editB,
        });
      }
    }
  }

  coincidentEdits.sort((a, b) => {
    if (a.samePage !== b.samePage) return a.samePage ? -1 : 1;
    return a.gapMinutes - b.gapMinutes;
  });

  // 4. 24h Schedule cosine similarity
  const scheduleCosinePercent = Math.round(
    cosineSimilarity(primary.hourlyHistogram, suspect.hourlyHistogram) * 100
  );

  // 5. Summary token Jaccard overlap
  const tokenUnion = new Set<string>([
    ...Array.from(primary.summaryTokens),
    ...Array.from(suspect.summaryTokens),
  ]);
  const sharedSummaryTokens = Array.from(suspect.summaryTokens).filter(t =>
    primary.summaryTokens.has(t)
  );
  const summaryOverlapPercent =
    tokenUnion.size > 0 ? Math.round((sharedSummaryTokens.length / tokenUnion.size) * 100) : 0;

  const minorRatioDeltaPercent = Math.round(
    Math.abs(primary.minorEditRatio - suspect.minorEditRatio) * 100
  );

  // 6. Composite score & explainable confidence
  const minEdits = Math.min(primary.edits.length, suspect.edits.length);
  const signals: ForensicSignalDetail[] = [];

  if (sharedUids.length > 0) {
    signals.push({
      label: 'Identificador Firebase UID idêntico',
      valueText: `UID compartilhado: ${sharedUids.join(', ')}`,
      severity: 'critical',
    });
  } else {
    signals.push({
      label: 'Identificador Firebase UID',
      valueText:
        primary.resolvedUids.length > 0 && suspect.resolvedUids.length > 0
          ? 'UIDs distintos (sem correspondência direta de conta)'
          : 'UID ausente em uma das contas nos registros recentes',
      severity: 'neutral',
    });
  }

  signals.push({
    label: 'Sobreposição de páginas editadas',
    valueText: `${sharedPages.length} página(s) em comum (${pageJaccardPercent}% Jaccard)`,
    severity:
      pageJaccardPercent >= 45 || sharedPages.length >= 4
        ? 'high'
        : sharedPages.length >= 1
        ? 'medium'
        : 'low',
  });

  signals.push({
    label: 'Proximidade temporal na mesma página',
    valueText:
      samePageRapidCount > 0
        ? `${samePageRapidCount} par(es) com intervalo <= 30 min (mínimo: ${minEditGapMinutes ?? '—'} min)`
        : minEditGapMinutes !== null
        ? `Menor intervalo global entre edições: ${minEditGapMinutes} min`
        : 'Sem edições suficientes para correlação temporal',
    severity:
      samePageRapidCount >= 2 || (minEditGapMinutes !== null && minEditGapMinutes <= 5)
        ? 'high'
        : samePageRapidCount === 1 || (minEditGapMinutes !== null && minEditGapMinutes <= 30)
        ? 'medium'
        : 'low',
  });

  signals.push({
    label: 'Janela horária de atividade (24h)',
    valueText: `${scheduleCosinePercent}% de similaridade de cosseno`,
    severity:
      minEdits >= 3 && scheduleCosinePercent >= 75
        ? 'high'
        : minEdits >= 2 && scheduleCosinePercent >= 50
        ? 'medium'
        : 'low',
  });

  if (sharedSummaryTokens.length > 0) {
    signals.push({
      label: 'Vocabulário de sumários de edição',
      valueText: `${summaryOverlapPercent}% (${sharedSummaryTokens.slice(0, 6).join(', ')})`,
      severity: summaryOverlapPercent >= 35 ? 'high' : 'medium',
    });
  }

  let score = 0;
  let confidence: ForensicConfidenceLevel = 'insuficiente';

  if (sharedUids.length > 0) {
    score = 100;
    confidence = 'deterministica';
  } else if (minEdits === 0) {
    score = 0;
    confidence = 'insuficiente';
  } else {
    // Behavioral weighted score (capped at 95 without deterministic UID match)
    const pageScore = Math.min(35, pageJaccardPercent * 0.45 + sharedPages.length * 4);
    const temporalScore =
      samePageRapidCount > 0
        ? Math.min(30, 14 + samePageRapidCount * 6)
        : minEditGapMinutes !== null && minEditGapMinutes <= 60
        ? Math.max(4, Math.round((60 - minEditGapMinutes) * 0.25))
        : 0;
    const scheduleScore = minEdits >= 3 ? Math.round(scheduleCosinePercent * 0.2) : Math.round(scheduleCosinePercent * 0.08);
    const summaryScore = Math.min(15, Math.round(summaryOverlapPercent * 0.25 + sharedSummaryTokens.length * 2));

    score = Math.min(95, Math.round(pageScore + temporalScore + scheduleScore + summaryScore));

    if (minEdits < 2) {
      confidence = 'baixa';
    } else if (score >= 70 && minEdits >= 3) {
      confidence = 'alta';
    } else if (score >= 40) {
      confidence = 'media';
    } else {
      confidence = 'baixa';
    }
  }

  return {
    primaryUsername: primary.username,
    suspectUsername: suspect.username,
    suspectProfile: suspect,
    sharedUids,
    sharedPages,
    pageJaccardPercent,
    coincidentEdits: coincidentEdits.slice(0, 25),
    minEditGapMinutes,
    samePageRapidCount,
    scheduleCosinePercent,
    summaryOverlapPercent,
    sharedSummaryTokens,
    minorRatioDeltaPercent,
    score,
    confidence,
    signals,
  };
}

export function scanRecentChangesAnomalies(
  recentChanges: RecentChange[],
  userRights: UserRightsRecord[]
): RecentAnomalyAlert[] {
  const alerts: RecentAnomalyAlert[] = [];
  const blockedUsernames = new Set(
    userRights.filter(r => r.groups.includes('bloqueado')).map(r => r.username.trim().toLowerCase())
  );

  // 1. Detect multiple usernames sharing the same real authorId UID
  const uidToAuthors = new Map<string, Set<string>>();
  const uidLatestTs = new Map<string, string>();
  for (const rc of recentChanges) {
    if (!isValidRealUid(rc.authorId)) continue;
    const author = (rc.author || '').trim();
    if (!author || SYSTEM_AUTHORS.has(author.toLowerCase())) continue;
    if (!uidToAuthors.has(rc.authorId)) uidToAuthors.set(rc.authorId, new Set());
    uidToAuthors.get(rc.authorId)!.add(author);
    const prevTs = uidLatestTs.get(rc.authorId);
    if (!prevTs || rc.timestamp > prevTs) uidLatestTs.set(rc.authorId, rc.timestamp);
  }

  for (const [uid, authorsSet] of uidToAuthors.entries()) {
    const authors = Array.from(authorsSet);
    if (authors.length >= 2) {
      alerts.push({
        id: `uid_${uid}`,
        kind: 'shared_uid',
        severity: 'critical',
        title: `Mesmo UID associado a ${authors.length} nomes de usuário`,
        description: `O identificador técnico "${uid}" aparece em edições assinadas como: ${authors.join(', ')}.`,
        accountA: authors[0],
        accountB: authors[1],
        uid,
        timestamp: uidLatestTs.get(uid) || new Date().toISOString(),
      });
    }
  }

  // 2. Detect rapid cross-account alternation on the exact same page (<= 30 min)
  const byPage = new Map<string, RecentChange[]>();
  for (const rc of recentChanges) {
    const author = (rc.author || '').trim();
    if (!author || SYSTEM_AUTHORS.has(author.toLowerCase())) continue;
    if (!byPage.has(rc.pageId)) byPage.set(rc.pageId, []);
    byPage.get(rc.pageId)!.push(rc);
  }

  const seenPairPage = new Set<string>();
  for (const [pageId, edits] of byPage.entries()) {
    if (edits.length < 2) continue;
    const sorted = [...edits].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    for (let i = 0; i < sorted.length - 1; i += 1) {
      const e1 = sorted[i];
      for (let j = i + 1; j < Math.min(sorted.length, i + 6); j += 1) {
        const e2 = sorted[j];
        if (e1.author.trim().toLowerCase() === e2.author.trim().toLowerCase()) continue;
        const gapMinutes = Math.round(
          Math.abs(new Date(e1.timestamp).getTime() - new Date(e2.timestamp).getTime()) / 60000
        );
        if (gapMinutes <= 30) {
          const sortedPair = [e1.author.trim(), e2.author.trim()].sort().join('|');
          const key = `${pageId}::${sortedPair}`;
          if (seenPairPage.has(key)) continue;
          seenPairPage.add(key);

          const involvesBlocked =
            blockedUsernames.has(e1.author.trim().toLowerCase()) ||
            blockedUsernames.has(e2.author.trim().toLowerCase());

          alerts.push({
            id: `rapid_${key}`,
            kind: 'rapid_same_page',
            severity: gapMinutes <= 5 || involvesBlocked ? 'high' : 'medium',
            title: `Alternância rápida (${gapMinutes} min) em "${e1.pageTitle || pageId}"`,
            description: `As contas "${e1.author}" e "${e2.author}" editaram a mesma página com ${gapMinutes} minuto(s) de diferença${involvesBlocked ? ' (uma das contas possui bloqueio ativo)' : ''}.`,
            accountA: e1.author.trim(),
            accountB: e2.author.trim(),
            pageId,
            pageTitle: e1.pageTitle || pageId,
            gapMinutes,
            timestamp: e1.timestamp,
          });
        }
      }
    }
  }

  return alerts
    .sort((a, b) => {
      const rank = { critical: 0, high: 1, medium: 2 };
      if (rank[a.severity] !== rank[b.severity]) return rank[a.severity] - rank[b.severity];
      return b.timestamp.localeCompare(a.timestamp);
    })
    .slice(0, 30);
}

export function formatForensicDraft(
  primary: AccountForensicProfile,
  comparisons: AccountComparisonResult[]
): string {
  const lines: string[] = [
    `[Parecer Técnico CheckUser — ${new Date().toLocaleString('pt-BR')}]`,
    `Conta principal analisada: ${primary.username} | UIDs: ${primary.resolvedUids.join(', ') || 'não registrado'} | Edições recentes: ${primary.edits.length}`,
  ];

  for (const comp of comparisons) {
    lines.push('');
    lines.push(
      `• Suspeita "${comp.suspectUsername}" (UIDs: ${comp.suspectProfile.resolvedUids.join(', ') || 'não registrado'} | Edições: ${comp.suspectProfile.edits.length}): Correlação ${comp.score}% [${comp.confidence.toUpperCase()}]`
    );
    if (comp.sharedUids.length > 0) {
      lines.push(`  - Correspondência determinística de UID: ${comp.sharedUids.join(', ')}`);
    }
    lines.push(
      `  - Páginas em comum: ${comp.sharedPages.length} (${comp.pageJaccardPercent}% Jaccard) | Alternâncias <=30min na mesma página: ${comp.samePageRapidCount} | Menor intervalo: ${comp.minEditGapMinutes ?? '—'} min`
    );
    lines.push(
      `  - Similaridade de janela horária (24h): ${comp.scheduleCosinePercent}% | Sobreposição de sumários: ${comp.summaryOverlapPercent}%`
    );
  }

  return lines.join('\n');
}
