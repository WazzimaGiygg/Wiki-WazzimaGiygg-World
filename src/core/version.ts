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

export const UPDATE_PDF_2026_12_30 =
  '/assets/aistudio/relatorio-updates-2026-12-30wikiwazzimagiygg_fd857087.pdf';
export const BACKGROUND_LOG_UPDATE_ID = 'WZW.1E.C.1314.7EA';
export const BACKGROUND_LOG_DOWNLOAD_UPDATE_ID = 'WZW.1E.C.131437.7EA';
export const RESOURCE_UPDATE_ID_DISPLAY_UPDATE_ID = 'WZW.1E.C.131444.7EA';
export const UPDATE_PDF_VIEWER_UPDATE_ID = 'WZW.1E.C.131452.7EA';

export interface WzwSystemUpdateItem {
  code: string;
  project: string;
  title: string;
  category: string;
  status: string;
  registeredAt: string;
  pdfUrl?: string;
}

export interface UpdateFeatureSpec {
  updateId: string;
  date: string;
  featureName: string;
  kind: 'Editor / Mídia' | 'Parser / Wikitexto' | 'Bot / Verificação' | 'Segurança / Auth' | 'Governança / Sistema' | 'Importação / Dados' | 'Interface / Versão';
  routeSlug?: string;
  routeLabel?: string;
  specification: string;
  extensionId?: string;
  pdfUrl?: string;
}

export const WZW_1E_C_UPDATES: WzwSystemUpdateItem[] = [
  {
    code: 'WZW.1E.C.131452.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Exibir o PDF do update no link dos updates relacionados ao PDF no qual deu origem ao UPDATE',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '30/12/2026, 13:15',
    pdfUrl: UPDATE_PDF_2026_12_30,
  },
  {
    code: 'WZW.1E.C.131444.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Exibir os recursos com o ID Update também',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '30/12/2026, 13:14',
    pdfUrl: UPDATE_PDF_2026_12_30,
  },
  {
    code: 'WZW.1E.C.131437.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Implementação de download de log de fundo por txt',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '30/12/2026, 13:14',
    pdfUrl: UPDATE_PDF_2026_12_30,
  },
  {
    code: 'WZW.1E.C.1314.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Implementar log de fundo que registra durante o tempo de uso, todas as ações, registros e informações possíveis, onde o usuário pode abrir o log para ver as informações por completo',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '30/12/2026, 13:14',
    pdfUrl: UPDATE_PDF_2026_12_30,
  },
];

export const WZW_18_C_UPDATES: WzwSystemUpdateItem[] = [
  {
    code: 'WZW.18.C.123750.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Implementação de categorias de imagens anexadas em JSON',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '24/12/2026, 12:37',
  },
  {
    code: 'WZW.18.C.123742.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Adicione mais coleções e subcoleções de uso exclusivo da administração',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '24/12/2026, 12:37',
  },
  {
    code: 'WZW.18.C.123730.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Implementação de categorias Wiki, e navegação geral por todas as páginas e artigos Wiki, igual à um navegador de arquivos, como acontece no sistema operacional',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '24/12/2026, 12:37',
  },
  {
    code: 'WZW.18.C.1237.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Permitir upload de imagens para ser inseridas nos artigos, as imagens serão gravadas em JSON e recompiladas quando forem usadas, o JSON final tem que dar menos de 1MB',
    category: 'Estrutura',
    status: 'Publicado',
    registeredAt: '24/12/2026, 12:37',
  },
  {
    code: 'WZW.18.C.1236.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Implementação de mais robôs de verificação de possíveis problemas de spam, ao editar e adicionar, se houver irregularidades, o robô alertará sobre a irregularidade, acaso o editor clicar em ignorar, será adicionado uma pré definição que o artigo pode ser spam, e a página de notificações da administração e burocrata será notificada, juntamente com a página de notificações do usuário',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '24/12/2026, 12:36',
  },
];

