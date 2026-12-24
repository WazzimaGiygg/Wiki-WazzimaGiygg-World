import { UserGroup } from '../../types/wiki';

export type AdminExplorerTabTarget =
  | 'manage'
  | 'bots'
  | 'protected_pages'
  | 'logs'
  | 'users'
  | 'checkuser'
  | 'lgpd'
  | 'admin_discussion'
  | 'unblock'
  | 'arbcom'
  | 'ucoc'
  | 'seo'
  | 'database'
  | 'notifications'
  | 'vault';

export type SystemAdminFolderId =
  | 'sistema'
  | 'sistema/administracao'
  | 'sistema/administracao/arbcom'
  | 'sistema/administracao/checkuser'
  | 'sistema/administracao/desbloqueio'
  | 'sistema/administracao/lgpd'
  | 'sistema/administracao/emergencia'
  | 'sistema/administracao/direitos'
  | 'sistema/administracao/usuarios'
  | 'sistema/administracao/bots'
  | 'sistema/administracao/discussoes'
  | 'sistema/administracao/protegidas'
  | 'sistema/administracao/registros'
  | 'sistema/administracao/seo'
  | 'sistema/administracao/banco'
  | 'sistema/administracao/notificacoes'
  | 'sistema/administracao/colecoes_admin'
  | 'sistema/extensoes';

export type FolderSection = 'root' | 'pedidos' | 'configuracoes';

export interface AdminFolderMeta {
  id: SystemAdminFolderId;
  name: string;
  shortName: string;
  parentId: SystemAdminFolderId | null;
  section: FolderSection;
  description: string;
  fileHint: string;
  accentClass: string;
  targetTab?: AdminExplorerTabTarget;
  wikiPageSlug?: string;
  staffOnly?: boolean;
}

