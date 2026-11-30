'use client';

import { useState, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Calendar,
  ChevronLeft,
  Award,
  Loader2,
  AlertCircle,
  Save,
} from 'lucide-react';
import { achievementsData as staticAchievements } from '@/data/achievements';
import { supabase } from '@/lib/supabase';
import DeleteModal from '@/components/Admin/DeleteModal';

interface AchievementItem {
  id?: string | number;
  title: string;
  category?: string;
  event?: string;
  date?: string;
  year?: string;
  description?: string;
  desc?: string;
}

export default function AdminAchievements() {
  const [view, setView] = useState<'list' | 'edit'>('list');
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AchievementItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    category: '',
    date: '',
    description: '',
  });

  const fetchAchievements = async () => {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('achievements')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else if (data) {
      setAchievements(data as AchievementItem[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAchievements();
  }, []);

  const handleEdit = (ach: AchievementItem) => {
    setEditingId(ach.id ?? null);
    setFormData({
      title: ach.title || '',
      category: ach.category || ach.event || '',
      date: ach.date || ach.year || '',
      description: ach.description || ach.desc || '',
    });
    setError(null);
    setView('edit');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const res = editingId
        ? await supabase.from('achievements').update(formData).eq('id', editingId)
        : await supabase.from('achievements').insert([formData]);
      if (res.error) throw res.error;
      setView('list');
      setEditingId(null);
      await fetchAchievements();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save achievement.');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    setError(null);
    const { error: deleteError } = await supabase
      .from('achievements')
      .delete()
      .eq('id', deleteTarget.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setAchievements((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    }
    setDeleting(false);
  };

  const usingFallback = !loading && achievements.length === 0;
  const allAchievements: AchievementItem[] =
    achievements.length > 0 ? achievements : (staticAchievements as AchievementItem[]);

  if (view === 'list') {
    return (
      <div className="space-y-6 pb-16 text-[#f1eee9]">
        <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#27272a]">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-[#f1eee9]">Achievements</h1>
            <p className="text-xs text-[#a1a1aa]">
              {allAchievements.length} awards and recognitions
              {usingFallback ? ' (showing static fallback until synced)' : ''}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setFormData({ title: '', category: '', date: '', description: '' });
              setError(null);
              setView('edit');
            }}
            className="inline-flex min-h-[40px] items-center gap-2 bg-[#ff5a3d] text-[#0e0e0f] px-4 py-2 rounded-[6px] text-xs font-semibold hover:bg-[#ff7056] transition-colors cursor-pointer"
          >
            <Plus size={15} aria-hidden="true" />
            <span>New achievement</span>
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-[6px] bg-[#2a1215] border border-[#7f1d1d] text-[#fca5a5] text-xs flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={15} aria-hidden="true" className="shrink-0" />
              <span>{error}</span>
            </span>
            <button
              type="button"
              onClick={fetchAchievements}
              className="underline underline-offset-4 font-medium hover:text-white cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2.5 text-[#a1a1aa]">
            <Loader2 size={20} className="animate-spin text-[#ff5a3d]" aria-hidden="true" />
            <p className="font-mono text-[11px] uppercase tracking-wider">
              Loading achievements...
            </p>
          </div>
        ) : allAchievements.length === 0 ? (
          <div className="border border-dashed border-[#27272a] rounded-[8px] py-16 px-6 text-center space-y-2">
            <Award size={28} aria-hidden="true" className="text-[#71717a] mx-auto" />
            <p className="text-sm font-medium text-[#f1eee9]">No achievements yet</p>
            <p className="text-xs text-[#a1a1aa]">
              Create your first award or recognition entry using the button above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allAchievements.map((ach, i) => (
              <article
                key={ach.id || i}
                className="bg-[#151517] border border-[#27272a] rounded-[8px] p-5 flex flex-col justify-between gap-4 hover:border-[#3f3f46] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 bg-[#1c1c1f] border border-[#27272a] rounded-[6px] flex items-center justify-center text-[#ff5a3d] shrink-0"
                    >
                      <Award size={17} />
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(ach)}
                        aria-label={`Edit ${ach.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-[6px] text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer"
                      >
                        <Edit2 size={15} aria-hidden="true" />
                      </button>
                      {ach.id !== undefined && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ach)}
                          aria-label={`Delete ${ach.title}`}
                          className="flex h-9 w-9 items-center justify-center rounded-[6px] text-[#a1a1aa] hover:text-[#fca5a5] hover:bg-[#2a1215] transition-colors cursor-pointer"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {(ach.category || ach.event) && (
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#ff7a5c]">
                      {ach.category || ach.event}
                    </p>
                  )}

                  <h2 className="text-sm font-semibold text-[#f1eee9] leading-snug line-clamp-2">
                    {ach.title}
                  </h2>

                  {(ach.description || ach.desc) && (
                    <p className="text-xs text-[#a1a1aa] line-clamp-3 leading-relaxed">
                      {ach.description || ach.desc}
                    </p>
                  )}
                </div>

                {(ach.date || ach.year) && (
                  <div className="pt-3 border-t border-[#27272a] flex items-center gap-1.5 font-mono text-[11px] text-[#a1a1aa]">
                    <Calendar size={12} aria-hidden="true" />
                    <span>{ach.date || ach.year}</span>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        <DeleteModal
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
          title="Delete achievement"
          itemName={deleteTarget?.title || ''}
          loading={deleting}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16 text-[#f1eee9]">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#27272a]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setView('list')}
            aria-label="Back to achievements list"
            className="flex h-10 w-10 items-center justify-center rounded-[6px] bg-[#151517] border border-[#27272a] text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-[#f1eee9]">
              {editingId ? 'Edit Achievement' : 'New Achievement'}
            </h1>
            <p className="text-xs text-[#a1a1aa]">
              Fill in the award title, event or category, year, and description.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setView('list')}
            className="min-h-[40px] px-4 py-2 rounded-[6px] bg-[#151517] border border-[#27272a] text-xs font-medium text-[#d4d4d8] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="achievement-form"
            disabled={isSaving}
            className="inline-flex min-h-[40px] items-center gap-2 bg-[#ff5a3d] text-[#0e0e0f] px-4 py-2 rounded-[6px] text-xs font-semibold hover:bg-[#ff7056] transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Save size={14} aria-hidden="true" />
            )}
            <span>{isSaving ? 'Saving...' : 'Save achievement'}</span>
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-[6px] bg-[#2a1215] border border-[#7f1d1d] text-[#fca5a5] text-xs flex items-center gap-2"
        >
          <AlertCircle size={15} aria-hidden="true" className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        id="achievement-form"
        onSubmit={handleSave}
        className="max-w-2xl bg-[#151517] border border-[#27272a] rounded-[8px] p-5 sm:p-6 space-y-5"
      >
        <div className="space-y-2">
          <label
            htmlFor="ach-title"
            className="block text-xs font-mono uppercase tracking-wider text-[#d4d4d8]"
          >
            Title
          </label>
          <input
            id="ach-title"
            type="text"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Award or recognition title"
            className="w-full min-h-[42px] bg-[#0e0e0f] border border-[#2e2e32] rounded-[6px] px-3.5 py-2 text-sm text-[#f1eee9] placeholder:text-[#71717a] focus-visible:border-[#ff5a3d] transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="ach-category"
              className="block text-xs font-mono uppercase tracking-wider text-[#d4d4d8]"
            >
              Category / Event
            </label>
            <input
              id="ach-category"
              type="text"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              placeholder="Competition or organization"
              className="w-full min-h-[42px] bg-[#0e0e0f] border border-[#2e2e32] rounded-[6px] px-3.5 py-2 text-sm text-[#f1eee9] placeholder:text-[#71717a] focus-visible:border-[#ff5a3d] transition-colors"
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="ach-date"
              className="block text-xs font-mono uppercase tracking-wider text-[#d4d4d8]"
            >
              Date / Year
            </label>
            <input
              id="ach-date"
              type="text"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              placeholder="2025"
              className="w-full min-h-[42px] bg-[#0e0e0f] border border-[#2e2e32] rounded-[6px] px-3.5 py-2 text-sm text-[#f1eee9] placeholder:text-[#71717a] focus-visible:border-[#ff5a3d] transition-colors"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="ach-description"
            className="block text-xs font-mono uppercase tracking-wider text-[#d4d4d8]"
          >
            Description
          </label>
          <textarea
            id="ach-description"
            rows={5}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Brief context about the achievement"
            className="w-full bg-[#0e0e0f] border border-[#2e2e32] rounded-[6px] px-3.5 py-2.5 text-sm text-[#f1eee9] placeholder:text-[#71717a] focus-visible:border-[#ff5a3d] transition-colors"
          />
        </div>
      </form>
    </div>
  );
}
