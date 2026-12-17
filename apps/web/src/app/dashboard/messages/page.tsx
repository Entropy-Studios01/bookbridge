'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Send } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { DashboardShell } from '@/components/dashboard-shell';
import { EmptyState, ErrorBanner, LoadingSpinner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { ConversationItem, MessageItem } from '@/lib/types';

function MessagesContent() {
  const { user } = useAuth();
  const params = useSearchParams();
  const initialId = params.get('conversationId');

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialId);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    bookbridgeApi
      .getConversations()
      .then((rows) => {
        if (!active) return;
        setConversations(rows);
        if (!selectedId && rows[0]) {
          setSelectedId(rows[0].id);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load chats');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, user]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    bookbridgeApi
      .getMessages(selectedId)
      .then((rows) => {
        if (active) setMessages(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load messages');
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !text.trim()) return;
    setSending(true);
    setError(null);
    try {
      const created = await bookbridgeApi.sendMessage(selectedId, text.trim());
      setMessages((prev) => [...prev, created]);
      setText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-4">
      {error ? <ErrorBanner message={error} /> : null}
      {conversations.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Open any book listing and click Chat to coordinate pickup or ask questions safely inside BOOKBRIDGE."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="bookbridge-card divide-y divide-paper-200 overflow-hidden md:col-span-4">
            {conversations.map((conv) => {
              const other =
                conv.ownerId === user?.id ? conv.buyerOrRequester.name : conv.owner.name;
              const active = conv.id === selectedId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedId(conv.id)}
                  className={`w-full p-4 text-left transition-colors ${
                    active ? 'bg-brand-50' : 'hover:bg-paper-50'
                  }`}
                >
                  <div className="text-sm font-semibold text-ink-900">{other}</div>
                  <div className="mt-0.5 truncate text-xs text-brand-600">
                    {conv.listing.title}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bookbridge-card flex h-[480px] flex-col md:col-span-8">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m) => {
                const mine = m.senderId === user?.id;
                return (
                  <div
                    key={m.id}
                    className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-xl px-3.5 py-2 text-sm ${
                        mine
                          ? 'bg-brand-600 text-white'
                          : 'border border-paper-200 bg-paper-50 text-ink-900'
                      }`}
                    >
                      <p>{m.messageText}</p>
                      <span
                        className={`mt-1 block text-[10px] ${
                          mine ? 'text-white/80' : 'text-ink-500'
                        }`}
                      >
                        {new Date(m.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="flex gap-2 border-t border-paper-200 p-3"
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a message (keep phone numbers private)..."
                className="bookbridge-input"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="bookbridge-btn-primary shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <DashboardShell
      title="Messages"
      subtitle="Participant-only in-app chat linked to each book listing."
    >
      <Suspense fallback={<LoadingSpinner />}>
        <MessagesContent />
      </Suspense>
    </DashboardShell>
  );
}