export const ADMIN_FOLDER_TREE: Record<SystemAdminFolderId, AdminFolderMeta> = {
  sistema: {
    id: 'sistema',
    name: 'Sistema',
    shortName: 'Sistema',
    parentId: null,
    section: 'root',
    description: 'Diretório principal do sistema WikiWazzimaGiygg',
    fileHint: 'Pastas principais',
    accentClass: 'text-amber-500',
  },
  'sistema/administracao': {
    id: 'sistema/administracao',
    name: 'Administração',
    shortName: 'Administração',
    parentId: 'sistema',
    section: 'root',
    description:
      'Explorador unificado da administração: pedidos, governança, permissões, bots, auditoria, SEO e banco de dados',
    fileHint: '13 pastas de sistema',
    accentClass: 'text-purple-600 dark:text-purple-400',
  },

  // --- Grupo 1: Pedidos, Governança & Plantão (5 pastas) ---
  'sistema/administracao/arbcom': {
    id: 'sistema/administracao/arbcom',
    name: 'Conselho de Arbitragem (ArbCom)',
    shortName: 'ArbCom',
    parentId: 'sistema/administracao',
    section: 'pedidos',
    description:
      'Petições arbitrais (.arb) e acórdãos publicados (.acordao) do Conselho de Arbitragem',
    fileHint: 'Documentos .arb · .acordao',
    accentClass: 'text-purple-600 dark:text-purple-400',
    targetTab: 'arbcom',
    wikiPageSlug: 'Wiki:Conselho_de_Arbitragem',
  },
  'sistema/administracao/checkuser': {
    id: 'sistema/administracao/checkuser',
    name: 'Gestão de Verificação de Contas & Correlação Automática',
    shortName: 'Verificação & Correlação',
    parentId: 'sistema/administracao',
    section: 'pedidos',
    description:
      'Pedidos de verificação (.chk) e dossiês de correlação automática de contas (.correl)',
    fileHint: 'Documentos .chk · .correl',
    accentClass: 'text-indigo-600 dark:text-indigo-400',
    targetTab: 'checkuser',
    wikiPageSlug: 'Especial:CheckUser',
  },
  'sistema/administracao/desbloqueio': {
    id: 'sistema/administracao/desbloqueio',
    name: 'Avaliação de Desbloqueio (Revisão de Sanções)',
    shortName: 'Desbloqueio / Sanções',
    parentId: 'sistema/administracao',
    section: 'pedidos',
    description:
      'Apelações de desbloqueio (.apelo) e revisões de sanções encerradas (.rev)',
    fileHint: 'Documentos .apelo · .rev',
    accentClass: 'text-blue-600 dark:text-blue-400',
    targetTab: 'unblock',
    wikiPageSlug: 'Wiki:Discussão_de_bloqueio',
  },
  'sistema/administracao/lgpd': {
    id: 'sistema/administracao/lgpd',
    name: 'Central de Solicitações de Exclusão (LGPD / Oversight)',
    shortName: 'Exclusão (LGPD / Oversight)',
    parentId: 'sistema/administracao',
    section: 'pedidos',
    description:
      'Protocolos LGPD Art. 18 (.lgpd) e remoções urgentes Oversight / Marco Civil (.ovr)',
    fileHint: 'Documentos .lgpd · .ovr',
    accentClass: 'text-emerald-600 dark:text-emerald-400',
    targetTab: 'lgpd',
    wikiPageSlug: 'Especial:Privacidade',
    staffOnly: true,
  },
  'sistema/administracao/emergencia': {
    id: 'sistema/administracao/emergencia',
    name: 'Contato de Emergência & Plantão 24/7',
    shortName: 'Emergência & Plantão 24/7',
    parentId: 'sistema/administracao',
    section: 'pedidos',
    description:
      'Ocorrências críticas de conduta/privacidade (.emg) e pautas de plantão interno (.plt)',
    fileHint: 'Documentos .emg · .plt',
    accentClass: 'text-rose-600 dark:text-rose-400',
    targetTab: 'ucoc',
    wikiPageSlug: 'Especial:Denúncias',
  },

  // --- Grupo 2: Configurações & Operação do Wiki (8 pastas) ---
  'sistema/administracao/direitos': {
    id: 'sistema/administracao/direitos',
    name: 'Atribuir Direitos & Permissões',
    shortName: 'Atribuir Direitos',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Definições e arquivos de privilégio dos grupos do sistema (Special:UserRights)',
    fileHint: 'Definições .grp',
    accentClass: 'text-purple-700 dark:text-purple-300',
    targetTab: 'manage',
  },
  'sistema/administracao/usuarios': {
    id: 'sistema/administracao/usuarios',
    name: 'Grupos & Diretório de Usuários',
    shortName: 'Grupos / Usuários',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Contas com privilégios especiais no Firestore e gestão de redefinição do Google Autenticador (2FA)',
    fileHint: 'Perfis .usr',
    accentClass: 'text-violet-600 dark:text-violet-400',
    targetTab: 'users',
  },
  'sistema/administracao/bots': {
    id: 'sistema/administracao/bots',
    name: 'Patrulha de Bots',
    shortName: 'Patrulha de Bots',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Aplicativos executáveis de patrulha automática e relatórios de artigos sinalizados para reavaliação',
    fileHint: 'Executáveis .bot · .rpt',
    accentClass: 'text-rose-600 dark:text-rose-400',
    targetTab: 'bots',
  },
  'sistema/administracao/discussoes': {
    id: 'sistema/administracao/discussoes',
    name: 'Discussão de Administradores',
    shortName: 'Discussão de Admins',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Atas, deliberações e votações internas entre administradores e burocratas',
    fileHint: 'Atas .ata · .vot',
    accentClass: 'text-indigo-600 dark:text-indigo-400',
    targetTab: 'admin_discussion',
    wikiPageSlug: 'Especial:Discussão_Administrativa',
    staffOnly: true,
  },
  'sistema/administracao/protegidas': {
    id: 'sistema/administracao/protegidas',
    name: 'Páginas Protegidas',
    shortName: 'Páginas Protegidas',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Páginas com bloqueio total ou semiproteção ativa e histórico imutável de alterações de proteção',
    fileHint: 'Arquivos .lock · .plog',
    accentClass: 'text-amber-600 dark:text-amber-400',
    targetTab: 'protected_pages',
  },
  'sistema/administracao/registros': {
    id: 'sistema/administracao/registros',
    name: 'Registo de Auditoria (Bureaucrat Log)',
    shortName: 'Registos (Audit Log)',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Trilha imutável de concessões e revogações de privilégios de utilizadores',
    fileHint: 'Registros .log',
    accentClass: 'text-slate-600 dark:text-slate-400',
    targetTab: 'logs',
  },
  'sistema/administracao/seo': {
    id: 'sistema/administracao/seo',
    name: 'SEO & Buscadores',
    shortName: 'SEO & Buscadores',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Configuração canônica, robots.txt, sitemap.xml, Search Console e dados estruturados Schema.org',
    fileHint: 'Configs .cfg · .xml · .jsonld',
    accentClass: 'text-sky-600 dark:text-sky-400',
    targetTab: 'seo',
  },
  'sistema/administracao/banco': {
    id: 'sistema/administracao/banco',
    name: 'Banco de Dados (Firebase) & Ferramentas',
    shortName: 'Banco de Dados / Tools',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Configurações globais, backup/restauração JSON, coleções Firestore, importadores e auditoria administrativa',
    fileHint: 'Configs .conf · .db · .app',
    accentClass: 'text-teal-600 dark:text-teal-400',
    targetTab: 'database',
  },
  'sistema/administracao/notificacoes': {
    id: 'sistema/administracao/notificacoes',
    name: 'Notificações da Administração e Burocrata',
    shortName: 'Notificações Admin',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Alertas de spam ignorados pelos editores, triagem administrativa e subcoleção de notas internas (WZW.18.C.1236.7EA)',
    fileHint: 'Alertas .notif · .note',
    accentClass: 'text-red-600 dark:text-red-400',
    targetTab: 'notifications',
    wikiPageSlug: 'Especial:Notificações_da_Administração',
    staffOnly: true,
  },
  'sistema/administracao/colecoes_admin': {
    id: 'sistema/administracao/colecoes_admin',
    name: 'Coleções e Subcoleções Exclusivas',
    shortName: 'Coleções Admin',
    parentId: 'sistema/administracao',
    section: 'configuracoes',
    description:
      'Dossiês confidenciais (+ entries/attachments), fila de moderação, políticas internas (+ revisions) e snapshots (WZW.18.C.123742.7EA)',
    fileHint: 'Dossiês .dos · .pol · .snap',
    accentClass: 'text-indigo-700 dark:text-indigo-400',
    targetTab: 'vault',
    wikiPageSlug: 'Especial:Coleções_Administrativas',
    staffOnly: true,
  },

  'sistema/extensoes': {
    id: 'sistema/extensoes',
    name: 'Extensões',
    shortName: 'Extensões',
    parentId: 'sistema',
    section: 'root',
    description: 'Atalho para o explorador de extensões e aplicativos executáveis de bots',
    fileHint: 'Especial:Extensões',
    accentClass: 'text-sky-600 dark:text-sky-400',
    wikiPageSlug: 'Especial:Extensões',
  },
};