export const WZW_15_C_UPDATES: WzwSystemUpdateItem[] = [
  {
    code: 'WZW.15.C.1558.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Especificar recursos implementados pelo ID Update',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '21/12/2026, 15:58',
  },
  {
    code: 'WZW.15.C.155754.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Insira a opção de redimensionar a imagem',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '21/12/2026, 15:57',
  },
  {
    code: 'WZW.15.C.1557.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Implemente o aplicativo de editor de imagens, presente no diretório (https://github.com/WazzimaGiygg/Gerenciador-do-Ecossistema-WazzimaGiygg) para poder ser anexado no banco de dados e usado nos artigos e páginas, o json que é o arquivo de imagem exportado',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '21/12/2026, 15:57',
  },
];

export const UPDATE_FEATURE_SPECS: UpdateFeatureSpec[] = [
  {
    updateId: 'WZW.1E.C.131452.7EA',
    date: '30/12/2026',
    featureName: 'Visualizador de PDF nos Links de Updates',
    kind: 'Interface / Versão',
    routeSlug: 'Especial:Versão',
    routeLabel: 'Especial:Versão',
    specification:
      'Exibe link e visualizador modal embutido (com download direto) para o PDF original que deu origem aos updates registrados em Especial:Versão, Especial:Páginas_especiais e badges de ID Update.',
    pdfUrl: UPDATE_PDF_2026_12_30,
  },
  {
    updateId: 'WZW.1E.C.131444.7EA',
    date: '30/12/2026',
    featureName: 'Exibição de ID Update junto aos Recursos',
    kind: 'Interface / Versão',
    routeSlug: 'Especial:Versão',
    routeLabel: 'Especial:Versão',
    specification:
      'Exibe o selo de ID Update diretamente ao lado dos nomes dos recursos implementados, extensões registradas e páginas especiais.',
    pdfUrl: UPDATE_PDF_2026_12_30,
  },
  {
    updateId: 'WZW.1E.C.131437.7EA',
    date: '30/12/2026',
    featureName: 'Download do Log de Fundo em TXT',
    kind: 'Governança / Sistema',
    routeSlug: 'Especial:Log_de_Fundo',
    routeLabel: 'Especial:Log_de_Fundo',
    specification:
      'Permite exportar o log completo (ou filtrado) da sessão em arquivo .txt estruturado, com cabeçalho de diagnóstico, contagem por nível e redação automática de segredos.',
    pdfUrl: UPDATE_PDF_2026_12_30,
  },
  {
    updateId: 'WZW.1E.C.1314.7EA',
    date: '30/12/2026',
    featureName: 'Log de Fundo da Sessão (Ações e Registros)',
    kind: 'Governança / Sistema',
    routeSlug: 'Especial:Log_de_Fundo',
    routeLabel: 'Especial:Log_de_Fundo',
    specification:
      'Registra em segundo plano (memória + sessionStorage limitado, zero escritas no Firestore) navegações, cliques de interface, console, erros de execução, transições online/offline, eventos de rede/Firestore e detalhes expansíveis em página e modal próprios.',
    pdfUrl: UPDATE_PDF_2026_12_30,
  },
  {
    updateId: 'WZW.18.C.123750.7EA',
    date: '24/12/2026',
    featureName: 'Categorias de Imagens Anexadas em JSON',
    kind: 'Editor / Mídia',
    routeSlug: 'Especial:Carregar_arquivo',
    routeLabel: 'Especial:Carregar_arquivo',
    specification:
      'Seletor multi-categoria no envio de imagens JSON (Editor de Imagens, modal de edição de artigos e UploadWizard), gravação de categories em wiki_files e tags [[Categoria:...]] automáticas na página Ficheiro:, com 9 categorias dedicadas.',
    extensionId: 'wazzima-image-editor',
  },
  {
    updateId: 'WZW.18.C.123742.7EA',
    date: '24/12/2026',
    featureName: 'Coleções e Subcoleções Exclusivas da Administração',
    kind: 'Segurança / Auth',
    routeSlug: 'Especial:Coleções_Administrativas',
    routeLabel: 'Especial:Coleções_Administrativas',
    specification:
      'Novas coleções/subcoleções protegidas no Firestore sem leitura pública: admin_notifications (+ notes), admin_moderation_queue, admin_dossiers (+ entries e attachments), admin_policies_internal (+ revisions), admin_discussions/notes e admin_system_snapshots.',
  },
  {
    updateId: 'WZW.18.C.123730.7EA',
    date: '24/12/2026',
    featureName: 'Navegador de Arquivos Wiki (Estilo Sistema Operacional)',
    kind: 'Interface / Versão',
    routeSlug: 'Especial:Navegador_de_Arquivos',
    routeLabel: 'Especial:Navegador_de_Arquivos',
    specification:
      'Explorador estilo gerenciador de arquivos de SO para todas as páginas, artigos, categorias Wiki e imagens JSON: árvore lateral de pastas, barra de endereço breadcrumb, histórico voltar/subir, grade de ícones vs tabela detalhada, busca e painel de inspeção.',
  },
  {
    updateId: 'WZW.18.C.1237.7EA',
    date: '24/12/2026',
    featureName: 'Upload de Imagens Convertidas em JSON (< 1 MB) e Recompilação',
    kind: 'Editor / Mídia',
    routeSlug: 'Especial:Carregar_arquivo',
    routeLabel: 'Especial:Carregar_arquivo',
    specification:
      'Padronização Estrutural de Identificadores: conversão automática de imagens raster (PNG, JPEG, WebP, GIF, AVIF) para wazzima-paint-json/v1 estritamente abaixo de 1 MB, com recompilação automática ao exibir nos artigos e páginas Ficheiro:.',
    extensionId: 'upload-wizard',
  },
  {
    updateId: 'WZW.18.C.1236.7EA',
    date: '24/12/2026',
    featureName: 'Robôs Anti-Spam com Alerta Pré-Publicação e Notificações',
    kind: 'Bot / Verificação',
    routeSlug: 'Especial:Notificações_da_Administração',
    routeLabel: 'Especial:Notificações_da_Administração',
    specification:
      'Quatro novos bots executáveis (BotAntiSpamLinks, BotAntiSpamPromocional, BotAntiSpamRepetição e BotAntiSpamContato). Ao editar/adicionar, irregularidades exibem modal com opção de corrigir ou ignorar; ao ignorar, insere {{Possível_spam}}, notifica administração/burocrata e registra na página de notificações do usuário.',
    extensionId: 'bot-antispam-links',
  },
  {
    updateId: 'WZW.15.C.1558.7EA',
    date: '21/12/2026',
    featureName: 'Catálogo de Especificação de Recursos por ID Update',
    kind: 'Interface / Versão',
    routeSlug: 'Especial:Versão',
    routeLabel: 'Especial:Versão',
    specification:
      'Tabela pesquisável e filtrável que mapeia cada ID Update ao recurso implementado, categoria técnica, extensão associada e atalho direto para a página correspondente. Também exibido em selos no índice de páginas especiais.',
  },
  {
    updateId: 'WZW.15.C.155754.7EA',
    date: '21/12/2026',
    featureName: 'Redimensionamento de Imagens (Editor, Upload, Ficheiro e Parser)',
    kind: 'Parser / Wikitexto',
    routeSlug: 'Especial:Carregar_arquivo',
    routeLabel: 'Especial:Carregar_arquivo',
    specification:
      'Controles visuais de largura/altura (presets 120–800px, controle deslizante e campo customizado px ou LxApx) no modal de inserção de imagem do editor, redimensionamento real de pixels em canvas antes do upload, ajuste de tela/escala no Editor de Imagens e renderização fiel de WIDTHpx / WIDTHxHEIGHTpx no parser e em páginas Ficheiro:.',
    extensionId: 'upload-wizard',
  },
  {
    updateId: 'WZW.15.C.1557.7EA',
    date: '21/12/2026',
    featureName: 'Editor de Imagens WazzimaGiygg (wazzima-paint-json/v1)',
    kind: 'Editor / Mídia',
    routeSlug: 'Especial:Editor_de_Imagens',
    routeLabel: 'Especial:Editor_de_Imagens',
    specification:
      'Aplicativo Paint portado de Gerenciador-do-Ecossistema-WazzimaGiygg (lápis, pincel, borracha, balde flood fill, conta-gotas, texto, formas, seleção/movimento, rotação/espelhamento, desfazer/refazer, paleta clássica, exportação PNG/JPG/GIF/JSON). Permite anexar o arquivo .json exportado diretamente em wiki_files no Firestore com pré-visualização raster automática, usar em artigos via [[Ficheiro:Nome.json|thumb|...]] e reabrir para edição.',
    extensionId: 'wazzima-image-editor',
  },
  {
    updateId: 'WZW.14.C.111644.7EA',
    date: '20/12/2026',
    featureName: 'Exibição de IDs de Atualização com Cópia Rápida',
    kind: 'Interface / Versão',
    routeSlug: 'Especial:Extensões',
    routeLabel: 'Especial:Extensões',
    specification:
      'Badges clicáveis de cópia de ID Update nas telas de versão, extensões, bots e recursos implementados.',
  },
  {
    updateId: 'WZW.14.C.111618.7EA',
    date: '20/12/2026',
    featureName: 'Bot Verificador Wikimedia Foundation',
    kind: 'Bot / Verificação',
    routeSlug: 'Especial:Administração',
    routeLabel: 'Especial:Administração',
    specification:
      'Bot executável (recentes e varredura completa) que detecta uso não permitido de dados/conteúdo da Wikimedia Foundation e aplica automaticamente {{Alerta_Wikimedia}}.',
    extensionId: 'bot-verificador-wikimedia',
  },
  {
    updateId: 'WZW.14.C.111610.7EA',
    date: '20/12/2026',
    featureName: 'Predefinição de Vídeo YouTube Segura (Click-to-Load)',
    kind: 'Parser / Wikitexto',
    routeSlug: 'Especial:Predefinições',
    routeLabel: 'Especial:Predefinições',
    specification:
      'Predefinição {{YouTube}} e assistente no editor de artigos para incorporar URLs do YouTube com carregamento sob demanda (youtube-nocookie.com).',
    extensionId: 'templates-transclusion',
  },
  {
    updateId: 'WZW.13.C.1112.7EA',
    date: '19/12/2026',
    featureName: 'Correções de PWA, COOP e Rotas TOTP Resilientes',
    kind: 'Segurança / Auth',
    routeSlug: 'Especial:Aplicativo',
    routeLabel: 'Especial:Aplicativo',
    specification:
      'Ajuste do prompt de instalação PWA (beforeinstallprompt), cabeçalho Cross-Origin-Opener-Policy para popup de login e fallback em cliente para verificação 2FA TOTP.',
    extensionId: 'pwa-app',
  },
  {
    updateId: 'WZW.13.C.1110.7EA',
    date: '19/12/2026',
    featureName: 'Autenticação Google Authenticator (2FA TOTP Web Crypto)',
    kind: 'Segurança / Auth',
    specification:
      'Validação TOTP compatível com deploy estático via Web Crypto API, tolerância a diferença de relógio e renovação automática de sessão.',
  },
  {
    updateId: 'WZW.C.C.2144.7EA',
    date: '12/12/2026',
    featureName: 'Endurecimento de Segurança e Regras Firestore',
    kind: 'Segurança / Auth',
    routeSlug: 'Especial:Banco_de_Dados',
    routeLabel: 'Especial:Banco_de_Dados',
    specification:
      'Regras restritas por esquema, sanitização HTML/URL contra XSS, validação de uploads raster e proteção de rotas administrativas.',
  },
  {
    updateId: 'WZW.C.C.2137.7EA',
    date: '12/12/2026',
    featureName: 'Catálogo Expandido de Infoboxes Wiki',
    kind: 'Parser / Wikitexto',
    routeSlug: 'Especial:Predefinições',
    routeLabel: 'Especial:Predefinições',
    specification:
      'Novos modelos de infobox estruturados cadastrados para artigos enciclopédicos e páginas de usuário.',
    extensionId: 'templates-transclusion',
  },
  {
    updateId: 'WZM1.9.1DU.42',
    date: '10/12/2026',
    featureName: 'Bots Anti-Duplicados, Anti-Vandalismo e Critérios',
    kind: 'Bot / Verificação',
    routeSlug: 'Especial:Administração',
    routeLabel: 'Especial:Administração',
    specification:
      'Automação de patrulha editorial com marcação superior "O conteúdo tem que ser reavaliado".',
  },
  {
    updateId: 'WZM1.9.1RP.42',
    date: '10/12/2026',
    featureName: 'Notificações Automáticas na Discussão do Usuário',
    kind: 'Governança / Sistema',
    routeSlug: 'Especial:Conselho_de_Arbitragem',
    routeLabel: 'Especial:Conselho_de_Arbitragem',
    specification:
      'Alertas automáticos ao criador de páginas e contas afetadas por decisões administrativas, CheckUser, ArbCom ou UCoC.',
    extensionId: 'echo',
  },
  {
    updateId: 'WC5.07.1KW.00',
    date: '10/12/2026',
    featureName: 'Importador Científico e Dados Gerais (CSV/JSON/XML/MD)',
    kind: 'Importação / Dados',
    routeSlug: 'Especial:Importar_dados',
    routeLabel: 'Especial:Importar_dados',
    specification:
      'Importação de artigos científicos e dados estruturados diretamente para páginas Wiki com referências padronizadas.',
    extensionId: 'general-data-importer',
  },
];

