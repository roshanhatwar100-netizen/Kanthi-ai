import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import {
  Clapperboard,
  Heart,
  Flag,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Episode } from '../types';

interface ExploreViewProps {
  notify: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({ notify }) => {
  const { user } = useAuth();
  const [items, setItems] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [reportModalItem, setReportModalItem] = useState<Episode | null>(null);
  const [reportReason, setReportReason] = useState('');

  const fetchEpisodes = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/explore');
      const data = await res.json();
      if (data.items) {
        setItems(data.items);
      }
    } catch (e) {
      notify('error', 'Failed to load episodes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEpisodes();
  }, []);

  useEffect(() => {
    if (!user) return;
    apiFetch('/api/follows')
      .then(r => r.json())
      .then(d => setFollowed(new Set((d.follows || []).map((f: { characterId: string }) => f.characterId))))
      .catch(() => {});
  }, [user]);

  const toggleFollow = async (characterId: string) => {
    if (!user) {
      notify('info', 'Please sign in to follow characters.');
      return;
    }
    try {
      const res = await apiFetch(`/api/follows/${encodeURIComponent(characterId)}`, { method: 'POST' });
      const data = await res.json();
      setFollowed(prev => {
        const next = new Set(prev);
        if (data.followed) next.add(characterId);
        else next.delete(characterId);
        return next;
      });
    } catch (e) {
      notify('error', 'Could not update follow');
    }
  };

  const handleSendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportModalItem || !user || !reportReason.trim()) return;

    try {
      const res = await apiFetch('/api/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          episodeId: reportModalItem.episodeId,
          reason: reportReason.trim()
        })
      });
      if (res.ok) {
        notify('success', 'Report submitted. Our moderators will review this episode.');
        setReportModalItem(null);
        setReportReason('');
      }
    } catch (e) {
      notify('error', 'Failed to submit report');
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Feed Header */}
      <div className="border-b border-[#1C202C] pb-5">
        <div className="flex items-center gap-2">
          <Clapperboard className="w-6 h-6 text-cyan-400" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
            Episodes
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          New episodes from living influencers — follow a character to keep up with their story
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-gray-400 space-y-3">
          <Sparkles className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
          <div className="text-sm">Loading episodes...</div>
        </div>
      ) : items.length === 0 ? (
        <div className="py-20 text-center rounded-2xl bg-[#0D0F16] border border-[#181C26] p-8 space-y-3">
          <Clapperboard className="w-10 h-10 text-gray-600 mx-auto" />
          <div className="text-base font-semibold text-gray-300">No Episodes Published Yet</div>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Be the first! Create an episode with any character in the Create studio and publish it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map(item => {
            const isFollowed = followed.has(item.characterId);
            return (
              <div
                key={item.episodeId}
                className="group rounded-3xl overflow-hidden bg-[#10131C] border border-[#1F2536] hover:border-purple-500/50 transition-all flex flex-col justify-between shadow-xl"
              >
                {/* Character Viewport */}
                <div className="relative aspect-[4/3] bg-black overflow-hidden">
                  {item.characterFile ? (
                    <img
                      src={item.characterFile}
                      alt={item.characterName}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500 text-xs">
                      No portrait
                    </div>
                  )}

                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/70 backdrop-blur text-purple-300 border border-white/10">
                      Episode {item.episodeOrder}
                    </span>
                  </div>

                  <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => setReportModalItem(item)}
                      className="p-1.5 rounded-xl bg-black/60 hover:bg-rose-600 text-white backdrop-blur transition-colors"
                      title="Report Content"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Metadata & Actions */}
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                      <span className="font-semibold text-purple-300">
                        {item.characterName}
                      </span>
                      <span className="text-[11px] text-gray-500">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-white mb-2">{item.title}</h3>

                    <p className="text-xs text-gray-200 line-clamp-3 leading-relaxed font-sans bg-[#0B0D14] p-2.5 rounded-xl border border-white/5">
                      {item.script}
                    </p>

                    {item.voiceUrl && (
                      <audio controls src={item.voiceUrl} className="w-full mt-3 h-8" />
                    )}
                  </div>

                  <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                    <span className="text-[11px] text-gray-500">
                      {item.niche} · by {item.authorName || 'Creator'}
                    </span>

                    <button
                      onClick={() => toggleFollow(item.characterId)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                        isFollowed
                          ? 'bg-purple-500/20 border-purple-500/40 text-purple-300'
                          : 'bg-[#151926] border-[#222738] text-gray-300 hover:text-white'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFollowed ? 'fill-purple-300 text-purple-300' : ''}`} />
                      <span>{isFollowed ? 'Following' : 'Follow'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Report Content Modal */}
      {reportModalItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReportModalItem(null)}
        >
          <div
            className="max-w-md w-full bg-[#10131C] border border-[#262C3E] rounded-3xl p-6 shadow-2xl space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Flag className="w-4 h-4 text-rose-400" />
                <span>Report Episode</span>
              </h3>
              <button onClick={() => setReportModalItem(null)} className="text-gray-400 hover:text-white">
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-400">
              Please specify the reason this episode violates safety or copyright policies:
            </p>

            <form onSubmit={handleSendReport} className="space-y-4">
              <textarea
                required
                rows={3}
                value={reportReason}
                onChange={e => setReportReason(e.target.value)}
                placeholder="Describe reason (e.g., copyright violation, explicit imagery, hate speech)..."
                className="w-full bg-[#0B0D14] text-white text-xs rounded-xl p-3 border border-[#1F2536] focus:outline-none focus:border-rose-500 resize-none"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportModalItem(null)}
                  className="px-4 py-2 text-xs text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