export const REQUEST_FOLDER_IDS: SystemAdminFolderId[] = [
  'sistema/administracao/arbcom',
  'sistema/administracao/checkuser',
  'sistema/administracao/desbloqueio',
  'sistema/administracao/lgpd',
  'sistema/administracao/emergencia',
];

export const CONFIG_FOLDER_IDS: SystemAdminFolderId[] = [
  'sistema/administracao/notificacoes',
  'sistema/administracao/colecoes_admin',
  'sistema/administracao/direitos',
  'sistema/administracao/usuarios',
  'sistema/administracao/bots',
  'sistema/administracao/discussoes',
  'sistema/administracao/protegidas',
  'sistema/administracao/registros',
  'sistema/administracao/seo',
  'sistema/administracao/banco',
];

export const ALL_ADMIN_SUBFOLDER_IDS: SystemAdminFolderId[] = [
  ...REQUEST_FOLDER_IDS,
  ...CONFIG_FOLDER_IDS,
];

export const TAB_TO_FOLDER_ID: Record<AdminExplorerTabTarget, SystemAdminFolderId> = {
  arbcom: 'sistema/administracao/arbcom',
  checkuser: 'sistema/administracao/checkuser',
  unblock: 'sistema/administracao/desbloqueio',
  lgpd: 'sistema/administracao/lgpd',
  ucoc: 'sistema/administracao/emergencia',
  manage: 'sistema/administracao/direitos',
  users: 'sistema/administracao/usuarios',
  bots: 'sistema/administracao/bots',
  admin_discussion: 'sistema/administracao/discussoes',
  protected_pages: 'sistema/administracao/protegidas',
  logs: 'sistema/administracao/registros',
  seo: 'sistema/administracao/seo',
  database: 'sistema/administracao/banco',
  notifications: 'sistema/administracao/notificacoes',
  vault: 'sistema/administracao/colecoes_admin',
};

