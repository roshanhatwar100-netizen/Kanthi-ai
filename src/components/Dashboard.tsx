import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ArrowRight,
  Clapperboard,
  Heart,
  Play,
  FolderKanban
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TabType } from './Sidebar';
import { apiFetch } from '../api';
import { CHARACTERS, characterKey } from '../lib/characters';
import { Episode } from '../types';

interface DashboardProps {
  onSelectTab: (tab: TabType) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onSelectTab }) => {
  const { user } = useAuth();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [myDrafts, setMyDrafts] = useState<Episode[]>([]);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [followerCounts, setFollowerCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    apiFetch('/api/episodes/feed')
      .then(r => r.json())
      .then(d => setEpisodes((d.episodes || []).slice(0, 6)))
      .catch(() => {});
    if (user) {
      apiFetch('/api/episodes/mine')
        .then(r => r.json())
        .then(d => setMyDrafts((d.episodes || []).filter((e: Episode) => e.status === 'draft')))
        .catch(() => {});
      const ids = CHARACTERS.map(characterKey).join(',');
      apiFetch(`/api/follows?ids=${encodeURIComponent(ids)}`)
        .then(r => r.json())
        .then(d => {
          setFollowed(new Set((d.follows || []).map((f: { characterId: string }) => f.characterId)));
          setFollowerCounts(d.counts || {});
        })
        .catch(() => {});
    }
  }, [user]);

  const toggleFollow = async (key: string) => {
    if (!user) return;
    try {
      const res = await apiFetch(`/api/follows/${encodeURIComponent(key)}`, { method: 'POST' });
      const data = await res.json();
      setFollowed(prev => {
        const next = new Set(prev);
        if (data.followed) next.add(key);
        else next.delete(key);
        return next;
      });
      setFollowerCounts(prev => ({
        ...prev,
        [key]: Math.max(0, (prev[key] || 0) + (data.followed ? 1 : -1))
      }));
    } catch {
      // follow state simply stays as-is
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-10">
      {/* Welcome Hero Banner */}
      <div className="relative rounded-3xl p-6 sm:p-10 bg-gradient-to-r from-[#171328] via-[#131624] to-[#0E101A] border border-[#262C3E] shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Welcome back, {user?.displayName?.split(' ')[0] || 'Creator'}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white font-display tracking-tight mb-4">
            Meet your living influencers.
          </h1>

          <p className="text-sm sm:text-base text-gray-400 leading-relaxed mb-6 font-light">
            Real characters with a continuing story — same face, same voice, every episode.
            Follow one, watch their story unfold, or create the next episode yourself.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onSelectTab('influencer')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-purple-700 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 flex items-center gap-2 transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Create an Episode</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>

            <button
              onClick={() => onSelectTab('explore')}
              className="px-5 py-3 rounded-xl bg-[#181D2C] hover:bg-[#22293E] border border-[#282F45] text-gray-200 font-semibold text-sm flex items-center gap-2 transition-colors"
            >
              <Clapperboard className="w-4 h-4 text-purple-400" />
              <span>Watch Episodes</span>
            </button>
          </div>
        </div>
      </div>

      {/* Continue your story */}
      {myDrafts.length > 0 && (
        <div className="rounded-2xl p-5 bg-[#0E1119] border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">Continue your story</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {myDrafts.length} draft episode{myDrafts.length > 1 ? 's' : ''} waiting — latest: “{myDrafts[0].title}” with {myDrafts[0].characterName}.
            </p>
          </div>
          <button
            onClick={() => onSelectTab('history')}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shrink-0"
          >
            Open My Episodes
          </button>
        </div>
      )}

      {/* Character Gallery */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-extrabold text-white font-display">Living Influencers</h2>
            <p className="text-xs text-gray-400">Follow a character to keep up with their story</p>
          </div>
          <span className="text-xs font-semibold text-purple-400 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/20">
            {CHARACTERS.length} characters · Free
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {CHARACTERS.map(c => {
            const key = characterKey(c);
            const isFollowed = followed.has(key);
            return (
              <div
                key={key}
                className="relative rounded-2xl overflow-hidden bg-[#10131C] border border-[#1F2435] hover:border-purple-500/50 transition-all group"
              >
                <div className="relative aspect-[3/4] overflow-hidden">
                  <img src={c.file} alt={c.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 pt-8">
                    <div className="text-sm font-bold text-white">{c.name}</div>
                    <div className="text-[11px] text-gray-300">{c.region}</div>
                  </div>
                </div>
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-gray-400">
                    {(followerCounts[key] || 0)} follower{(followerCounts[key] || 0) === 1 ? '' : 's'}
                  </span>
                  <button
                    onClick={() => toggleFollow(key)}
                    disabled={!user}
                    title={user ? (isFollowed ? 'Unfollow' : 'Follow') : 'Sign in to follow'}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors disabled:opacity-40 ${
                      isFollowed
                        ? 'bg-purple-600/20 border border-purple-500/40 text-purple-200'
                        : 'bg-purple-600 hover:bg-purple-500 text-white'
                    }`}
                  >
                    <Heart className={`w-3 h-3 ${isFollowed ? 'fill-purple-300 text-purple-300' : ''}`} />
                    {isFollowed ? 'Following' : 'Follow'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Latest Episodes */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-extrabold text-white font-display">Latest Episodes</h2>
            <p className="text-xs text-gray-400">Fresh from the characters you follow</p>
          </div>
          <button
            onClick={() => onSelectTab('explore')}
            className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center gap-1"
          >
            See all <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {episodes.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-[#0D0F16] border border-[#181C26] p-8 space-y-3">
            <Play className="w-8 h-8 text-gray-600 mx-auto" />
            <div className="text-sm font-semibold text-gray-300">No episodes published yet</div>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Be the first — create an episode with any character in the Create studio.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {episodes.map(ep => (
              <div
                key={ep.episodeId}
                className="rounded-2xl overflow-hidden bg-[#10131C] border border-[#1F2536] hover:border-purple-500/50 transition-all flex gap-3 p-3"
              >
                <img src={ep.characterFile} alt={ep.characterName} className="w-16 h-20 rounded-xl object-cover shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{ep.title}</div>
                  <div className="text-[11px] text-purple-300">{ep.characterName} · Episode {ep.episodeOrder}</div>
                  <p className="text-xs text-gray-400 line-clamp-2 mt-1">{ep.script}</p>
                  <div className="text-[10px] text-gray-500 mt-1">
                    {new Date(ep.createdAt).toLocaleDateString()} · {ep.niche}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Series shortcut */}
      <div className="rounded-2xl p-6 bg-[#0E1119] border border-[#1C2130] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FolderKanban className="w-5 h-5 text-purple-400 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-white">Your Series</h3>
            <p className="text-xs text-gray-400">Group episodes into story arcs — one character, one continuing story.</p>
          </div>
        </div>
        <button
          onClick={() => onSelectTab('projects')}
          className="px-4 py-2 rounded-xl bg-[#181D2C] hover:bg-[#22293E] border border-[#282F45] text-gray-200 font-semibold text-xs shrink-0"
        >
          Open Series
        </button>
      </div>
    </div>
  );
};
