import { ExtensionDefinition } from './types';

export const echoExtension: ExtensionDefinition = {
  id: 'echo',
  name: 'Echo (Notificações)',
  category: 'admin',
  version: '1.2.0-ts',
  authors: ['Andrew Garrett', 'Ryan Kaldari', 'Benny Situ'],
  description: 'Sistema centralizado de notificações e alertas em tempo real sobre menções, reversões e mensagens.',
  url: 'https://www.mediawiki.org/wiki/Extension:Echo',
  gitTag: 'REL1_42-ts',
  license: 'GPL-2.0-or-later',
  hooks: ['BeforePageDisplay', 'PersonalUrls'],
  exampleWikitext: 'Alerta de nova mensagem na página de discussão ou menção @Pedro.',
  defaultActive: true,
  installedVia: 'code',
};

export const checkUserExtension: ExtensionDefinition = {
  id: 'checkuser',
  name: 'CheckUser',
  category: 'admin',
  version: '2.4.0-ts',
  authors: ['Tim Starling', 'Aaron Schulz'],
  description: 'Ferramenta de investigação para burocratas e verificadores auditarem endereços IP e histórico de contas fraudulentas.',
  url: 'https://www.mediawiki.org/wiki/Extension:CheckUser',
  gitTag: 'REL1_42-ts',
  license: 'GPL-2.0-or-later',
  hooks: ['SpecialPage_initList', 'RecentChange_save'],
  exampleWikitext: 'Permite aos burocratas correlacionar edições anônimas e contas múltiplas (sockpuppets).',
  defaultActive: true,
  installedVia: 'code',
};

export const abuseFilterExtension: ExtensionDefinition = {
  id: 'abuse-filter',
  name: 'AbuseFilter (Filtro de Edições)',
  category: 'admin',
  version: '1.3.0-ts',
  authors: ['Andrew Garrett', 'Victor Vasiliev'],
  description: 'Define regras heurísticas automatizadas para prevenir vandalismo, links maliciosos e edições em massa não autorizadas.',
  url: 'https://www.mediawiki.org/wiki/Extension:AbuseFilter',
  gitTag: 'REL1_42-ts',
  license: 'GPL-2.0-or-later',
  hooks: ['EditFilterMergedContent', 'PageSaveComplete'],
  exampleWikitext: 'Bloqueio preventivo de textos contendo padrões de spam ou remoção maciça de conteúdo.',
  defaultActive: true,
  installedVia: 'code',
};

export const botVerifierRecentExtension: ExtensionDefinition = {
  id: 'bot-verificador-recentes',
  name: 'Bot Verificador de Recentes',
  category: 'admin',
  version: '1.9.1-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZM1.9 Bots'],
  description:
    'Aplicativo executável que verifica automaticamente artigos editados recentemente (mudanças recentes e últimos dias) quanto a duplicidade, vandalismo e critério enciclopédico.',
  url: 'https://www.mediawiki.org/wiki/Manual:Bots',
  gitTag: 'WZM1.9.1DU.42',
  license: 'GPL-2.0-or-later',
  hooks: ['PageSaveComplete', 'RecentChange_save'],
  exampleWikitext: '{{Reavaliar_conteúdo|tipo=Sem critério|motivo=Verificação automática de artigos recentes|bot=BotVerificadorCritérios}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'PatrulhaRecentes.exe',
    executableScope: 'recent',
    executableSizeKb: 384,
    executableType: 'Aplicativo Executável (.exe)',
  },
};

export const botVerifierAllExtension: ExtensionDefinition = {
  id: 'bot-verificador-todos',
  name: 'Bot Verificador de Todos os Artigos',
  category: 'admin',
  version: '1.9.1-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZM1.9 Bots'],
  description:
    'Aplicativo executável de varredura integral sobre todos os artigos do domínio principal do Wiki, cruzando duplicados, vandalismo e critérios com notificação aos autores.',
  url: 'https://www.mediawiki.org/wiki/Manual:Bots',
  gitTag: 'WZM1.9.1DU.42',
  license: 'GPL-2.0-or-later',
  hooks: ['MaintenanceScript', 'BotPatrolFullScan'],
  exampleWikitext: '{{Reavaliar_conteúdo|tipo=Duplicado|motivo=Varredura completa em todo o acervo|bot=BotAntiDuplicados}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'PatrulhaCompleta.exe',
    executableScope: 'all',
    executableSizeKb: 640,
    executableType: 'Aplicativo Executável (.exe)',
  },
};

