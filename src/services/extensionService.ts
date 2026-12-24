import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  Unsubscribe,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { CODEBASE_EXTENSIONS, ExtensionDefinition, WikiExtensionDoc, WikiFileDoc } from '../extensions';
import { slugify } from '../core/parser';
import {
  MAX_FIRESTORE_COMBINED_MEDIA_BYTES,
  MAX_PAINT_JSON_BYTES,
  parseImportedPaintJson,
  recompilePaintJsonToDataUrl,
  WAZZIMA_PAINT_JSON_SCHEMA,
} from '../utils/paintProject';

export const WIKI_EXTENSIONS_COLLECTION = 'wiki_extensions';

let isSyncing = false;

/**
 * Sincroniza extensões adicionadas no diretório de código (/src/extensions)
 * para o banco de dados Firebase Firestore.
 * 
 * Se uma nova extensão for criada nos arquivos TypeScript, ela é automaticamente
 * inserida no Firestore. Se ela já existir no Firestore, o estado definido
 * pelo Burocrata (ativo/inativo) é respeitado e preservado!
 */
export async function syncCodebaseExtensionsToFirestore(
  canWrite = true
): Promise<{
  syncedCount: number;
  totalCodebase: number;
}> {
  if (isSyncing || !auth.currentUser || auth.currentUser.isAnonymous || !canWrite) {
    return { syncedCount: 0, totalCodebase: CODEBASE_EXTENSIONS.length };
  }
  isSyncing = true;

  try {
    const colRef = collection(db, WIKI_EXTENSIONS_COLLECTION);
    const snapshot = await getDocs(colRef);
    const existingDocIds = new Set<string>();
    snapshot.forEach(docSnap => {
      existingDocIds.add(docSnap.id);
    });

    let newlySynced = 0;

    for (const ext of CODEBASE_EXTENSIONS) {
      if (!existingDocIds.has(ext.id)) {
        // Nova extensão encontrada nos diretórios do código! Sincronizar para o Firestore
        const docRef = doc(db, WIKI_EXTENSIONS_COLLECTION, ext.id);
        const newDoc: WikiExtensionDoc = {
          id: ext.id,
          name: ext.name,
          category: ext.category,
          version: ext.version,
          authors: ext.authors,
          description: ext.description,
          url: ext.url,
          gitTag: ext.gitTag,
          license: ext.license,
          hooks: ext.hooks,
          exampleWikitext: ext.exampleWikitext,
          isActive: ext.defaultActive,
          installedVia: 'code',
          config: ext.config || {},
          updatedAt: new Date().toISOString(),
          updatedBy: 'Sincronizador Automático de Diretório (/src/extensions)',
        };

        await setDoc(docRef, newDoc);
        newlySynced++;
      } else {
        // Sync updated codebase metadata (such as version 5.0.0.XL.1) or missing default config keys
        // while preserving remote isActive and administrator-configured config flags (e.g., blazePlanEnabled)
        const docRef = doc(db, WIKI_EXTENSIONS_COLLECTION, ext.id);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data() as WikiExtensionDoc;
          const mergedConfig = ext.config
            ? { ...ext.config, ...(data.config || {}) }
            : data.config;
          const needsMetadataUpdate =
            data.version !== ext.version ||
            data.gitTag !== ext.gitTag ||
            data.name !== ext.name ||
            data.description !== ext.description ||
            (ext.config && !data.config);
          if (needsMetadataUpdate) {
            await setDoc(
              docRef,
              {
                name: ext.name,
                version: ext.version,
                gitTag: ext.gitTag,
                description: ext.description,
                hooks: ext.hooks,
                ...(mergedConfig ? { config: mergedConfig } : {}),
                updatedAt: new Date().toISOString(),
              },
              { merge: true }
            );
          }
        }
      }
    }

    return { syncedCount: newlySynced, totalCodebase: CODEBASE_EXTENSIONS.length };
  } catch (error) {
    console.warn('Erro ao sincronizar extensões do diretório para o Firestore:', error);
    return { syncedCount: 0, totalCodebase: CODEBASE_EXTENSIONS.length };
  } finally {
    isSyncing = false;
  }
}

/**
 * Inscrição em tempo real para a coleção de extensões no Firestore.
 * Qualquer alteração realizada por um burocrata reflete instantaneamente
 * em todas as sessões abertas.
 */