export interface AdminGroupDefinition {
  id: UserGroup;
  name: string;
  badgeClass: string;
  description: string;
  powers: string[];
}

export const AVAILABLE_ADMIN_GROUPS: AdminGroupDefinition[] = [
  {
    id: 'burocrata',
    name: 'Burocrata',
    badgeClass:
      'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    description:
      'Nível supremo de administração comunitária. Pode atribuir e revogar privilégios de todos os utilizadores, incluindo administradores, burocratas e robôs.',
    powers: [
      'Gerenciar direitos de usuários (Special:UserRights)',
      'Conceder/revogar status de Sysop e Burocrata',
      'Supervisão de auditorias',
    ],
  },
  {
    id: 'administrador',
    name: 'Administrador (Sysop)',
    badgeClass:
      'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    description:
      'Gestor operacional da wiki. Tem capacidade de bloquear editores nocivos, proteger páginas contra vandalismo e apagar artigos em desacordo.',
    powers: [
      'Bloquear usuários infratores',
      'Proteger e desproteger páginas',
      'Eliminar revisões e páginas',
    ],
  },
  {
    id: 'eliminador',
    name: 'Eliminador',
    badgeClass:
      'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    description:
      'Direito técnico voltado a fechar páginas para eliminação rápida e votações concluídas na comunidade.',
    powers: [
      'Eliminar artigos propostos',
      'Restaurar páginas apagadas por engano',
    ],
  },
  {
    id: 'reversor',
    name: 'Reversor (Rollbacker)',
    badgeClass:
      'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    description:
      'Ferramenta de combate ágil ao vandalismo. Permite reverter em um único clique sequências de edições de um mesmo colaborador.',
    powers: [
      'Reversão instantânea de edições consecutivas',
      'Marcação de sumários padronizados',
    ],
  },
  {
    id: 'autorrevisor',
    name: 'Autorrevisor',
    badgeClass:
      'bg-teal-100 text-teal-800 border-teal-300 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    description:
      'Editor experiente e com histórico confiável. Suas contribuições são automaticamente marcadas como patrulhadas nas Mudanças Recentes.',
    powers: [
      'Edições patrulhadas automaticamente',
      'Não polui filas de revisão',
    ],
  },
  {
    id: 'bot',
    name: 'Robô (Bot)',
    badgeClass:
      'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
    description:
      'Conta automatizada controlada por scripts ou agentes de sincronização. Suas edições não sobrecarregam o feed padrão.',
    powers: [
      'Ocultação padrão nas Mudanças Recentes',
      'Operações em lote de alta frequência',
    ],
  },
  {
    id: 'confirmado',
    name: 'Usuário confirmado',
    badgeClass:
      'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    description:
      'Conta verificada com permissão irrestrita para criar novos artigos e editar páginas sem restrição temporária.',
    powers: [
      'Criação ilimitada de páginas',
      'Edição de páginas semi-protegidas',
    ],
  },
  {
    id: 'bloqueado',
    name: 'Bloqueado (Restrito)',
    badgeClass:
      'bg-red-100 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
    description:
      'Usuário suspenso pela administração por infração de políticas ou vandalismo recorrente. Impedido de salvar alterações.',
    powers: [
      'Impedimento de salvar edições',
      'Impedimento de criar tópicos em discussões',
    ],
  },
];