export const botAntiDuplicadosExtension: ExtensionDefinition = {
  id: 'bot-anti-duplicados',
  name: 'BotAntiDuplicados',
  category: 'admin',
  version: '1.9.1-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZM1.9 Bots'],
  description:
    'Aplicativo executável especializado em detectar sobreposição textual (shingles Jaccard) e títulos quase idênticos em todo o Wiki.',
  url: 'https://www.mediawiki.org/wiki/Manual:Bots',
  gitTag: 'WZM1.9.1DU.42',
  license: 'GPL-2.0-or-later',
  hooks: ['PageSaveComplete', 'BotPatrolFullScan'],
  exampleWikitext: '{{Reavaliar_conteúdo|tipo=Duplicado|motivo=Artigo com elevada sobreposição textual|bot=BotAntiDuplicados}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'BotAntiDuplicados.exe',
    executableScope: 'all',
    botAgent: 'BotAntiDuplicados',
    executableSizeKb: 256,
    executableType: 'Aplicativo Executável (.exe)',
  },
};

export const botAntiVandalismoExtension: ExtensionDefinition = {
  id: 'bot-anti-vandalismo',
  name: 'BotAntiVandalismo',
  category: 'admin',
  version: '1.9.1-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZM1.9 Bots'],
  description:
    'Aplicativo executável especializado em detectar branqueamento de páginas, linguagem imprópria, spam de links e código malicioso.',
  url: 'https://www.mediawiki.org/wiki/Manual:Bots',
  gitTag: 'WZM1.9.1DU.42',
  license: 'GPL-2.0-or-later',
  hooks: ['EditFilterMergedContent', 'PageSaveComplete'],
  exampleWikitext: '{{Reavaliar_conteúdo|tipo=Vandalismo|motivo=Padrões anômalos ou remoção em massa detectados|bot=BotAntiVandalismo}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'BotAntiVandalismo.exe',
    executableScope: 'recent',
    botAgent: 'BotAntiVandalismo',
    executableSizeKb: 292,
    executableType: 'Aplicativo Executável (.exe)',
  },
};

export const botVerificadorCriteriosExtension: ExtensionDefinition = {
  id: 'bot-verificador-criterios',
  name: 'BotVerificadorCritérios',
  category: 'admin',
  version: '1.9.1-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZM1.9 Bots'],
  description:
    'Aplicativo executável especializado em validar fontes verificáveis, tamanho mínimo enciclopédico, neutralidade e categorização.',
  url: 'https://www.mediawiki.org/wiki/Manual:Bots',
  gitTag: 'WZM1.9.1DU.42',
  license: 'GPL-2.0-or-later',
  hooks: ['PageSaveComplete', 'BotPatrolFullScan'],
  exampleWikitext: '{{Reavaliar_conteúdo|tipo=Sem critério|motivo=Artigo sem fontes verificáveis ou contextualização mínima|bot=BotVerificadorCritérios}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'BotVerificadorCritérios.exe',
    executableScope: 'all',
    botAgent: 'BotVerificadorCritérios',
    executableSizeKb: 274,
    executableType: 'Aplicativo Executável (.exe)',
  },
};

export const botVerificadorWikimediaExtension: ExtensionDefinition = {
  id: 'bot-verificador-wikimedia',
  name: 'BotVerificadorWikimedia',
  category: 'admin',
  version: '1.14.0-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZW.14.C.111618.7EA'],
  description:
    'Aplicativo executável que verifica artigos em busca de possível uso não permitido de dados da Wikimedia Foundation (Wikipédia, Wikimedia Commons, Wikidata etc.) e insere o alerta {{Alerta_Wikimedia}} no topo.',
  url: 'https://wikiwazzimagiygg.wazzimagiygg.com',
  gitTag: 'WZW.14.C.111618.7EA',
  license: 'GPL-2.0-or-later',
  hooks: ['PageSaveComplete', 'BotPatrolFullScan'],
  exampleWikitext:
    '{{Alerta_Wikimedia|motivo=Possível referência à Wikimedia Foundation detectada|bot=BotVerificadorWikimedia|id=WZW.14.C.111618.7EA}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'BotVerificadorWikimedia.exe',
    executableScope: 'all',
    botAgent: 'BotVerificadorWikimedia',
    executableSizeKb: 312,
    executableType: 'Aplicativo Executável (.exe)',
  },
};

