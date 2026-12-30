import React, { useState, useEffect, useMemo } from 'react';
import { Info, GitBranch, ExternalLink, Blocks, GitCommit, RefreshCw, Copy, Check, Tag, Search, ArrowRight } from 'lucide-react';
import { fetchWikiRepoInfo, fetchRecentCommits, GitHubRepoInfo, GitHubCommit, OFFICIAL_REPO_URL } from '../services/githubService';
import { useWiki } from '../context/WikiContext';
import { subscribeToExtensions } from '../services/extensionService';
import { WikiExtensionDoc } from '../extensions/types';
import {
  WIKI_SITE_VERSION,
  WIKI_VERSION_INFO,
  UPDATE_PDF_2026_12_30,
  WZW_1E_C_UPDATES,
  WZW_18_C_UPDATES,
  WZW_15_C_UPDATES,
  UPDATE_FEATURE_SPECS,
  WZW_14_C_UPDATES,
  WZW_13_C_UPDATES,
  WZW_C_C_UPDATES,
  WZM19_UPDATES,
  WC507_UPDATES,
  getUpdateIdsForExtension,
} from '../core/version';
import { UpdateIdBadge } from './UpdateIdBadge';
import { UpdatePdfLinkButton } from './UpdatePdfViewerModal';

export const SpecialVersion: React.FC = () => {
  const { navigateToPage } = useWiki();
  const [repoInfo, setRepoInfo] = useState<GitHubRepoInfo | null>(null);
  const [commits, setCommits] = useState<GitHubCommit[]>([]);
  const [extensions, setExtensions] = useState<WikiExtensionDoc[]>([]);
  const [loadingCommits, setLoadingCommits] = useState(true);
  const [copiedVersion, setCopiedVersion] = useState(false);
  const [specSearch, setSpecSearch] = useState('');
  const [specKindFilter, setSpecKindFilter] = useState<string>('all');

  const specKinds = useMemo(
    () => Array.from(new Set(UPDATE_FEATURE_SPECS.map(s => s.kind))),
    []
  );

  const filteredSpecs = useMemo(() => {
    const q = specSearch.trim().toLowerCase();
    return UPDATE_FEATURE_SPECS.filter(spec => {
      if (specKindFilter !== 'all' && spec.kind !== specKindFilter) return false;
      if (!q) return true;
      return (
        spec.updateId.toLowerCase().includes(q) ||
        spec.featureName.toLowerCase().includes(q) ||
        spec.specification.toLowerCase().includes(q) ||
        spec.kind.toLowerCase().includes(q)
      );
    });
  }, [specSearch, specKindFilter]);

  const handleCopyVersion = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(WIKI_SITE_VERSION).then(() => {
        setCopiedVersion(true);
        setTimeout(() => setCopiedVersion(false), 1800);
      });
    }
  };

  const renderUpdateIdBadge = (code: string, tone: 'teal' | 'blue' = 'teal') => (
    <UpdateIdBadge id={code} tone={tone} />
  );

  useEffect(() => {
    fetchWikiRepoInfo().then(info => setRepoInfo(info));
    fetchRecentCommits()
      .then(list => setCommits(list))
      .finally(() => setLoadingCommits(false));
    const unsubscribe = subscribeToExtensions(list => setExtensions(list));
    return () => unsubscribe();
  }, []);

  return (
    <div className="py-2">
      {/* Title */}
      <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-2 mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Info className="w-6 h-6 text-blue-600" />
            <span>Versão do sistema</span>
          </h1>
          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            Informações técnicas sobre o WikiWazzimaGiygg, identificação oficial do Wiki-Site, repositório GitHub e Firestore.
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-xs">
          <Tag className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span className="text-gray-600 dark:text-gray-300 font-medium">Versão Wiki-Site:</span>
          <span className="font-mono font-bold text-[#0645ad] dark:text-[#6ba4ff]">{WIKI_SITE_VERSION}</span>
          <button
            type="button"
            onClick={handleCopyVersion}
            title="Copiar identificador de versão"
            className="ml-1 p-1 rounded hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 cursor-pointer"
          >
            {copiedVersion ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Official Wiki-Site Version Identification Card */}
      <div className="mb-5 p-3.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900/90 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">
              Identificação Oficial do Wiki-Site
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif font-bold text-base text-gray-900 dark:text-gray-100">
                {WIKI_VERSION_INFO.siteName}
              </span>
              <span className="font-mono font-bold text-sm px-2 py-0.5 rounded bg-[#3366cc] text-white">
                {WIKI_VERSION_INFO.releaseLabel}
              </span>
              <span className="text-gray-600 dark:text-gray-400 font-mono text-[11px]">
                ({WIKI_VERSION_INFO.domain})
              </span>
            </div>
            <div className="text-[11px] text-gray-600 dark:text-gray-400">
              {WIKI_VERSION_INFO.cycleLabel} • Meta de entrega: <strong>{WIKI_VERSION_INFO.deadline}</strong>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="px-2.5 py-1.5 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <div className="text-[10px] text-gray-500 dark:text-gray-400 uppercase">Série</div>
              <div className="font-mono font-bold text-gray-900 dark:text-gray-100">{WIKI_VERSION_INFO.series}</div>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <div className="text-[10px] text-gray-500 dark:text-gray-400 uppercase">Rótulo</div>
              <div className="font-mono font-bold text-gray-900 dark:text-gray-100">{WIKI_VERSION_INFO.buildCode}</div>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <div className="text-[10px] text-gray-500 dark:text-gray-400 uppercase">Palavra Mágica</div>
              <div className="font-mono font-bold text-[#0645ad] dark:text-[#6ba4ff]">{'{{VERSÃO}}'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* WZW.1E.C System Updates — 30/12/2026 */}
      <div className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100">
            Central de Updates — WikiWazzimaGiygg (30/12/2026)
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {WZW_1E_C_UPDATES.length} registro(s) publicados · Série WZW.1E.C
            </span>
            <UpdatePdfLinkButton
              pdfUrl={UPDATE_PDF_2026_12_30}
              label="Abrir PDF de origem (30/12/2026)"
              title="Central de Updates — Relatório de Atualizações (30/12/2026)"
              compact
            />
          </div>
        </div>
        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2 font-semibold w-52">ID Update</th>
                <th className="p-2 font-semibold w-36">Projeto / Aba</th>
                <th className="p-2 font-semibold">Descrição</th>
                <th className="p-2 font-semibold w-24">Categoria</th>
                <th className="p-2 font-semibold w-28">Status</th>
                <th className="p-2 font-semibold w-36">Registrado em</th>
                <th className="p-2 font-semibold w-24">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {WZW_1E_C_UPDATES.map(item => (
                <tr key={item.code}>
                  <td className="p-2 whitespace-nowrap">{renderUpdateIdBadge(item.code, 'teal')}</td>
                  <td className="p-2 font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                    {item.project}
                  </td>
                  <td className="p-2 text-gray-800 dark:text-gray-200">{item.title}</td>
                  <td className="p-2 text-gray-700 dark:text-gray-300">{item.category}</td>
                  <td className="p-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold text-[10px] uppercase">
                      {item.status}
                    </span>
                  </td>
                  <td className="p-2 font-mono text-[11px] text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {item.registeredAt}
                  </td>
                  <td className="p-2 whitespace-nowrap">
                    {item.pdfUrl && (
                      <UpdatePdfLinkButton
                        pdfUrl={item.pdfUrl}
                        label="PDF"
                        title={`Central de Updates — 30/12/2026 (${item.code})`}
                        updateId={item.code}
                        compact
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* WZW.18.C System Updates — 24/12/2026 */}
      <div className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100">
            Central de Updates — WikiWazzimaGiygg (24/12/2026)
          </h2>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            5 registro(s) publicados · Série WZW.18.C
          </span>
        </div>
        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2 font-semibold w-44">ID Update</th>
                <th className="p-2 font-semibold w-36">Projeto / Aba</th>
                <th className="p-2 font-semibold">Descrição</th>
                <th className="p-2 font-semibold w-24">Categoria</th>
                <th className="p-2 font-semibold w-28">Status</th>
                <th className="p-2 font-semibold w-36">Registrado em</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {WZW_18_C_UPDATES.map(item => (
                <tr key={item.code}>
                  <td className="p-2 whitespace-nowrap">{renderUpdateIdBadge(item.code, 'teal')}</td>
                  <td className="p-2 font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                    {item.project}
                  </td>
                  <td className="p-2 text-gray-800 dark:text-gray-200">{item.title}</td>
                  <td className="p-2 text-gray-700 dark:text-gray-300">{item.category}</td>
                  <td className="p-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold text-[10px] uppercase">
                      {item.status}
                    </span>
                  </td>
                  <td className="p-2 font-mono text-[11px] text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {item.registeredAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* WZW.15.C System Updates — 21/12/2026 */}
      <div className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100">
            Central de Updates — WikiWazzimaGiygg (21/12/2026)
          </h2>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            3 registro(s) publicados · Série WZW.15.C
          </span>
        </div>
        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2 font-semibold w-44">ID Update</th>
                <th className="p-2 font-semibold w-36">Projeto / Aba</th>
                <th className="p-2 font-semibold">Descrição</th>
                <th className="p-2 font-semibold w-24">Categoria</th>
                <th className="p-2 font-semibold w-28">Status</th>
                <th className="p-2 font-semibold w-36">Registrado em</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {WZW_15_C_UPDATES.map(item => (
                <tr key={item.code}>
                  <td className="p-2 whitespace-nowrap">{renderUpdateIdBadge(item.code, 'teal')}</td>
                  <td className="p-2 font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                    {item.project}
                  </td>
                  <td className="p-2 text-gray-800 dark:text-gray-200">{item.title}</td>
                  <td className="p-2 text-gray-700 dark:text-gray-300">{item.category}</td>
                  <td className="p-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold text-[10px] uppercase">
                      {item.status}
                    </span>
                  </td>
                  <td className="p-2 font-mono text-[11px] text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {item.registeredAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Especificação de Recursos por ID Update (WZW.15.C.1558.7EA) */}
      <div className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100">
            Especificação de Recursos Implementados por ID Update
          </h2>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-[#0645ad] dark:text-[#6ba4ff] border border-blue-200 dark:border-blue-800">
            WZW.15.C.1558.7EA · {filteredSpecs.length} recurso(s)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={specSearch}
              onChange={e => setSpecSearch(e.target.value)}
              placeholder="Buscar por ID Update, recurso ou descrição..."
              className="w-full pl-8 pr-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs text-gray-900 dark:text-gray-100"
            />
          </div>
          <select
            value={specKindFilter}
            onChange={e => setSpecKindFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs text-gray-900 dark:text-gray-100"
          >
            <option value="all">Todas as categorias ({UPDATE_FEATURE_SPECS.length})</option>
            {specKinds.map(k => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2 font-semibold w-44">ID Update</th>
                <th className="p-2 font-semibold w-52">Recurso Implementado</th>
                <th className="p-2 font-semibold w-36">Tipo</th>
                <th className="p-2 font-semibold">Especificação Técnica</th>
                <th className="p-2 font-semibold w-40">Acesso / Rota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredSpecs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-gray-500">
                    Nenhum recurso encontrado para o filtro atual.
                  </td>
                </tr>
              ) : (
                filteredSpecs.map(spec => (
                  <tr key={spec.updateId}>
                    <td className="p-2 whitespace-nowrap align-top">
                      <div>{renderUpdateIdBadge(spec.updateId, 'teal')}</div>
                      <div className="text-[10px] font-mono text-gray-500 mt-0.5">{spec.date}</div>
                    </td>
                    <td className="p-2 font-semibold text-gray-900 dark:text-gray-100 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{spec.featureName}</span>
                        <UpdateIdBadge id={spec.updateId} tone="blue" hidePdfLink />
                      </div>
                      {spec.extensionId && (
                        <div className="font-mono text-[10px] text-gray-500 font-normal mt-0.5">
                          ext: {spec.extensionId}
                        </div>
                      )}
                    </td>
                    <td className="p-2 align-top">
                      <span className="px-1.5 py-0.5 rounded bg-gray-200/70 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-[10px] font-medium whitespace-nowrap">
                        {spec.kind}
                      </span>
                    </td>
                    <td className="p-2 text-gray-700 dark:text-gray-300 leading-relaxed align-top">
                      {spec.specification}
                    </td>
                    <td className="p-2 align-top whitespace-nowrap space-y-1">
                      {spec.routeSlug ? (
                        <button
                          type="button"
                          onClick={() => navigateToPage(spec.routeSlug!)}
                          className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline inline-flex items-center gap-1 font-medium cursor-pointer"
                        >
                          <span>{spec.routeLabel || spec.routeSlug}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="text-gray-400 text-[11px] block">Núcleo / Auth</span>
                      )}
                      {spec.pdfUrl && (
                        <div>
                          <UpdatePdfLinkButton
                            pdfUrl={spec.pdfUrl}
                            label="PDF do Update"
                            title={`Central de Updates — ${spec.date} (${spec.updateId})`}
                            updateId={spec.updateId}
                            compact
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* WZW.14.C System Updates — 20/12/2026 */}
      <div className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100">
            Central de Updates — WikiWazzimaGiygg (20/12/2026)
          </h2>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            Exibição de IDs ativa · WZW.14.C.111644.7EA
          </span>
        </div>
        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2 font-semibold w-44">ID Update</th>
                <th className="p-2 font-semibold w-36">Projeto / Aba</th>
                <th className="p-2 font-semibold">Descrição</th>
                <th className="p-2 font-semibold w-24">Categoria</th>
                <th className="p-2 font-semibold w-28">Status</th>
                <th className="p-2 font-semibold w-36">Registrado em</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {WZW_14_C_UPDATES.map(item => (
                <tr key={item.code}>
                  <td className="p-2 whitespace-nowrap">{renderUpdateIdBadge(item.code, 'teal')}</td>
                  <td className="p-2 font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                    {item.project}
                  </td>
                  <td className="p-2 text-gray-800 dark:text-gray-200">{item.title}</td>
                  <td className="p-2 text-gray-700 dark:text-gray-300">{item.category}</td>
                  <td className="p-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold text-[10px] uppercase">
                      {item.status}
                    </span>
                  </td>
                  <td className="p-2 font-mono text-[11px] text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {item.registeredAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* WZW.13.C System Updates — 19/12/2026 */}
      <div className="mb-5">
        <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
          Central de Updates — WikiWazzimaGiygg (19/12/2026)
        </h2>
        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2 font-semibold w-44">ID Update</th>
                <th className="p-2 font-semibold w-36">Projeto / Aba</th>
                <th className="p-2 font-semibold">Descrição</th>
                <th className="p-2 font-semibold w-24">Categoria</th>
                <th className="p-2 font-semibold w-28">Status</th>
                <th className="p-2 font-semibold w-36">Registrado em</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {WZW_13_C_UPDATES.map(item => (
                <tr key={item.code}>
                  <td className="p-2 whitespace-nowrap">{renderUpdateIdBadge(item.code, 'teal')}</td>
                  <td className="p-2 font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                    {item.project}
                  </td>
                  <td className="p-2 text-gray-800 dark:text-gray-200">{item.title}</td>
                  <td className="p-2 text-gray-700 dark:text-gray-300">{item.category}</td>
                  <td className="p-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold text-[10px] uppercase">
                      {item.status}
                    </span>
                  </td>
                  <td className="p-2 font-mono text-[11px] text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {item.registeredAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* WZW.C.C System Updates — 12/12/2026 */}
      <div className="mb-5">
        <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
          Central de Updates — WikiWazzimaGiygg (12/12/2026)
        </h2>
        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2 font-semibold w-44">ID Update</th>
                <th className="p-2 font-semibold w-36">Projeto / Aba</th>
                <th className="p-2 font-semibold">Descrição</th>
                <th className="p-2 font-semibold w-24">Categoria</th>
                <th className="p-2 font-semibold w-28">Status</th>
                <th className="p-2 font-semibold w-36">Registrado em</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {WZW_C_C_UPDATES.map(item => (
                <tr key={item.code}>
                  <td className="p-2 whitespace-nowrap">{renderUpdateIdBadge(item.code, 'teal')}</td>
                  <td className="p-2 font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                    {item.project}
                  </td>
                  <td className="p-2 text-gray-800 dark:text-gray-200">{item.title}</td>
                  <td className="p-2 text-gray-700 dark:text-gray-300">{item.category}</td>
                  <td className="p-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold text-[10px] uppercase">
                      {item.status}
                    </span>
                  </td>
                  <td className="p-2 font-mono text-[11px] text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {item.registeredAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* WZM1.9 Update Cycle Changelog */}
      <div className="mb-5">
        <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
          {WIKI_VERSION_INFO.releaseLabel} — {WIKI_VERSION_INFO.cycleLabel}
        </h2>
        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2 font-semibold w-40">ID Update</th>
                <th className="p-2 font-semibold">Descrição</th>
                <th className="p-2 font-semibold w-28">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {WZM19_UPDATES.map(item => (
                <tr key={item.code}>
                  <td className="p-2 whitespace-nowrap">{renderUpdateIdBadge(item.code, 'blue')}</td>
                  <td className="p-2 text-gray-800 dark:text-gray-200">{item.title}</td>
                  <td className="p-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold text-[10px] uppercase">
                      Concluído
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Previous WC5.07 Update Cycle Changelog */}
      <div className="mb-5">
        <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
          Ciclo Anterior: Update WC5.07 do WikiWorldWeb — Ciclo de updates versão WC5.07 do WikiZero
        </h2>
        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 text-xs">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2 font-semibold w-40">Código</th>
                <th className="p-2 font-semibold">Implementação</th>
                <th className="p-2 font-semibold w-28">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {WC507_UPDATES.map(item => (
                <tr key={item.code}>
                  <td className="p-2 whitespace-nowrap">{renderUpdateIdBadge(item.code, 'blue')}</td>
                  <td className="p-2 text-gray-800 dark:text-gray-200">{item.title}</td>
                  <td className="p-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold text-[10px] uppercase">
                      Concluído
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Software Info Table */}
      <div className="space-y-6 text-xs">
        <div>
          <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
            Software instalado
          </h2>

          <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900">
            <table className="wikitable w-full text-left">
              <thead>
                <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                  <th className="p-2 font-semibold">Produto</th>
                  <th className="p-2 font-semibold">Versão</th>
                  <th className="p-2 font-semibold">Licença</th>
                  <th className="p-2 font-semibold">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                <tr>
                  <td className="p-2 font-bold text-blue-600">WikiWazzimaGiygg</td>
                  <td className="p-2 font-mono font-bold text-gray-900 dark:text-gray-100">{WIKI_SITE_VERSION}</td>
                  <td className="p-2">{WIKI_VERSION_INFO.license}</td>
                  <td className="p-2 text-gray-600 dark:text-gray-400">
                    Engine Wiki em TypeScript e Google Cloud Firestore em tempo real
                  </td>
                </tr>
                <tr>
                  <td className="p-2 font-medium">Repositório GitHub Oficial</td>
                  <td className="p-2 font-mono">{repoInfo?.default_branch || 'main'}</td>
                  <td className="p-2">{repoInfo?.license?.spdx_id || 'GPL-2.0'}</td>
                  <td className="p-2">
                    <a
                      href={OFFICIAL_REPO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                    >
                      <span>WazzimaGiygg/WikiWazzimaGiygg</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </td>
                </tr>
                <tr>
                  <td className="p-2 font-medium">Linguagem de Execução</td>
                  <td className="p-2 font-mono">TypeScript 5.8+ / Node.js</td>
                  <td className="p-2">Apache-2.0</td>
                  <td className="p-2 text-gray-600 dark:text-gray-400">
                    Tipagem estática rigorosa com suporte reativo em tempo real
                  </td>
                </tr>
                <tr>
                  <td className="p-2 font-medium">Banco de Dados</td>
                  <td className="p-2 font-mono">Google Cloud Firestore</td>
                  <td className="p-2">Cloud Firestore</td>
                  <td className="p-2 text-gray-600 dark:text-gray-400">
                    Armazenamento NoSQL e listeners onSnapshot em tempo real
                  </td>
                </tr>
                <tr>
                  <td className="p-2 font-medium">Interface Visual</td>
                  <td className="p-2 font-mono">React 19 + Vector Skin</td>
                  <td className="p-2">MIT / GPL</td>
                  <td className="p-2 text-gray-600 dark:text-gray-400">
                    Temas Vector Moderno (2022), Vector Clássico (2010) e Modo Escuro
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Extensions Table */}
        <div>
          <div className="flex items-center justify-between pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center gap-2">
              <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100">
                Extensões e módulos registrados ({extensions.length})
              </h2>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
                {extensions.filter(e => e.isActive).length} ativadas no Firebase
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigateToPage('Especial:Extensões')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded hover:bg-blue-100 transition-colors cursor-pointer"
            >
              <Blocks className="w-3.5 h-3.5" />
              <span>Gerenciar e testar no Especial:Extensões →</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900">
            <table className="wikitable w-full text-left">
              <thead>
                <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                  <th className="p-2 font-semibold">Extensão / Módulo</th>
                  <th className="p-2 font-semibold">Versão</th>
                  <th className="p-2 font-semibold">Categoria</th>
                  <th className="p-2 font-semibold">Status Firebase</th>
                  <th className="p-2 font-semibold">Descrição</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {extensions.map(ext => {
                  const extUpdateIds = getUpdateIdsForExtension(ext.id);
                  return (
                  <tr key={ext.id}>
                    <td className="p-2 font-medium text-blue-600">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigateToPage('Especial:Extensões')}
                          className="hover:underline text-left cursor-pointer"
                        >
                          {ext.name}
                        </button>
                        {extUpdateIds.map(uid => (
                          <UpdateIdBadge key={uid} id={uid} tone="teal" />
                        ))}
                      </div>
                    </td>
                    <td className="p-2 font-mono text-[11px] text-gray-600 dark:text-gray-400">
                      v{ext.version}
                    </td>
                    <td className="p-2 uppercase text-[10px] font-mono text-gray-500">
                      {ext.category}
                    </td>
                    <td className="p-2">
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${
                          ext.isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                        }`}
                      >
                        {ext.isActive ? 'Ativada' : 'Desativada'}
                      </span>
                    </td>
                    <td className="p-2 text-gray-600 dark:text-gray-400 text-[11px]">
                      {ext.description}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Git Repository Card */}
        {repoInfo && (
          <div className="p-4 bg-white dark:bg-gray-900 border border-blue-200 dark:border-blue-900 rounded shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-blue-600" />
                <span>Repositório GitHub Oficial: {repoInfo.full_name}</span>
              </h3>
              <a
                href={repoInfo.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
              >
                <span>Acessar no GitHub</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-3">{repoInfo.description}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <div className="font-bold text-base text-gray-900 dark:text-gray-100">
                  {repoInfo.stargazers_count}
                </div>
                <div className="text-[10px] text-gray-500 uppercase">Estrelas no GitHub</div>
              </div>
              <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <div className="font-bold text-base text-gray-900 dark:text-gray-100">
                  {repoInfo.forks_count}
                </div>
                <div className="text-[10px] text-gray-500 uppercase">Forks</div>
              </div>
              <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <div className="font-bold text-base text-gray-900 dark:text-gray-100">
                  {repoInfo.open_issues_count}
                </div>
                <div className="text-[10px] text-gray-500 uppercase">Issues Abertas</div>
              </div>
              <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <div className="font-bold text-base text-emerald-600">Online</div>
                <div className="text-[10px] text-gray-500 uppercase">Status da Conexão</div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Commits Stream */}
        <div>
          <div className="flex items-center justify-between pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
            <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
              <GitCommit className="w-4 h-4 text-blue-600" />
              <span>Recentes Updates do Repositório (WazzimaGiygg/WikiWazzimaGiygg)</span>
            </h2>
            <button
              type="button"
              onClick={() => navigateToPage('Especial:GitHubSync')}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
            >
              <span>Abrir Sincronizador Completo →</span>
            </button>
          </div>

          <div className="border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 overflow-hidden">
            {loadingCommits ? (
              <div className="p-4 text-center text-gray-500 flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                <span>Carregando commits recentes...</span>
              </div>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                {commits.map(commit => {
                  const [firstLine, ...rest] = commit.commit.message.split('\n');
                  return (
                    <li
                      key={commit.sha}
                      className="p-3 hover:bg-white dark:hover:bg-gray-800/60 flex flex-wrap items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 max-w-2xl">
                        {commit.author?.avatar_url ? (
                          <img
                            src={commit.author.avatar_url}
                            alt={commit.commit.author.name}
                            className="w-7 h-7 rounded-full border border-gray-300 dark:border-gray-700 shrink-0 mt-0.5"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                            {commit.commit.author.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.2 rounded border border-blue-200 dark:border-blue-900">
                              {commit.sha}
                            </span>
                            <span className="font-semibold text-gray-900 dark:text-gray-100">
                              {firstLine}
                            </span>
                          </div>
                          {rest.length > 0 && rest.join('\n').trim() && (
                            <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-1 whitespace-pre-line bg-gray-50 dark:bg-gray-800/80 p-1.5 rounded border border-gray-200 dark:border-gray-700">
                              {rest.join('\n').trim()}
                            </p>
                          )}
                          <div className="text-[10px] text-gray-500 mt-1">
                            Commit realizado por <span className="font-medium text-gray-700 dark:text-gray-300">{commit.commit.author.name}</span> em{' '}
                            {new Date(commit.commit.author.date).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      </div>

                      <a
                        href={commit.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-medium shrink-0"
                      >
                        <span>Ver commit</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
