import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import { Heart, Trash2, Sparkles, Play } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Episode } from '../types';
import { CHARACTERS, characterKey, Character } from '../lib/characters';

interface FavoritesViewProps {
  notify: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({ notify }) => {
  const { user } = useAuth();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [followedChars, setFollowedChars] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const [epRes, folRes] = await Promise.all([
        apiFetch('/api/episode-favorites', { headers: {} }),
        apiFetch('/api/follows', { headers: {} })
      ]);
      const epData = await epRes.json();
      const folData = await folRes.json();
      if (epData.episodes) setEpisodes(epData.episodes);
      const followedIds = new Set((folData.follows || []).map((f: { characterId: string }) => f.characterId));
      setFollowedChars(CHARACTERS.filter(c => followedIds.has(characterKey(c))));
    } catch (e) {
      notify('error', 'Failed to load favorites');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, [user]);

  const handleRemoveEpisodeFavorite = async (episodeId: string) => {
    if (!user) return;
    try {
      const res = await apiFetch('/api/episode-favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ episodeId })
      });
      if (res.ok) {
        setEpisodes(prev => prev.filter(e => e.episodeId !== episodeId));
        notify('success', 'Removed from favorites');
      }
    } catch (e) {
      notify('error', 'Failed to remove favorite');
    }
  };

  const handleUnfollow = async (key: string) => {
    if (!user) return;
    try {
      const res = await apiFetch(`/api/follows/${encodeURIComponent(key)}`, { method: 'POST' });
      if (res.ok) {
        setFollowedChars(prev => prev.filter(c => characterKey(c) !== key));
        notify('success', 'Unfollowed character');
      }
    } catch (e) {
      notify('error', 'Failed to unfollow');
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="border-b border-[#1C202C] pb-5">
        <div className="flex items-center gap-2">
          <Heart className="w-6 h-6 text-rose-400 fill-rose-400" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
            Favorites
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Characters you follow and episodes you saved
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-gray-400 space-y-3">
          <Sparkles className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
          <div className="text-sm">Loading favorites...</div>
        </div>
      ) : (
        <>
          {/* Followed characters */}
          <div>
            <h2 className="text-lg font-bold text-white font-display mb-4">
              Characters You Follow ({followedChars.length})
            </h2>
            {followedChars.length === 0 ? (
              <div className="py-10 text-center rounded-2xl bg-[#0D0F16] border border-[#181C26] p-6 space-y-2">
                <Heart className="w-8 h-8 text-gray-600 mx-auto" />
                <div className="text-sm font-semibold text-gray-300">Not following anyone yet</div>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Follow a character from Discover or the Episodes feed to keep up with their story.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {followedChars.map(c => (
                  <div key={characterKey(c)} className="relative rounded-2xl overflow-hidden bg-[#10131C] border border-[#1F2435] group">
                    <div className="relative aspect-[3/4] overflow-hidden">
                      <img src={c.file} alt={c.name} className="w-full h-full object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 pt-8">
                        <div className="text-sm font-bold text-white">{c.name}</div>
                        <div className="text-[11px] text-gray-300">{c.region}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleUnfollow(characterKey(c))}
                      className="w-full py-2 text-[11px] font-bold text-rose-300 hover:bg-rose-600/10 transition-colors"
                    >
                      Unfollow
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Favorited episodes */}
          <div>
            <h2 className="text-lg font-bold text-white font-display mb-4">
              Saved Episodes ({episodes.length})
            </h2>
            {episodes.length === 0 ? (
              <div className="py-10 text-center rounded-2xl bg-[#0D0F16] border border-[#181C26] p-6 space-y-2">
                <Play className="w-8 h-8 text-gray-600 mx-auto" />
                <div className="text-sm font-semibold text-gray-300">No saved episodes yet</div>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Save episodes you love from the Episodes feed to find them here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {episodes.map(ep => (
                  <div key={ep.episodeId} className="rounded-2xl overflow-hidden bg-[#10131C] border border-[#1F2536] flex gap-3 p-3">
                    <img src={ep.characterFile} alt={ep.characterName} className="w-16 h-20 rounded-xl object-cover shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white truncate">{ep.title}</div>
                      <div className="text-[11px] text-purple-300">{ep.characterName} · Episode {ep.episodeOrder}</div>
                      <p className="text-xs text-gray-400 line-clamp-2 mt-1">{ep.script}</p>
                      {ep.voiceUrl && (
                        <audio controls src={ep.voiceUrl} className="w-full mt-2 h-7" />
                      )}
                    </div>
                    <button
                      onClick={() => handleRemoveEpisodeFavorite(ep.episodeId)}
                      className="self-start p-1.5 rounded-lg bg-black/40 hover:bg-rose-600 text-white"
                      title="Remove from favorites"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
