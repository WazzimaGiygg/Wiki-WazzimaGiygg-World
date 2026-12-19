export const WIKI_SITE_VERSION = 'WZM1.9';
export const WIKI_SITE_NAME = 'WikiWazzimaGiygg';
export const WIKI_SITE_DOMAIN = 'wikiwazzimagiygg.wazzimagiygg.com';
export const WIKI_VERSION_LABEL = 'Update WZM1.9';
export const WIKI_CYCLE_LABEL = 'Ciclo de updates versão WZM1.9';
export const WIKI_CYCLE_DEADLINE = '10/12/2026';

export interface WikiUpdateChangelogItem {
  code: string;
  title: string;
  status: 'implementado';
}

export interface WzwSystemUpdateItem {
  code: string;
  project: string;
  title: string;
  category: string;
  status: string;
  registeredAt: string;
}

export const WZW_13_C_UPDATES: WzwSystemUpdateItem[] = [
  {
    code: 'WZW.13.C.1112.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Correção do aviso de instalação PWA (beforeinstallpromptevent.preventDefault()), ajuste do cabeçalho Cross-Origin-Opener-Policy para popup de login (window.closed / window.close) e tratamento resiliente para ausência de rota (404) em /api/auth/totp/session e /api/auth/totp/verify',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '19/12/2026, 11:12',
  },
  {
    code: 'WZW.13.C.1110.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Correção no momento do login por Google Autenticator, no qual acontecia erro ao inserir o código (compatibilidade em deploy estático via Web Crypto API, tolerância a diferença de relógio e renovação automática de token)',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '19/12/2026, 11:10',
  },
];

export const WZW_C_C_UPDATES: WzwSystemUpdateItem[] = [
  {
    code: 'WZW.C.C.2144.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Amadurecimento na segurança da Wiki',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '12/12/2026, 21:49',
  },
  {
    code: 'WZW.C.C.2137.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Implementação de mais infobox ainda não cadastrados',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '12/12/2026, 21:42',
  },
];

export const WZM19_UPDATES: WikiUpdateChangelogItem[] = [
  {
    code: 'WZM1.9.1DU.42',
    title:
      'Bots de verificação automática de duplicados, vandalismo e ausência de critério enciclopédico com inserção da predefinição superior "O conteúdo tem que ser reavaliado"',
    status: 'implementado',
  },
  {
    code: 'WZM1.9.1RP.42',
    title:
      'Notificação automática na página de discussão do usuário sempre que qualquer ação ocorre em artigos criados por ele (como eliminação rápida, proteção ou revisão) ou em medidas administrativas contra a conta (como bloqueio, direitos, CheckUser, ArbCom ou UCoC)',
    status: 'implementado',
  },
  {
    code: 'WZM1.9.7Q.42',
    title: 'Ciclo de updates versão WZM1.9',
    status: 'implementado',
  },
];

export const WC507_UPDATES: WikiUpdateChangelogItem[] = [
  {
    code: 'WC5.07.1KW.00',
    title:
      'Importação em tempo real de artigos mais acessados e mais citados em repositórios científicos (SciELO, DOAJ, Europe PMC, Crossref e OpenAlex)',
    status: 'implementado',
  },
  {
    code: 'WC5.07.LY.00',
    title:
      'Padronização de todos os updates e importações para o Markdown/Wikitexto nativo do Wiki',
    status: 'implementado',
  },
  {
    code: 'WC5.07.PA.00',
    title:
      'Importação e adaptação de artigos de wikis externos (exceto Wikipédia) para o Wiki-site',
    status: 'implementado',
  },
  {
    code: 'WC5.07.MH.00',
    title:
      'Sistema completo de referências em todos os artigos gerados nos formatos ABNT, APA, Vancouver, MLA, Chicago, IEEE, Harvard, BibTeX, RIS e Wiki',
    status: 'implementado',
  },
  {
    code: 'WC5.07.B4.00',
    title: 'Ciclo de updates versão WC5.07 do WikiZero',
    status: 'implementado',
  },
  {
    code: 'WC5.07.TH.00',
    title: 'Rótulo final de lançamento consolidado até 10/12/2026: Update WC5.07 do WikiWorldWeb',
    status: 'implementado',
  },
];

export const WIKI_VERSION_INFO = {
  version: WIKI_SITE_VERSION,
  releaseLabel: WIKI_VERSION_LABEL,
  cycleLabel: WIKI_CYCLE_LABEL,
  deadline: WIKI_CYCLE_DEADLINE,
  series: 'WZM1.9',
  buildCode: 'WZM1.9.7Q.42',
  siteName: WIKI_SITE_NAME,
  domain: WIKI_SITE_DOMAIN,
  engine: 'WikiWazzimaGiygg TS (MediaWiki + Firebase Firestore)',
  license: 'GPL-2.0-or-later',
} as const;
