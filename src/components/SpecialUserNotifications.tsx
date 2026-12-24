import React, { useEffect, useState } from 'react';
import { Bell, ExternalLink, MessageSquare, ShieldAlert } from 'lucide-react';
import { TalkComment, WikiUser } from '../types/wiki';
import { subscribeToPageTalks } from '../services/wikiService';
import { slugify } from '../core/parser';
import { SPAM_BOTS_UPDATE_ID } from '../utils/spamAlert';
import { UpdateIdBadge } from './UpdateIdBadge';

interface SpecialUserNotificationsProps {
  currentUser: WikiUser | null;
  onNavigate: (slug: string, options?: { view?: 'read' | 'edit' | 'history' | 'talk' }) => void;
  onRequireLogin?: () => void;
}

export const SpecialUserNotifications: React.FC<SpecialUserNotificationsProps> = ({
  currentUser,
  onNavigate,
  onRequireLogin,
}) => {
  const [comments, setComments] = useState<TalkComment[]>([]);
  const [loading, setLoading] = useState(false);

  const talkSlug =
    currentUser && !currentUser.isAnonymous
      ? currentUser.userTalkSlug || slugify(`Discussão_Usuário:${currentUser.username}`)
      : null;

  useEffect(() => {
    if (!talkSlug) {
      setComments([]);
      return;
    }
    setLoading(true);
    const unsub = subscribeToPageTalks(talkSlug, list => {
      const sorted = [...list].sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
      setComments(sorted);
      setLoading(false);
    });
    return () => unsub();
  }, [talkSlug]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-200 dark:border-gray-700 pb-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-serif font-normal text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#0645ad] dark:text-[#6ba4ff]" />
            Minhas Notificações
          </h1>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Avisos pessoais de edições, decisões administrativas e alertas de robôs anti-spam vinculados à sua página de discussão de usuário.
          </p>
        </div>
        <UpdateIdBadge id={SPAM_BOTS_UPDATE_ID} />
      </div>

      {!currentUser || currentUser.isAnonymous ? (
        <div className="p-6 text-center rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 space-y-3">
          <p className="text-xs text-gray-700 dark:text-gray-300">
            Entre com sua conta Google para consultar suas notificações pessoais.
          </p>
          {onRequireLogin && (
            <button
              type="button"
              onClick={onRequireLogin}
              className="px-4 py-1.5 text-xs font-medium rounded bg-[#0645ad] text-white hover:bg-[#053586] cursor-pointer"
            >
              Entrar na conta
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {talkSlug && (
              <button
                type="button"
                onClick={() => onNavigate(talkSlug, { view: 'read' })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Abrir minha Página de Discussão completa
              </button>
            )}
            {(currentUser.isAdmin || currentUser.isBureaucrat) && (
              <button
                type="button"
                onClick={() => onNavigate('Especial:Notificações_da_Administração', { view: 'read' })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded bg-red-600 hover:bg-red-700 text-white cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Abrir Notificações da Administração e Burocrata
                <ExternalLink className="w-3 h-3" />
              </button>
            )}
          </div>

          {loading ? (
            <div className="p-6 text-center text-xs text-gray-500">Carregando notificações...</div>
          ) : comments.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded">
              Você ainda não possui notificações registradas.
            </div>
          ) : (
            <div className="space-y-2">
              {comments.map(c => {
                const isSpam = /spam/i.test(c.topicTitle) || /spam/i.test(c.content);
                return (
                  <div
                    key={c.id}
                    className={`p-3.5 rounded border text-xs space-y-1.5 ${
                      isSpam
                        ? 'border-red-300 bg-red-50/70 dark:bg-red-950/30 dark:border-red-800'
                        : 'border-gray-200 bg-white dark:bg-gray-900 dark:border-gray-700'
                    }`}
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-bold text-gray-900 dark:text-gray-100">{c.topicTitle}</span>
                      <span className="text-[10px] text-gray-500">
                        {new Date(c.timestamp).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                      {c.content}
                    </p>
                    <div className="text-[10px] text-gray-500">Enviado por: {c.author}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