export function subscribeToExtensions(
  callback: (extensions: WikiExtensionDoc[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const colRef = collection(db, WIKI_EXTENSIONS_COLLECTION);

  return onSnapshot(
    colRef,
    snapshot => {
      const list: WikiExtensionDoc[] = [];
      snapshot.forEach(docSnap => {
        list.push(docSnap.data() as WikiExtensionDoc);
      });
      // Ordenação padrão: por categoria e depois por nome
      list.sort((a, b) => {
        if (a.category !== b.category) {
          return a.category.localeCompare(b.category);
        }
        return a.name.localeCompare(b.name);
      });
      callback(list);
    },
    error => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, WIKI_EXTENSIONS_COLLECTION);
      }
    }
  );
}

/**
 * Ativar ou desativar uma extensão no Firebase Firestore.
 * ESTRITAMENTE RESTRITO A BUROCRATAS.
 */
export async function toggleExtensionActiveInFirestore(
  extensionId: string,
  isActive: boolean,
  isBureaucrat: boolean,
  username: string
): Promise<void> {
  if (!isBureaucrat) {
    throw new Error('Apenas burocratas têm permissão para ativar ou desativar extensões na WikiWazzimaGiygg.');
  }

  const docPath = `${WIKI_EXTENSIONS_COLLECTION}/${extensionId}`;
  try {
    const docRef = doc(db, WIKI_EXTENSIONS_COLLECTION, extensionId);
    await updateDoc(docRef, {
      isActive,
      updatedAt: new Date().toISOString(),
      updatedBy: username,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

/**
 * Adicionar uma nova extensão personalizada no Firebase Firestore.
 * ESTRITAMENTE RESTRITO A BUROCRATAS.
 */
export async function createBureaucratExtension(
  extensionData: {
    name: string;
    category: WikiExtensionDoc['category'];
    version: string;
    authors: string[];
    description: string;
    url: string;
    gitTag?: string;
    license: string;
    hooks: string[];
    exampleWikitext?: string;
    isActive: boolean;
  },
  isBureaucrat: boolean,
  bureaucratUid: string,
  bureaucratName: string
): Promise<WikiExtensionDoc> {
  if (!isBureaucrat) {
    throw new Error('Apenas burocratas têm permissão para instalar e registrar novas extensões.');
  }

  const rawId = slugify(extensionData.name.toLowerCase().trim()) || `ext-${Date.now()}`;
  const id = rawId.startsWith('ext-') ? rawId : `ext-${rawId}`;
  const docPath = `${WIKI_EXTENSIONS_COLLECTION}/${id}`;

  try {
    const newDoc: WikiExtensionDoc = {
      ...extensionData,
      id,
      installedVia: 'bureaucrat',
      addedByUid: bureaucratUid,
      addedByName: bureaucratName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: bureaucratName,
    };

    const docRef = doc(db, WIKI_EXTENSIONS_COLLECTION, id);
    await setDoc(docRef, newDoc);
    return newDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

/**
 * Excluir uma extensão instalada por burocrata no Firebase.
 * ESTRITAMENTE RESTRITO A BUROCRATAS.
 */
export async function deleteBureaucratExtension(
  extensionId: string,
  isBureaucrat: boolean
): Promise<void> {
  if (!isBureaucrat) {
    throw new Error('Apenas burocratas têm autorização para remover extensões do sistema.');
  }

  const docPath = `${WIKI_EXTENSIONS_COLLECTION}/${extensionId}`;
  try {
    const docRef = doc(db, WIKI_EXTENSIONS_COLLECTION, extensionId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      return;
    }
    const data = snap.data() as WikiExtensionDoc;
    if (data.installedVia === 'code') {
      throw new Error('Extensões originadas do diretório do código (/src/extensions) não podem ser deletadas, apenas desativadas.');
    }
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/**
 * Atualiza o objeto de configurações (config) de uma extensão no Firestore.
 * Utilizado por administradores e burocratas para habilitar o Plano Blaze ($wgUploadWizardConfig).
 */
export async function updateExtensionConfigInFirestore(
  extensionId: string,
  newConfig: Record<string, any>,
  canConfigure: boolean,
  username: string
): Promise<void> {
  if (!canConfigure) {
    throw new Error('Apenas administradores ou burocratas podem alterar as configurações de extensões.');
  }

  const docPath = `${WIKI_EXTENSIONS_COLLECTION}/${extensionId}`;
  try {
    const docRef = doc(db, WIKI_EXTENSIONS_COLLECTION, extensionId);
    const existingSnap = await getDoc(docRef);
    const now = new Date().toISOString();

    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        config: newConfig,
        updatedAt: now,
        updatedBy: username,
      });
    } else {
      const codebaseDef = CODEBASE_EXTENSIONS.find(e => e.id === extensionId);
      if (!codebaseDef) {
        throw new Error(`Extensão "${extensionId}" não encontrada para inicialização.`);
      }
      const fullDoc: WikiExtensionDoc = {
        id: codebaseDef.id,
        name: codebaseDef.name,
        category: codebaseDef.category,
        version: codebaseDef.version,
        authors: codebaseDef.authors,
        description: codebaseDef.description,
        url: codebaseDef.url,
        gitTag: codebaseDef.gitTag,
        license: codebaseDef.license,
        hooks: codebaseDef.hooks,
        exampleWikitext: codebaseDef.exampleWikitext,
        isActive: codebaseDef.defaultActive,
        installedVia: 'code',
        config: newConfig,
        updatedAt: now,
        updatedBy: username,
      };
      await setDoc(docRef, fullDoc);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

/**
 * Verifica se o Plano Blaze está ativado nas configurações da extensão UploadWizard
 * (ou em qualquer extensão ativa do Wiki-site que possua a flag blazePlanEnabled).
 */
export function isBlazePlanActiveInExtensions(extensions: WikiExtensionDoc[]): boolean {
  if (!extensions || extensions.length === 0) return false;

  // 1. Procurar prioritariamente pela extensão UploadWizard
  const uploadWizard = extensions.find(e => e.id === 'upload-wizard');
  if (uploadWizard && uploadWizard.isActive) {
    if (uploadWizard.config && Boolean(uploadWizard.config.blazePlanEnabled)) {
      return true;
    }
  }

  // 2. Se qualquer outra extensão ativa possuir explicitamente blazePlanEnabled: true
  const anyBlazeExt = extensions.find(
    e => e.isActive && e.config && Boolean(e.config.blazePlanEnabled)
  );
  return Boolean(anyBlazeExt);
}

/**
 * Mescla as extensões sincronizadas do Firestore com as definições locais de CODEBASE_EXTENSIONS
 * garantindo que qualquer extensão recém-adicionada no código apareça imediatamente ativa por padrão.
 */
export function mergeExtensionsWithCodebase(remoteExtensions: WikiExtensionDoc[]): WikiExtensionDoc[] {
  const map = new Map<string, WikiExtensionDoc>();
  for (const ext of CODEBASE_EXTENSIONS) {
    map.set(ext.id, {
      id: ext.id,
      name: ext.name,
      category: ext.category,
      version: ext.version,
      authors: ext.authors,
      description: ext.description,
      url: ext.url,
      gitTag: ext.gitTag,
      license: ext.license,
      hooks: ext.hooks,
      exampleWikitext: ext.exampleWikitext,
      isActive: ext.defaultActive,
      installedVia: 'code',
      config: ext.config || {},
      updatedAt: '',
    });
  }
  for (const remote of remoteExtensions) {
    const codebase = map.get(remote.id);
    if (codebase && (remote.installedVia === 'code' || !remote.installedVia)) {
      map.set(remote.id, {
        ...codebase,
        isActive: remote.isActive,
        updatedAt: remote.updatedAt || codebase.updatedAt,
        updatedBy: remote.updatedBy || codebase.updatedBy,
        config: {
          ...(codebase.config || {}),
          ...(remote.config || {}),
        },
      });
    } else {
      map.set(remote.id, remote);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return a.name.localeCompare(b.name);
  });
}

/**
 * Verifica se uma extensão está ativa no Wiki-site (por padrão, todas vêm ativas).
 */
export function isExtensionEnabled(extensions: WikiExtensionDoc[], extensionId: string): boolean {
  const remote = extensions.find(e => e.id === extensionId);
  if (remote) return remote.isActive;
  const codebase = CODEBASE_EXTENSIONS.find(e => e.id === extensionId);
  return codebase ? codebase.defaultActive : true;
}

/**
 * Retorna a lista de IDs das extensões atualmente desativadas no Firestore.
 */
export function getDisabledExtensionIds(extensions: WikiExtensionDoc[]): string[] {
  return extensions.filter(e => !e.isActive).map(e => e.id);
}

/**
 * Ativa todas as extensões cadastradas (código-base e personalizadas) no Firestore.
 * ESTRITAMENTE RESTRITO A BUROCRATAS.
 */
export async function activateAllExtensionsInFirestore(
  extensions: WikiExtensionDoc[],
  isBureaucrat: boolean,
  username: string
): Promise<number> {
  if (!isBureaucrat) {
    throw new Error('Apenas burocratas têm permissão para ativar todas as extensões.');
  }

  let updated = 0;
  const merged = mergeExtensionsWithCodebase(extensions);
  for (const ext of merged) {
    if (!ext.isActive || !extensions.some(r => r.id === ext.id)) {
      const docRef = doc(db, WIKI_EXTENSIONS_COLLECTION, ext.id);
      await setDoc(
        docRef,
        {
          ...ext,
          isActive: true,
          updatedAt: new Date().toISOString(),
          updatedBy: username,
        },
        { merge: true }
      );
      updated++;
    }
  }
  return updated;
}

// ========================================================================
// REPOSITÓRIO DE ARQUIVOS E IMAGENS DA WIKI (wiki_files)
// ========================================================================
export const WIKI_FILES_COLLECTION = 'wiki_files';

export async function saveUploadedFile(params: {
  fileName: string;
  dataUrl: string;
  mimeType: string;
  size: number;
  description: string;
  license?: string;
  author: string;
  authorId: string;
  width?: number;
  height?: number;
  isPaintProject?: boolean;
  paintProjectJson?: string;
  categories?: string[];
  allowOverwrite?: boolean;
  isBureaucrat?: boolean;
}): Promise<WikiFileDoc> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação obrigatória para enviar arquivos na wiki.');
  }
  const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/avif'];
  const normalizedMime = (params.mimeType || '').toLowerCase();
  if (!allowedMimes.includes(normalizedMime)) {
    throw new Error('Formato de imagem não permitido. Envie apenas PNG, JPEG, WebP, GIF ou AVIF.');
  }
  if (!/^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i.test(params.dataUrl)) {
    throw new Error('Conteúdo de imagem inválido para gravação segura na wiki.');
  }
  if (!params.dataUrl || params.dataUrl.length > 940_000) {
    throw new Error(
      'O arquivo codificado excede o limite suportado pelo documento no Firestore (1 MB). Use uma imagem menor.'
    );
  }

  let validatedPaintJson: string | undefined;
  let isPaintProject = Boolean(params.isPaintProject);
  if (params.paintProjectJson !== undefined) {
    if (params.paintProjectJson.length === 0 || params.paintProjectJson.length > MAX_PAINT_JSON_BYTES) {
      throw new Error(
        `O JSON do editor de imagens excede o limite permitido (${Math.round(MAX_PAINT_JSON_BYTES / 1000)} KB).`
      );
    }
    const check = parseImportedPaintJson(params.paintProjectJson, params.fileName);
    if (!check.ok) {
      throw new Error(check.error);
    }
    validatedPaintJson = params.paintProjectJson;
    isPaintProject = true;
  }

  const totalPayloadSize = params.dataUrl.length + (validatedPaintJson ? validatedPaintJson.length : 0);
  if (totalPayloadSize > MAX_FIRESTORE_COMBINED_MEDIA_BYTES) {
    throw new Error(
      `A soma da pré-visualização com o arquivo JSON (${Math.round(totalPayloadSize / 1024)} KB) excede o limite de 1 MB do Firestore. Reduza a resolução da imagem.`
    );
  }

  const cleanName = params.fileName.trim().replace(/\s+/g, '_');
  const bareFileName = cleanName.replace(/^(Ficheiro:|File:|Imagem:|Image:)/i, '');
  const fileTitle = `Ficheiro:${bareFileName}`;
  const fileId = slugify(fileTitle);
  const now = new Date().toISOString();

  let ownerUid = auth.currentUser.uid;
  let isUpdatingExisting = false;
  const filePath = `${WIKI_FILES_COLLECTION}/${fileId}`;
  const docRef = doc(db, WIKI_FILES_COLLECTION, fileId);

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as WikiFileDoc;
      if (!params.allowOverwrite) {
        throw new Error(
          `Já existe um ficheiro chamado "${bareFileName}" na wiki. Marque "Atualizar ficheiro existente" ou escolha outro nome de destino.`
        );
      }
      if (!existingData.isPaintProject || !isPaintProject) {
        throw new Error(
          `Apenas projetos JSON editáveis (${WAZZIMA_PAINT_JSON_SCHEMA}) podem ser atualizados diretamente. Escolha outro nome de destino.`
        );
      }
      if (existingData.uploadedByUid !== auth.currentUser.uid && !params.isBureaucrat) {
        throw new Error(
          `Você só pode sobrescrever os projetos JSON enviados pela sua própria conta. Escolha outro nome para salvar uma cópia.`
        );
      }
      ownerUid = existingData.uploadedByUid || auth.currentUser.uid;
      isUpdatingExisting = true;
    }
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.startsWith('Já existe um ficheiro') ||
        error.message.startsWith('Apenas projetos JSON') ||
        error.message.startsWith('Você só pode sobrescrever'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, filePath);
  }

  const sanitizedCategories = Array.from(
    new Set(
      [
        ...(isPaintProject ? ['Imagens JSON do Editor'] : []),
        ...(params.categories || [])
          .map(c => c.replace(/[\[\]|{}\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80))
          .filter(Boolean),
      ]
    )
  ).slice(0, 12);

  const fileDoc: WikiFileDoc = {
    id: fileId,
    title: fileTitle,
    fileName: bareFileName,
    url: params.dataUrl,
    mimeType: params.mimeType,
    size: params.size,
    uploadedBy: params.author,
    uploadedByUid: ownerUid,
    description:
      params.description.trim() ||
      (isPaintProject
        ? `Imagem editável (${WAZZIMA_PAINT_JSON_SCHEMA}) anexada pelo Editor de Imagens`
        : 'Imagem carregada na wiki via UploadWizard'),
    license: params.license || 'CC BY-SA 4.0 / Domínio Público',
    timestamp: now,
    ...(typeof params.width === 'number' && params.width > 0 ? { width: params.width } : {}),
    ...(typeof params.height === 'number' && params.height > 0 ? { height: params.height } : {}),
    ...(isPaintProject ? { isPaintProject: true } : {}),
    ...(validatedPaintJson ? { paintProjectJson: validatedPaintJson } : {}),
    ...(sanitizedCategories.length > 0 ? { categories: sanitizedCategories } : {}),
  };

  try {
    await setDoc(docRef, fileDoc);
    // Cache immediately (and recompile full-res image from JSON if present)
    if (fileDoc.url) {
      cacheFileUrl(fileDoc.fileName, fileDoc.url);
      cacheFileUrl(fileDoc.title, fileDoc.url);
      cacheFileUrl(fileDoc.id, fileDoc.url);
    }
    if (fileDoc.paintProjectJson) {
      void recompileAndCacheFileDoc(fileDoc);
    }
  } catch (error) {
    handleFirestoreError(error, isUpdatingExisting ? OperationType.UPDATE : OperationType.CREATE, filePath);
  }

  // Também criar/atualizar a página canônica no namespace File em wiki_pages para que a página da imagem exista e seja visualizável!
  const pageDocRef = doc(db, 'wiki_pages', fileId);
  const formatRow = isPaintProject
    ? `| '''Formato Editável''' || <code>${WAZZIMA_PAINT_JSON_SCHEMA}</code> (JSON do Editor de Imagens — Update WZW.15.C.1557.7EA)\n|-\n`
    : '';
  const dimRow =
    fileDoc.width && fileDoc.height
      ? `| '''Dimensões''' || ${fileDoc.width} × ${fileDoc.height} px\n|-\n`
      : '';

  const pageCategories = Array.from(
    new Set(['Ficheiros da Wiki', 'Mídias Carregadas', ...sanitizedCategories])
  );
  const categoryWikitext = pageCategories.map(cat => `[[Categoria:${cat}]]`).join('\n');

  const pageContent = `== Resumo do Ficheiro ==
${fileDoc.description}

{| class="wikitable" style="width:100%; max-width:560px;"
! Detalhe !! Informação
|-
| '''Nome do Arquivo''' || <code>${fileDoc.fileName}</code>
|-
${formatRow}${dimRow}| '''Tipo de Pré-visualização''' || ${fileDoc.mimeType}
|-
| '''Tamanho''' || ${(fileDoc.size / 1024).toFixed(1)} KB
|-
${sanitizedCategories.length > 0 ? `| '''Categorias JSON''' || ${sanitizedCategories.map(c => `[[:Categoria:${c}|${c}]]`).join(', ')}\n|-\n` : ''}| '''${isUpdatingExisting ? 'Atualizado por' : 'Carregado por'}''' || [[Usuário:${params.author}|${params.author}]]
|-
| '''Licença''' || ${fileDoc.license}
|-
| '''${isUpdatingExisting ? 'Última Atualização' : 'Data de Envio'}''' || ${new Date().toLocaleDateString('pt-BR')}
|}

== Como Usar Este Ficheiro ==
Para incorporar este ficheiro em qualquer artigo da wiki (com redimensionamento opcional — Update WZW.15.C.155754.7EA), utilize a sintaxe:
<syntaxhighlight lang="text">
[[${fileTitle}|thumb|300px|Legenda da imagem]]
[[${fileTitle}|thumb|center|500px|Legenda maior]]
[[${fileTitle}|thumb|420x280px|Com largura e altura máximas]]
</syntaxhighlight>

${categoryWikitext}`;

  try {
    const existingPageSnap = isUpdatingExisting ? await getDoc(pageDocRef) : null;
    const prevCreatedAt = existingPageSnap?.exists() ? existingPageSnap.data()?.createdAt : undefined;
    const prevRevisionCount = existingPageSnap?.exists() ? Number(existingPageSnap.data()?.revisionCount || 1) : 0;

    await setDoc(
      pageDocRef,
      {
        slug: fileId,
        title: fileTitle,
        titleLower: fileTitle.toLowerCase(),
        namespace: 'File',
        content: pageContent,
        summary: isPaintProject
          ? `${isUpdatingExisting ? 'Atualização' : 'Anexo'} de imagem JSON editável: ${fileDoc.fileName}`
          : `Carregamento de nova imagem: ${fileDoc.fileName}`,
        author: params.author,
        authorId: auth.currentUser.uid,
        revisionCount: isUpdatingExisting ? prevRevisionCount + 1 : 1,
        latestRevisionId: `rev_upload_${Date.now()}`,
        categories: pageCategories,
        createdAt: prevCreatedAt || now,
        updatedAt: now,
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wiki_pages/${fileId}`);
  }

  return fileDoc;
}

export function subscribeToUploadedFiles(
  callback: (files: WikiFileDoc[]) => void,
  maxCount = 60
): Unsubscribe {
  const colRef = collection(db, WIKI_FILES_COLLECTION);
  const q = query(colRef, orderBy('timestamp', 'desc'), limit(maxCount));

  return onSnapshot(
    q,
    snapshot => {
      const files: WikiFileDoc[] = [];
      snapshot.forEach(docSnap => {
        const file = docSnap.data() as WikiFileDoc;
        files.push(file);
        if (file.url) {
          cacheFileUrl(file.fileName, file.url);
          cacheFileUrl(file.title, file.url);
          cacheFileUrl(file.id, file.url);
        }
        if (file.isPaintProject && file.paintProjectJson) {
          void recompileAndCacheFileDoc(file);
        }
      });
      callback(files);
    },
    error => {
      console.warn('Erro ao carregar lista de arquivos:', error);
      callback([]);
    }
  );
}

// Global in-memory cache of file URLs so parser and articles can resolve filenames to data URLs
const fileUrlMemoryCache = new Map<string, string>();
const recompiledFileKeys = new Set<string>();
const inFlightFileLoads = new Set<string>();

export function cacheFileUrl(key: string, url: string): void {
  if (!key || !url) return;
  const lower = key.toLowerCase();
  const stripped = lower.replace(/^(ficheiro:|file:|imagem:|image:)/i, '').replace(/_/g, ' ').trim();
  fileUrlMemoryCache.set(lower, url);
  fileUrlMemoryCache.set(lower.replace(/ /g, '_'), url);
  fileUrlMemoryCache.set(stripped, url);
  fileUrlMemoryCache.set(stripped.replace(/ /g, '_'), url);
}

export function getCachedFileUrl(nameOrSlug: string): string | undefined {
  if (!nameOrSlug) return undefined;
  const lower = nameOrSlug.toLowerCase();
  const stripped = lower.replace(/^(ficheiro:|file:|imagem:|image:)/i, '').replace(/_/g, ' ').trim();
  return (
    fileUrlMemoryCache.get(lower) ||
    fileUrlMemoryCache.get(lower.replace(/ /g, '_')) ||
    fileUrlMemoryCache.get(stripped) ||
    fileUrlMemoryCache.get(stripped.replace(/ /g, '_'))
  );
}

/**
 * Recompiles a stored `wazzima-paint-json/v1` document into a full-resolution dataURL
 * and replaces its thumbnail in the in-memory URL cache so articles/previews render it seamlessly.
 */
export async function recompileAndCacheFileDoc(file: WikiFileDoc): Promise<string | undefined> {
  if (!file.isPaintProject || !file.paintProjectJson) {
    return file.url;
  }
  const cacheKey = `${file.id}:${file.timestamp}:${file.size}`;
  if (recompiledFileKeys.has(cacheKey)) {
    return getCachedFileUrl(file.fileName) || file.url;
  }
  try {
    const compiled = await recompilePaintJsonToDataUrl(file.paintProjectJson, cacheKey);
    if (compiled?.dataUrl) {
      cacheFileUrl(file.fileName, compiled.dataUrl);
      cacheFileUrl(file.title, compiled.dataUrl);
      cacheFileUrl(file.id, compiled.dataUrl);
      recompiledFileKeys.add(cacheKey);
      return compiled.dataUrl;
    }
  } catch (err) {
    console.warn(`Erro ao recompilar imagem JSON ${file.fileName}:`, err);
  }
  return file.url;
}

/**
 * Ensures all wiki files referenced by an article/preview are fetched from Firestore
 * and, when stored as JSON (`wazzima-paint-json/v1`), recompiled to full resolution.
 * Returns the number of newly loaded or recompiled files so callers can refresh rendering.
 */
export async function ensureFilesLoadedAndRecompiled(fileNames: string[]): Promise<number> {
  if (!fileNames || fileNames.length === 0) return 0;
  const unique = Array.from(
    new Set(
      fileNames
        .map(name => name.replace(/^(ficheiro:|file:|imagem:|image:)/i, '').trim())
        .filter(Boolean)
    )
  ).slice(0, 50);

  let updatedCount = 0;

  await Promise.all(
    unique.map(async bareName => {
      const normalizedKey = slugify(`Ficheiro:${bareName}`);
      if (inFlightFileLoads.has(normalizedKey)) return;

      // Skip fetching if already recompiled in memory during this session
      const existingCached = getCachedFileUrl(bareName);
      if (existingCached) {
        const alreadyRecompiled = Array.from(recompiledFileKeys).some(k =>
          k.startsWith(`${normalizedKey}:`)
        );
        if (alreadyRecompiled) return;
      }

      inFlightFileLoads.add(normalizedKey);
      try {
        const docData = await getFileDoc(`Ficheiro:${bareName}`);
        if (!docData) return;
        if (docData.isPaintProject && docData.paintProjectJson) {
          const cacheKey = `${docData.id}:${docData.timestamp}:${docData.size}`;
          const wasDone = recompiledFileKeys.has(cacheKey);
          await recompileAndCacheFileDoc(docData);
          if (!wasDone) updatedCount += 1;
        } else if (!existingCached && docData.url) {
          updatedCount += 1;
        }
      } catch (err) {
        console.warn(`Erro ao carregar/recompilar ficheiro ${bareName}:`, err);
      } finally {
        inFlightFileLoads.delete(normalizedKey);
      }
    })
  );

  return updatedCount;
}

export async function getFileDoc(idOrTitle: string): Promise<WikiFileDoc | null> {
  try {
    const cleanId = slugify(idOrTitle);
    const docRef = doc(db, WIKI_FILES_COLLECTION, cleanId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as WikiFileDoc;
      if (data.url && !getCachedFileUrl(data.fileName)) {
        cacheFileUrl(data.fileName, data.url);
        cacheFileUrl(data.title, data.url);
        cacheFileUrl(data.id, data.url);
      }
      if (data.isPaintProject && data.paintProjectJson) {
        void recompileAndCacheFileDoc(data);
      }
      return data;
    }
  } catch (err) {
    console.warn(`Erro ao buscar ficheiro ${idOrTitle}:`, err);
  }
  return null;
}
