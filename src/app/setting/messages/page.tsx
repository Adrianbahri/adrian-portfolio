'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Mail,
  Calendar,
  Trash2,
  Loader2,
  MessageSquare,
  Inbox,
  ArrowLeft,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import DeleteModal from '@/components/Admin/DeleteModal';

interface InboxMessage {
  id: string;
  name: string;
  email: string;
  subject?: string;
  message: string;
  created_at: string;
}

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<InboxMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InboxMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else if (data) {
      setMessages(data as InboxMessage[]);
    }
    setLoading(false);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: deleteError } = await supabase
      .from('messages')
      .delete()
      .eq('id', deleteTarget.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      if (selectedMessage?.id === deleteTarget.id) setSelectedMessage(null);
      setDeleteTarget(null);
    }
    setDeleting(false);
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 gap-4 text-[#f1eee9]">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#27272a]">
        <div>
          <h1 className="text-xl font-semibold text-[#f1eee9]">Inbox Messages</h1>
          <p className="text-xs text-[#a1a1aa] mt-0.5">
            Messages submitted from the contact form on dri4n.com.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchMessages}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-2 px-3 py-1.5 rounded-[6px] border border-[#27272a] bg-[#151517] text-xs font-medium text-[#d4d4d8] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            size={13}
            aria-hidden="true"
            className={loading ? 'animate-spin' : ''}
          />
          <span>Refresh</span>
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[6px] bg-[#2a1215] border border-[#7f1d1d] text-[#fca5a5] text-xs flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={15} aria-hidden="true" className="shrink-0" />
            <span>Failed to load messages: {error}</span>
          </span>
          <button
            type="button"
            onClick={fetchMessages}
            className="underline underline-offset-4 font-medium hover:text-white cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
        {/* Messages List */}
        <section
          aria-label="Message list"
          className={cn(
            'bg-[#151517] border border-[#27272a] rounded-[8px] flex flex-col overflow-hidden min-h-[320px]',
            selectedMessage ? 'hidden lg:flex' : 'flex'
          )}
        >
          <div className="px-4 py-3 border-b border-[#27272a] flex items-center justify-between bg-[#1a1a1d]">
            <div className="flex items-center gap-2">
              <Inbox size={14} aria-hidden="true" className="text-[#ff5a3d]" />
              <h2 className="text-xs font-mono uppercase tracking-wider text-[#d4d4d8]">
                Messages
              </h2>
            </div>
            <span className="font-mono text-[11px] bg-[#27272a] px-2 py-0.5 rounded-[4px] text-[#d4d4d8]">
              {messages.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2.5 text-[#a1a1aa]">
                <Loader2 size={20} className="animate-spin text-[#ff5a3d]" aria-hidden="true" />
                <p className="font-mono text-[11px] uppercase tracking-wider">
                  Loading messages...
                </p>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center gap-2 text-[#a1a1aa]">
                <MessageSquare size={24} aria-hidden="true" className="text-[#71717a]" />
                <p className="text-sm font-medium text-[#f1eee9]">No messages yet</p>
                <p className="text-xs text-[#a1a1aa]">
                  New inquiries from your contact page will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#27272a]">
                {messages.map((msg) => {
                  const isSelected = selectedMessage?.id === msg.id;
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => setSelectedMessage(msg)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={cn(
                        'w-full text-left p-4 transition-colors hover:bg-[#1c1c1f] cursor-pointer relative',
                        isSelected && 'bg-[#1c1c1f]'
                      )}
                    >
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#ff5a3d]"
                        />
                      )}
                      <div className="flex justify-between items-start gap-2 mb-1">
                        <span className="text-sm font-medium text-[#f1eee9] truncate">
                          {msg.name}
                        </span>
                        <span className="font-mono text-[10px] text-[#a1a1aa] shrink-0">
                          {formatDate(msg.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-[#a1a1aa] truncate">{msg.email}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Message Detail */}
        <section
          aria-label="Message content"
          className={cn(
            'bg-[#151517] border border-[#27272a] rounded-[8px] overflow-hidden flex flex-col min-h-[320px]',
            selectedMessage ? 'flex' : 'hidden lg:flex'
          )}
        >
          {selectedMessage ? (
            <>
              <header className="p-4 sm:p-5 border-b border-[#27272a] bg-[#1a1a1d] space-y-3">
                <button
                  type="button"
                  onClick={() => setSelectedMessage(null)}
                  className="lg:hidden inline-flex min-h-[38px] items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#a1a1aa] hover:text-[#f1eee9] cursor-pointer"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>All messages</span>
                </button>
                <div className="flex justify-between items-start gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <h2 className="text-lg font-semibold text-[#f1eee9] truncate">
                      {selectedMessage.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#a1a1aa]">
                      <a
                        href={`mailto:${selectedMessage.email}`}
                        className="inline-flex items-center gap-1.5 hover:text-[#ff7a5c] transition-colors"
                      >
                        <Mail size={12} aria-hidden="true" />
                        <span>{selectedMessage.email}</span>
                      </a>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                        <Calendar size={12} aria-hidden="true" />
                        <span>{formatDate(selectedMessage.created_at)}</span>
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selectedMessage)}
                    aria-label={`Delete message from ${selectedMessage.name}`}
                    className="flex h-10 w-10 items-center justify-center text-[#a1a1aa] hover:text-[#fca5a5] hover:bg-[#2a1215] rounded-[6px] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </header>
              <div className="flex-1 p-5 sm:p-6 overflow-y-auto custom-scrollbar">
                <div className="max-w-prose text-sm text-[#e4e4e7] leading-relaxed whitespace-pre-wrap">
                  {selectedMessage.message}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-2 text-[#a1a1aa]">
              <Inbox size={28} aria-hidden="true" className="text-[#71717a]" />
              <p className="text-sm font-medium text-[#f1eee9]">Select a message</p>
              <p className="text-xs text-[#a1a1aa]">
                Choose a conversation from the list to read its full contents.
              </p>
            </div>
          )}
        </section>
      </div>

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete message"
        itemName={deleteTarget ? `${deleteTarget.name} (${deleteTarget.email})` : ''}
        loading={deleting}
      />
    </div>
  );
}