export const WZW_14_C_UPDATES: WzwSystemUpdateItem[] = [
  {
    code: 'WZW.14.C.111644.7EA',
    project: 'WikiWazzimaGiygg',
    title: 'Exibição de cada ID de atualização, na melhoria implementadas no Wiki-site',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '20/12/2026, 11:16',
  },
  {
    code: 'WZW.14.C.111618.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Implementação de bot para verificação e inserção de alerta sobre possível uso não permitido de dados da Wikimedia Foundation que não é permitido no ecossistema WazzimaGiygg',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '20/12/2026, 11:16',
  },
  {
    code: 'WZW.14.C.111610.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Implementação de pré definição para inserir URL do Youtube nos artigos para abrir o player',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '20/12/2026, 11:16',
  },
  {
    code: 'WZW.14.C.1116.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Implementação de pré definição para inserir URL do Youtube nos artigos para abrir o player',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '20/12/2026, 11:15',
  },
  {
    code: 'WZW.14.C.1115.7EA',
    project: 'WikiWazzimaGiygg',
    title:
      'Implementação de pré definição para inserir URL do Youtube nos artigos para abrir o player',
    category: 'Sistema',
    status: 'Publicado',
    registeredAt: '20/12/2026, 11:15',
  },
];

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

export const UPDATE_PDF_SOURCES: Readonly<Record<string, { url: string; label: string }>> = {
  'WZW.1E.C.131452.7EA': {
    url: UPDATE_PDF_2026_12_30,
    label: 'Central de Updates — 30/12/2026 (WZW.1E.C)',
  },
  'WZW.1E.C.131444.7EA': {
    url: UPDATE_PDF_2026_12_30,
    label: 'Central de Updates — 30/12/2026 (WZW.1E.C)',
  },
  'WZW.1E.C.131437.7EA': {
    url: UPDATE_PDF_2026_12_30,
    label: 'Central de Updates — 30/12/2026 (WZW.1E.C)',
  },
  'WZW.1E.C.1314.7EA': {
    url: UPDATE_PDF_2026_12_30,
    label: 'Central de Updates — 30/12/2026 (WZW.1E.C)',
  },
};

export function getUpdatePdfForId(updateId?: string): { url: string; label: string } | null {
  if (!updateId) return null;
  return UPDATE_PDF_SOURCES[updateId] || null;
}

export function getUpdateIdsForExtension(extensionId: string, explicitIds?: string[]): string[] {
  const result = new Set<string>(explicitIds || []);
  for (const spec of UPDATE_FEATURE_SPECS) {
    if (spec.extensionId === extensionId) {
      result.add(spec.updateId);
    }
  }
  return Array.from(result);
}
