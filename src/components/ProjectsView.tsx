import { apiFetch } from '../api';
import React, { useState, useEffect } from 'react';
import {
  FolderKanban,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  Clapperboard
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Project, Episode } from '../types';
import { CHARACTERS, characterKey } from '../lib/characters';

interface ProjectsViewProps {
  notify: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({ notify }) => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectCharacter, setNewProjectCharacter] = useState('');
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  const fetchData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const [projRes, epRes] = await Promise.all([
        apiFetch('/api/projects', { headers: {} }),
        apiFetch('/api/episodes/mine', { headers: {} })
      ]);
      const projData = await projRes.json();
      const epData = await epRes.json();
      if (projData.projects) setProjects(projData.projects);
      if (epData.episodes) setEpisodes(epData.episodes);
    } catch (e) {
      notify('error', 'Failed to load series');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newProjectName.trim()) return;
    try {
      const res = await apiFetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newProjectName.trim(),
          description: newProjectDesc.trim(),
          characterId: newProjectCharacter || undefined
        })
      });
      const data = await res.json();
      if (data.project) {
        setProjects(prev => [data.project, ...prev]);
        setNewProjectName('');
        setNewProjectDesc('');
        setNewProjectCharacter('');
        setIsCreateOpen(false);
        notify('success', `Created series "${data.project.name}"`);
      }
    } catch (e) {
      notify('error', 'Failed to create series');
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!user || !confirm('Delete this series? (Episodes will remain in My Episodes)')) return;
    try {
      const res = await apiFetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: {}
      });
      if (res.ok) {
        setProjects(prev => prev.filter(p => p.id !== projectId));
        setEpisodes(prev =>
          prev.map(ep => (ep.seriesId === projectId ? { ...ep, seriesId: undefined } : ep))
        );
        if (activeProject?.id === projectId) setActiveProject(null);
        notify('success', 'Series deleted');
      }
    } catch (e) {
      notify('error', 'Failed to delete series');
    }
  };

  const handleAssignEpisode = async (episodeId: string, seriesId: string | null) => {
    try {
      const res = await apiFetch(`/api/episodes/${episodeId}/series`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seriesId: seriesId || null })
      });
      if (res.ok) {
        const data = await res.json();
        setEpisodes(prev => prev.map(ep => (ep.episodeId === episodeId ? data.episode : ep)));
        notify('success', seriesId ? 'Episode added to series' : 'Episode removed from series');
      } else {
        notify('error', 'Could not update series assignment');
      }
    } catch (e) {
      notify('error', 'Failed to update series assignment');
    }
  };

  const seriesEpisodes = activeProject
    ? episodes.filter(ep => ep.seriesId === activeProject.id).sort((a, b) => a.episodeOrder - b.episodeOrder)
    : [];
  const unassignedEpisodes = episodes.filter(ep => !ep.seriesId);

  return (
    <div className="p-3 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1C202C] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <FolderKanban className="w-6 h-6 text-purple-400" />
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
              Series
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            A series is one character's story arc — group episodes in order and watch their story unfold.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-lg shadow-purple-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Series</span>
        </button>
      </div>

      {activeProject ? (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-[#10131C] border border-[#1F2536]">
            <div>
              <button
                onClick={() => setActiveProject(null)}
                className="text-xs text-purple-400 hover:underline mb-1 font-semibold block"
              >
                ← Back to all series
              </button>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white font-display">{activeProject.name}</h2>
                <span className="text-xs font-mono text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                  {seriesEpisodes.length} episodes
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1">{activeProject.description || 'No description provided.'}</p>
              {activeProject.characterId && (
                <p className="text-[11px] text-purple-300 mt-1">
                  Character: {CHARACTERS.find(c => characterKey(c) === activeProject.characterId)?.name || activeProject.characterId}
                </p>
              )}
            </div>
            <button
              onClick={() => handleDeleteProject(activeProject.id)}
              className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors self-start"
              title="Delete series"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Episodes in this series, in story order */}
          <div>
            <h3 className="text-sm font-bold text-gray-300 mb-3">Episodes in this series ({seriesEpisodes.length})</h3>
            {seriesEpisodes.length === 0 ? (
              <div className="py-12 text-center rounded-2xl bg-[#0D0F16] border border-[#181C26] p-6 space-y-2">
                <Clapperboard className="w-8 h-8 text-gray-600 mx-auto" />
                <div className="text-xs text-gray-400">No episodes in this series yet.</div>
                <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
                  Add your episodes from the list below, or create a new episode in the Create studio and file it here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {seriesEpisodes.map(ep => (
                  <div key={ep.episodeId} className="flex items-center gap-3 p-3 rounded-2xl bg-[#10131C] border border-[#1F2536]">
                    <span className="w-8 h-8 rounded-full bg-purple-600/20 text-purple-300 text-xs font-bold flex items-center justify-center shrink-0">
                      {ep.episodeOrder}
                    </span>
                    <img src={ep.characterFile} alt={ep.characterName} className="w-10 h-12 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white truncate">{ep.title}</div>
                      <div className="text-[11px] text-gray-400">{ep.characterName} · {ep.status}</div>
                    </div>
                    <button
                      onClick={() => handleAssignEpisode(ep.episodeId, null)}
                      className="text-[11px] font-bold text-rose-300 hover:text-rose-200 px-2 py-1 shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unassigned episodes picker */}
          {unassignedEpisodes.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-gray-300 mb-3">Your episodes not in any series ({unassignedEpisodes.length})</h3>
              <div className="space-y-2">
                {unassignedEpisodes.map(ep => (
                  <div key={ep.episodeId} className="flex items-center gap-3 p-3 rounded-2xl bg-[#0D0F16] border border-[#181C26]">
                    <img src={ep.characterFile} alt={ep.characterName} className="w-10 h-12 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white truncate">{ep.title}</div>
                      <div className="text-[11px] text-gray-400">{ep.characterName} · {ep.status}</div>
                    </div>
                    <button
                      onClick={() => handleAssignEpisode(ep.episodeId, activeProject.id)}
                      className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold shrink-0"
                    >
                      Add to series
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : loading ? (
        <div className="py-20 text-center text-gray-400 space-y-3">
          <Sparkles className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
          <div className="text-sm">Loading series...</div>
        </div>
      ) : projects.length === 0 ? (
        <div className="py-20 text-center rounded-3xl bg-[#0D0F16] border border-[#181C26] p-8 space-y-4">
          <FolderKanban className="w-12 h-12 text-gray-600 mx-auto" />
          <div>
            <div className="text-base font-bold text-gray-200">No Series Created Yet</div>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
              Create your first series — for example "Mina: Street Se Stage Tak" — then file her episodes into it in order.
            </p>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Series</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map(proj => {
            const count = episodes.filter(e => e.seriesId === proj.id).length;
            const charName = proj.characterId
              ? CHARACTERS.find(c => characterKey(c) === proj.characterId)?.name
              : undefined;
            return (
              <div
                key={proj.id}
                onClick={() => setActiveProject(proj)}
                className="relative p-5 rounded-3xl border transition-all cursor-pointer flex flex-col justify-between group min-h-[170px] bg-[#10131C] border-[#1F2536] hover:border-purple-500/50 hover:bg-[#141824]"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-11 h-11 rounded-2xl bg-purple-600/20 text-purple-400 flex items-center justify-center shadow-md">
                      <FolderKanban className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono font-bold text-gray-300 bg-white/5 px-2.5 py-1 rounded-full border border-white/10">
                      {count} episode{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors mb-1">
                    {proj.name}
                  </h3>
                  <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                    {proj.description || 'No description'}
                  </p>
                  {charName && (
                    <p className="text-[11px] text-purple-300 mt-2">Character: {charName}</p>
                  )}
                </div>
                <div className="pt-4 mt-4 border-t border-white/5 flex items-center justify-between text-xs text-gray-500">
                  <span>{new Date(proj.createdAt).toLocaleDateString()}</span>
                  <span className="text-purple-400 group-hover:text-purple-300 flex items-center gap-1 font-semibold">
                    Open Series <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Series Modal */}
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsCreateOpen(false)}
        >
          <div
            className="max-w-md w-full bg-[#10131C] border border-[#262C3E] rounded-3xl p-6 shadow-2xl space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white font-display">New Series</h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-gray-400 hover:text-white p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-gray-300 block mb-1">Series Name</label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={e => setNewProjectName(e.target.value)}
                  placeholder="e.g. Mina: Street Se Stage Tak"
                  className="w-full bg-[#0B0D14] text-white text-xs rounded-xl p-3 border border-[#1F2536] focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-gray-300 block mb-1">Description (Optional)</label>
                <textarea
                  rows={3}
                  value={newProjectDesc}
                  onChange={e => setNewProjectDesc(e.target.value)}
                  placeholder="What is this story arc about?"
                  className="w-full bg-[#0B0D14] text-white text-xs rounded-xl p-3 border border-[#1F2536] focus:outline-none focus:border-purple-500 resize-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-gray-300 block mb-1">Character (Optional)</label>
                <select
                  value={newProjectCharacter}
                  onChange={e => setNewProjectCharacter(e.target.value)}
                  className="w-full bg-[#0B0D14] text-white text-xs rounded-xl p-3 border border-[#1F2536] focus:outline-none focus:border-purple-500"
                >
                  <option value="">Any character</option>
                  {CHARACTERS.map(c => (
                    <option key={characterKey(c)} value={characterKey(c)}>
                      {c.name} ({c.region})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-md"
                >
                  Create Series
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
