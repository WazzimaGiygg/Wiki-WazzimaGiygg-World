import { auth } from './firebase';
import type { AiAssistantRequest, AiAssistantResponse, AiQuotaInfo } from '../types/aiAssistant';

async function getIdToken(forceRefresh = false): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Entre com sua conta verificada para usar o Assistente de IA.');
  }
  return user.getIdToken(forceRefresh);
}

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchAiQuota(): Promise<AiQuotaInfo> {
  let token = await getIdToken();
  const doFetch = (idToken: string) =>
    fetch('/api/ai/quota', {
      method: 'GET',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });

  let res = await doFetch(token);
  if (res.status === 401) {
    token = await getIdToken(true);
    res = await doFetch(token);
  }

  const data = await parseJsonSafe<{ quota?: AiQuotaInfo; error?: string }>(res);
  if (!res.ok || !data?.quota) {
    throw new Error(
      data?.error || 'Não foi possível consultar a cota diária do Assistente de IA.'
    );
  }
  return data.quota;
}

export interface WikiAiCallResult {
  response: AiAssistantResponse;
}

export class WikiAiServiceError extends Error {
  public readonly status: number;
  public readonly quota?: AiQuotaInfo;

  constructor(message: string, status: number, quota?: AiQuotaInfo) {
    super(message);
    this.name = 'WikiAiServiceError';
    this.status = status;
    this.quota = quota;
  }
}

export async function callWikiAiAssistant(
  payload: AiAssistantRequest
): Promise<WikiAiCallResult> {
  let token = await getIdToken();
  const doFetch = (idToken: string) =>
    fetch('/api/ai/assistant', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });

  let res: Response;
  try {
    res = await doFetch(token);
    if (res.status === 401) {
      token = await getIdToken(true);
      res = await doFetch(token);
    }
  } catch {
    throw new WikiAiServiceError(
      'Servidor do Assistente de IA indisponível no momento. Tente novamente em instantes.',
      503
    );
  }

  const data = await parseJsonSafe<
    AiAssistantResponse & { error?: string; quota?: AiQuotaInfo }
  >(res);

  if (!res.ok || !data || !data.task) {
    throw new WikiAiServiceError(
      data?.error ||
        (res.status === 429
          ? 'Limite de utilização atingido. Aguarde antes de enviar outra solicitação.'
          : res.status === 403
          ? 'Verificação em duas etapas (2FA) ou permissão necessária para usar o Assistente de IA.'
          : 'Não foi possível concluir a assistência de IA agora.'),
      res.status,
      data?.quota
    );
  }

  return { response: data };
}
