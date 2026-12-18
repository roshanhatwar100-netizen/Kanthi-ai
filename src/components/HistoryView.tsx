import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  Play,
  Trash2,
  Eye,
  Clapperboard
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Episode } from '../types';

interface HistoryViewProps {
  notify: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ notify }) => {
  const { user } = useAuth();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchEpisodes = async () => {
    try {
      const res = await apiFetch('/api/episodes/mine');
      const data = await res.json();
      if (data.episodes) setEpisodes(data.episodes);
    } catch (e) {
      notify('error', 'Failed to load your episodes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchEpisodes();
  }, [user]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this episode?')) return;
    try {
      const res = await apiFetch(`/api/episodes/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setEpisodes(prev => prev.filter(e => e.episodeId !== id));
        notify('success', 'Episode deleted');
      } else {
        notify('error', 'Could not delete episode');
      }
    } catch (e) {
      notify('error', 'Failed to delete episode');
    }
  };

  const handlePublish = async (id: string) => {
    try {
      const res = await apiFetch(`/api/episodes/${id}/publish`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setEpisodes(prev => prev.map(e => (e.episodeId === id ? data.episode : e)));
        notify('success', 'Episode published to the Episodes feed');
      } else {
        notify('error', 'Could not publish episode');
      }
    } catch (e) {
      notify('error', 'Failed to publish episode');
    }
  };

  const filtered = episodes.filter(
    e =>
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.characterName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.script.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-[#1C202C] pb-5">
        <div className="flex items-center gap-2">
          <History className="w-6 h-6 text-purple-400" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
            My Episodes
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Your episode drafts and published episodes — create, publish, and manage your characters' stories
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
        <input
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search episodes by title, character, or script..."
          className="w-full bg-[#0D0F16] text-sm text-white rounded-xl pl-10 pr-4 py-3 border border-[#1F2536] focus:outline-none focus:border-purple-500 transition-colors"
        />
      </div>

      {loading ? (
        <div className="py-20 text-center text-gray-400 space-y-3">
          <History className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
          <div className="text-sm">Loading your episodes...</div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center rounded-2xl bg-[#0D0F16] border border-[#181C26] p-8 space-y-3">
          <Clapperboard className="w-10 h-10 text-gray-600 mx-auto" />
          <div className="text-base font-semibold text-gray-300">No Episodes Yet</div>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Create your first episode in the Create studio — pick a character, write their script, and save it here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(ep => (
            <div
              key={ep.episodeId}
              className="rounded-2xl bg-[#10131C] border border-[#1F2536] p-3 sm:p-4 flex gap-4 hover:border-purple-500/40 transition-all"
            >
              <img
                src={ep.characterFile}
                alt={ep.characterName}
                className="w-16 h-20 sm:w-20 sm:h-24 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-white">{ep.title}</h3>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      ep.status === 'published'
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {ep.status}
                  </span>
                  <span className="text-[11px] text-purple-300">
                    {ep.characterName} · Episode {ep.episodeOrder}
                  </span>
                </div>
                <p className="text-xs text-gray-400 line-clamp-2 mt-1">{ep.script}</p>
                <div className="flex items-center gap-3 mt-2 text-[11px] text-gray-500">
                  <span>{new Date(ep.createdAt).toLocaleDateString()}</span>
                  <span>{ep.niche}</span>
                  {ep.voiceUrl && (
                    <span className="flex items-center gap-1 text-cyan-300">
                      <Play className="w-3 h-3" /> voice
                    </span>
                  )}
                </div>
                {ep.voiceUrl && (
                  <audio controls src={ep.voiceUrl} className="w-full max-w-sm mt-2 h-8" />
                )}
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                {ep.status === 'draft' ? (
                  <button
                    onClick={() => handlePublish(ep.episodeId)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" /> Publish
                  </button>
                ) : (
                  <span className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-300">
                    <Eye className="w-3.5 h-3.5" /> Live
                  </span>
                )}
                <button
                  onClick={() => handleDelete(ep.episodeId)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181D2C] hover:bg-rose-600/20 text-rose-300 text-xs font-bold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
