import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  Compass,
  Clapperboard,
  Heart,
  ChevronDown,
  Layers,
  Shield,
  Eye
} from 'lucide-react';
import { CHARACTERS } from '../lib/characters';

interface LandingPageProps {
  onStartCreating: () => void;
  onExplore: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartCreating,
  onExplore
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const faqs = [
    {
      q: 'What is KANTHI AI?',
      a: 'KANTHI AI is home to living influencers — original AI characters with a locked face, a consistent voice, and a continuing story. Follow a character and watch their story unfold episode by episode, or create the next episode yourself.'
    },
    {
      q: 'What is a living influencer?',
      a: 'A character who stays the same across every episode: the same face, the same voice, the same personality. Instead of one-off clips, each influencer has story arcs — series of episodes that continue where the last one ended.'
    },
    {
      q: 'Is KANTHI AI free?',
      a: 'Yes. Following characters and watching episodes is free, and creating episodes is free too. There are no credits, no paywall, and no paid tiers.'
    },
    {
      q: 'Can I create my own episodes?',
      a: 'Yes — pick a character, write their script, give them a voice, and publish the episode. Episodes are saved to your account and can be grouped into series.'
    },
  ];

  const featured = CHARACTERS.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#08090C] text-gray-100 flex flex-col selection:bg-purple-600 selection:text-white">
      {/* Top Banner & Hero */}
      <section className="relative pt-24 pb-20 px-4 md:px-8 overflow-hidden">
        {/* Ambient Gradient Background */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[550px] bg-gradient-to-b from-purple-900/25 via-pink-900/10 to-transparent blur-3xl pointer-events-none" />
        <div className="absolute top-1/4 right-10 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#151926] border border-purple-500/30 text-purple-300 text-xs font-semibold mb-8 shadow-inner animate-pulse-glow">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Living Influencers · Same face, same voice, every episode</span>
          </div>

          {/* Master Headline */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold font-display tracking-tight text-white mb-6 leading-[1.1]">
            Meet living influencers.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-300">
              Follow their story.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed font-light">
            Characters with a continuing story — not one-off clips. Follow Mina, Giulia, Yasmin
            and {CHARACTERS.length - 3} more as their stories unfold, episode by episode. Free, forever.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button
              onClick={onStartCreating}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-purple-700 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-base shadow-xl shadow-purple-600/30 flex items-center justify-center gap-3 transition-all hover:scale-105 active:scale-95 group"
            >
              <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              <span>Create an episode</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>

            <button
              onClick={onExplore}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-[#141824] hover:bg-[#1C2233] border border-[#262C3E] text-gray-200 font-semibold text-base flex items-center justify-center gap-2.5 transition-all hover:border-purple-500/50"
            >
              <Compass className="w-5 h-5 text-purple-400" />
              <span>Watch episodes</span>
            </button>
          </div>

          {/* Hero Feature Showcase — character portraits */}
          <div className="relative rounded-3xl p-2 bg-gradient-to-b from-[#232838] to-[#12151F] shadow-2xl border border-white/10 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-2xl overflow-hidden bg-[#0A0C12] p-3">
              {featured.map(c => (
                <div key={c.name} className="relative aspect-[4/5] rounded-xl overflow-hidden group">
                  <img
                    src={c.file}
                    alt={c.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-4 flex flex-col justify-end text-left">
                    <span className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider">
                      Living Influencer
                    </span>
                    <div className="text-sm font-semibold text-white">{c.name} · {c.region}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* What makes them living */}
      <section className="py-20 px-4 md:px-8 border-t border-[#181C26] bg-[#0A0C11]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs uppercase font-extrabold tracking-widest text-purple-400 mb-3">
              Why Living?
            </h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white font-display">
              One character. One story. Every episode.
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-[#10131C] border border-[#1F2433] hover:border-purple-500/40 transition-all hover:-translate-y-1">
              <div className="w-12 h-12 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center mb-4">
                <Eye className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white mb-2">Locked Face & Voice</h4>
              <p className="text-sm text-gray-400 leading-relaxed">
                Every influencer has a locked face-ID and a consistent voice. Mina is Mina in
                episode 1 and episode 50 — followers follow a person, not a clip.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#10131C] border border-[#1F2433] hover:border-pink-500/40 transition-all hover:-translate-y-1">
              <div className="w-12 h-12 rounded-xl bg-pink-600/20 text-pink-400 flex items-center justify-center mb-4">
                <Clapperboard className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white mb-2">Episodes, Not Clips</h4>
              <p className="text-sm text-gray-400 leading-relaxed">
                Stories continue. Episodes are ordered, grouped into series, and build on what
                happened before — like a show, not a feed.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#10131C] border border-[#1F2433] hover:border-cyan-500/40 transition-all hover:-translate-y-1">
              <div className="w-12 h-12 rounded-xl bg-cyan-600/20 text-cyan-400 flex items-center justify-center mb-4">
                <Layers className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white mb-2">Follow & Create</h4>
              <p className="text-sm text-gray-400 leading-relaxed">
                Follow the characters you love, save the episodes you can't forget, or write the
                next chapter yourself in the Create studio — free.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Community & Explore Highlight */}
      <section className="py-20 px-4 md:px-8 border-t border-[#181C26] bg-[#08090C]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-12">
          <div className="flex-1">
            <span className="text-xs font-extrabold uppercase tracking-widest text-pink-400 mb-3 block">
              Creator Community
            </span>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white font-display mb-4">
              Watch episodes, follow characters, create the next chapter
            </h3>
            <p className="text-gray-400 leading-relaxed mb-6">
              Every published episode appears in the Episodes feed. Follow a character to keep up
              with their story, save episodes to your favorites, or create your own episode with
              any character — script, voice, and motion included.
            </p>
            <button
              onClick={onExplore}
              className="px-6 py-3 rounded-xl bg-[#161B28] hover:bg-[#20273B] border border-purple-500/30 text-white font-semibold text-sm flex items-center gap-2 transition-all"
            >
              <Compass className="w-4 h-4 text-purple-400" />
              <span>Browse Episodes</span>
            </button>
          </div>

          <div className="flex-1 grid grid-cols-2 gap-3">
            {CHARACTERS.slice(3, 7).map(c => (
              <div key={c.name} className="rounded-2xl overflow-hidden border border-white/10 shadow-lg aspect-square">
                <img
                  src={c.file}
                  alt={c.name}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 px-4 md:px-8 border-t border-[#181C26] bg-[#08090C]">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h3 className="text-3xl font-extrabold text-white font-display mb-3">
              Frequently Asked Questions
            </h3>
            <p className="text-gray-400 text-sm">
              Everything you need to know about KANTHI AI living influencers.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#10131C] border border-[#1F2433] overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4"
                  >
                    <span className="font-semibold text-white text-sm sm:text-base">{faq.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-gray-400 transition-transform ${
                        isOpen ? 'rotate-180 text-purple-400' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs sm:text-sm text-gray-300 leading-relaxed border-t border-white/5 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#181C26] bg-[#07080B] py-12 px-4 md:px-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-400 p-[1px]">
              <div className="w-full h-full bg-[#08090C] rounded-[7px] flex items-center justify-center font-display font-extrabold text-white text-sm">
                K
              </div>
            </div>
            <div>
              <div className="font-display font-black text-white text-base">KANTHI AI</div>
              <div className="text-[11px] text-gray-500">Meet living influencers. Follow their story.</div>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs text-gray-400">
            <button onClick={onStartCreating} className="hover:text-white transition-colors">
              Create Episode
            </button>
            <button onClick={onExplore} className="hover:text-white transition-colors">
              Episodes
            </button>
            <span className="flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              Free, forever
            </span>
            <span>© {new Date().getFullYear()} KANTHI AI. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