export const botAntiSpamLinksExtension: ExtensionDefinition = {
  id: 'bot-antispam-links',
  name: 'BotAntiSpamLinks',
  category: 'admin',
  version: '1.18.0-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZW.18.C.1236.7EA'],
  description:
    'Aplicativo executável que detecta excesso de links externos, encurtadores suspeitos e domínios de alto risco de spam ao editar ou publicar artigos.',
  url: 'https://wikiwazzimagiygg.wazzimagiygg.com',
  gitTag: 'WZW.18.C.1236.7EA',
  license: 'GPL-2.0-or-later',
  hooks: ['PagePreSave', 'PageSaveComplete', 'BotPatrolFullScan'],
  exampleWikitext:
    '{{Possível_spam|motivo=Excesso de links externos ou encurtadores suspeitos|bots=BotAntiSpamLinks|id=WZW.18.C.1236.7EA}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'BotAntiSpamLinks.exe',
    executableScope: 'recent',
    botAgent: 'BotAntiSpamLinks',
    executableSizeKb: 268,
    executableType: 'Aplicativo Executável (.exe)',
  },
};

export const botAntiSpamPromocionalExtension: ExtensionDefinition = {
  id: 'bot-antispam-promocional',
  name: 'BotAntiSpamPromocional',
  category: 'admin',
  version: '1.18.0-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZW.18.C.1236.7EA'],
  description:
    'Aplicativo executável especializado em detectar propaganda, golpes financeiros, apostas, cripto-esquemas e chamadas comerciais indevidas.',
  url: 'https://wikiwazzimagiygg.wazzimagiygg.com',
  gitTag: 'WZW.18.C.1236.7EA',
  license: 'GPL-2.0-or-later',
  hooks: ['PagePreSave', 'PageSaveComplete', 'BotPatrolFullScan'],
  exampleWikitext:
    '{{Possível_spam|motivo=Conteúdo promocional ou comercial suspeito|bots=BotAntiSpamPromocional|id=WZW.18.C.1236.7EA}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'BotAntiSpamPromocional.exe',
    executableScope: 'all',
    botAgent: 'BotAntiSpamPromocional',
    executableSizeKb: 284,
    executableType: 'Aplicativo Executável (.exe)',
  },
};

export const botAntiSpamRepeticaoExtension: ExtensionDefinition = {
  id: 'bot-antispam-repeticao',
  name: 'BotAntiSpamRepetição',
  category: 'admin',
  version: '1.18.0-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZW.18.C.1236.7EA'],
  description:
    'Aplicativo executável que identifica keyword stuffing, frases repetidas em massa e pontuação abusiva típica de spam automatizado.',
  url: 'https://wikiwazzimagiygg.wazzimagiygg.com',
  gitTag: 'WZW.18.C.1236.7EA',
  license: 'GPL-2.0-or-later',
  hooks: ['PagePreSave', 'PageSaveComplete', 'BotPatrolFullScan'],
  exampleWikitext:
    '{{Possível_spam|motivo=Repetição artificial de palavras ou frases|bots=BotAntiSpamRepetição|id=WZW.18.C.1236.7EA}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'BotAntiSpamRepetição.exe',
    executableScope: 'recent',
    botAgent: 'BotAntiSpamRepetição',
    executableSizeKb: 242,
    executableType: 'Aplicativo Executável (.exe)',
  },
};

export const botAntiSpamContatoExtension: ExtensionDefinition = {
  id: 'bot-antispam-contato',
  name: 'BotAntiSpamContato',
  category: 'admin',
  version: '1.18.0-exe',
  authors: ['Equipe WikiWazzimaGiygg', 'WZW.18.C.1236.7EA'],
  description:
    'Aplicativo executável que detecta inserção não solicitada de telefones, WhatsApp, Telegram, e-mails ou chaves Pix em artigos enciclopédicos.',
  url: 'https://wikiwazzimagiygg.wazzimagiygg.com',
  gitTag: 'WZW.18.C.1236.7EA',
  license: 'GPL-2.0-or-later',
  hooks: ['PagePreSave', 'PageSaveComplete', 'BotPatrolFullScan'],
  exampleWikitext:
    '{{Possível_spam|motivo=Dados de contato comercial/spam inseridos no artigo|bots=BotAntiSpamContato|id=WZW.18.C.1236.7EA}}',
  defaultActive: true,
  installedVia: 'code',
  config: {
    isExecutableApp: true,
    executableFileName: 'BotAntiSpamContato.exe',
    executableScope: 'all',
    botAgent: 'BotAntiSpamContato',
    executableSizeKb: 256,
    executableType: 'Aplicativo Executável (.exe)',
  },
};
