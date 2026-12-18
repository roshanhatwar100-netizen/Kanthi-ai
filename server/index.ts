import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { SERVER_CONFIG } from './config.js';
import { requireAuth, getAuthenticatedUserId, requireAdmin } from './auth.js';
import { db } from './db.js';
import { enhancePromptWithGemini, generateImageWithGemini } from './gemini.js';
import { checkContentSafety } from './moderation.js';
import { validateRealEmail } from './emailValidation.js';
import { generateAudioWithGemini } from './audio.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProd = process.env.NODE_ENV === 'production';
// Vercel serverless: the Express app is imported by api/index.ts — never start a listener there.
const isVercel = process.env.VERCEL === '1';
const rootDir = path.resolve(__dirname, '..');

// Exported for the Vercel serverless wrapper (api/index.ts) which forwards
// requests to this app without starting its own listener.
export const app = express();

// Enable CORS and high-limit JSON parser for images
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Middleware to extract user UID from headers or body
const getUserId = (req: express.Request): string => {
  return getAuthenticatedUserId(req) || 'guest';
};

// --- PUBLIC & SYSTEM APIS ---

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    platform: 'KANTHI AI',
    timestamp: new Date().toISOString(),
    geminiConfigured: SERVER_CONFIG.hasGeminiKey,
  });
});

app.get('/api/config', (req, res) => {
  // Vercel (and Cloudflare) attach the visitor's country as a request header.
  const country =
    (req.headers['x-vercel-ip-country'] as string) ||
    (req.headers['cf-ipcountry'] as string) ||
    null;
  res.json({
    appName: 'KANTHI AI',
    tagline: 'Meet living influencers. Follow their story.',
    hasGeminiKey: SERVER_CONFIG.hasGeminiKey,
    supportedModels: SERVER_CONFIG.supportedModels,
    country,
    isIndia: country === null ? true : country === 'IN',
  });
});

// All routes below this point require a verified Firebase ID token.
app.use('/api', requireAuth);

// --- USER SYNC & PROFILE ---

app.post('/api/user/sync', async (req, res) => {
  try {
    const authUser = (req as any).auth;
    const uid = String(authUser?.uid || '');
    const email = String(authUser?.email || '');
    const { displayName, photoURL } = req.body || {};
    if (!uid || !email) {
      return res.status(400).json({ error: 'Authenticated Firebase account is missing uid/email.' });
    }

    const emailValidation = validateRealEmail(email);
    if (!emailValidation.isValid) {
      return res.status(400).json({ error: emailValidation.error });
    }

    let user = await db.getOrCreateUser(uid, email, displayName, photoURL);
    const isAdminAccount = SERVER_CONFIG.adminUids.includes(uid) || SERVER_CONFIG.adminEmails.includes(email.toLowerCase());
    if (isAdminAccount && user.role !== 'admin') {
      user = await db.updateUser(uid, { role: 'admin' });
    }
    res.json({ user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/user/generations', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') {
      return res.status(401).json({ error: 'Please sign in.' });
    }
    const gens = await db.getUserGenerations(uid);
    res.json({ generations: gens });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- PROMPT ENHANCER ---

app.post('/api/enhance-prompt', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return res.status(400).json({ error: 'Prompt cannot be empty.' });
    }

    if (!SERVER_CONFIG.hasGeminiKey) {
      return res.status(503).json({
        error: 'Gemini API is not configured on the server. Please set GEMINI_API_KEY in the environment.'
      });
    }

    const enhanced = await enhancePromptWithGemini(prompt.trim());
    res.json(enhanced);
  } catch (err: any) {
    console.error('Prompt enhance error:', err);
    res.status(500).json({ error: err.message || 'Prompt enhancement failed.' });
  }
});

// --- IMAGE GENERATION ---

app.post('/api/generate/image', async (req, res) => {
  const uid = getUserId(req);
  if (uid === 'guest') {
    return res.status(401).json({ error: 'Please sign in to generate images.' });
  }

  const {
    prompt,
    negativePrompt,
    model = 'gemini-3.1-flash-image-preview',
    aspectRatio = '1:1',
    resolution = '1K',
    projectId
  } = req.body;

  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    return res.status(400).json({ error: 'Please enter a generation prompt.' });
  }

  // 1. Content Safety & Moderation check
  const safety = checkContentSafety(prompt, negativePrompt);
  if (safety.status === 'blocked') {
    return res.status(400).json({
      error: `Generation blocked: ${safety.reason}`,
      moderation: safety
    });
  }

  // 2. Load the user (for the author name on the generation record)
  const user = await db.getUser(uid);

  const generationId = `gen_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  try {
    // 3. Verify API Key
    if (!SERVER_CONFIG.hasGeminiKey) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server.'
      });
    }

    // 5. Call Gemini
    const result = await generateImageWithGemini({
      prompt: prompt.trim(),
      negativePrompt: negativePrompt?.trim(),
      model,
      aspectRatio,
      resolution
    });

    // 6. Record completed generation
    const genDoc = {
      generationId,
      uid,
      prompt: prompt.trim(),
      negativePrompt: negativePrompt?.trim(),
      model: result.modelUsed || model,
      aspectRatio,
      resolution,
      imageUrl: result.imageUrl,
      mediaType: 'image' as const,
      mediaUrl: result.imageUrl,
      status: 'completed' as const,
      createdAt: new Date().toISOString(),
      isPublic: false,
      likes: 0,
      likedBy: [],
      authorName: user?.displayName || 'Creator',
      projectId: projectId || undefined
    };

    await db.saveGeneration(genDoc);

    return res.json({
      success: true,
      generation: genDoc
    });
  } catch (err: any) {
    console.error('Image generation error:', err);
    return res.status(500).json({
      error: `Generation failed: ${err.message || 'Service temporarily unavailable'}.`
    });
  }
});

// --- AUDIO GENERATION (TEXT TO SPEECH / MUSIC) ---

app.post('/api/generate/audio', async (req, res) => {
  const uid = getUserId(req);
  if (uid === 'guest') {
    return res.status(401).json({ error: 'Please sign in to generate audio.' });
  }

  const {
    prompt,
    type = 'speech',
    voice = 'studio_female',
    genre = 'cinematic',
    projectId
  } = req.body;

  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    return res.status(400).json({ error: 'Please enter audio text or prompt.' });
  }

  const safety = checkContentSafety(prompt);
  if (safety.status === 'blocked') {
    return res.status(400).json({
      error: `Generation blocked: ${safety.reason}`,
      moderation: safety
    });
  }

  const user = await db.getUser(uid);

  const generationId = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  try {
    const result = await generateAudioWithGemini({
      prompt: prompt.trim(),
      type,
      voice,
      genre
    });

    const genDoc = {
      generationId,
      uid,
      prompt: prompt.trim(),
      model: result.modelUsed,
      aspectRatio: '1:1',
      resolution: '48kHz High-Fidelity Audio',
      imageUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80',
      mediaType: 'audio' as const,
      mediaUrl: result.audioUrl,
      duration: `${result.durationSeconds}s`,
      audioVoice: result.voiceOrGenre,
      status: 'completed' as const,
      createdAt: new Date().toISOString(),
      isPublic: false,
      likes: 0,
      likedBy: [],
      authorName: user?.displayName || 'Creator',
      projectId: projectId || undefined
    };

    await db.saveGeneration(genDoc);

    return res.json({
      success: true,
      generation: genDoc
    });
  } catch (err: any) {
    return res.status(500).json({
      error: `Audio generation failed: ${err.message || 'Service temporarily unavailable'}.`
    });
  }
});

// --- GENERATION ACTIONS ---

app.delete('/api/generations/:id', async (req, res) => {
  try {
    const uid = getUserId(req);
    const id = req.params.id as string;
    const deleted = await db.deleteGeneration(id, uid);
    if (!deleted) {
      return res.status(404).json({ error: 'Generation not found or unauthorized' });
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/generations/:id/project', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const id = req.params.id as string;
    const { projectId } = req.body;
    const updated = await db.assignGenerationToProject(id, uid, projectId || null);
    res.json({ success: true, generation: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- EXPLORE / EPISODES FEED (living influencers) ---
// The public feed is published episodes from all creators, newest first.
// No likes on episodes — follow the character instead.

app.get('/api/explore', async (req, res) => {
  try {
    const items = await db.getPublishedEpisodes();
    res.json({ items });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/report', async (req, res) => {
  try {
    const uid = getUserId(req);
    const { generationId, episodeId, reason } = req.body;
    if ((!generationId && !episodeId) || !reason) {
      return res.status(400).json({ error: 'generationId or episodeId and reason are required.' });
    }
    const report = await db.createReport(uid, reason, { generationId, episodeId });
    res.json({ success: true, report });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- PROJECTS ---

app.get('/api/projects', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const projects = await db.getUserProjects(uid);
    res.json({ projects });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const { name, description, coverImage, characterId } = req.body;
    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'Project name is required.' });
    }
    const project = await db.createProject(uid, name.trim(), description || '', coverImage, characterId);
    res.json({ project });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  try {
    const uid = getUserId(req);
    const id = req.params.id as string;
    const deleted = await db.deleteProject(id, uid);
    if (!deleted) return res.status(404).json({ error: 'Project not found or unauthorized' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- EPISODES (living influencers) ---

app.post('/api/episodes', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const {
      characterId, characterName, characterFile, title, script, niche, topic,
      language, voiceGenerationId, voiceUrl, videoPrompts, videoStyle, motion,
      seriesId, status
    } = req.body || {};
    if (!characterId || !title || !script) {
      return res.status(400).json({ error: 'characterId, title and script are required.' });
    }
    const safety = checkContentSafety(script);
    if (safety.status === 'blocked') {
      return res.status(400).json({ error: `Episode blocked: ${safety.reason}`, moderation: safety });
    }
    const user = await db.getUser(uid);
    const episodeId = `ep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const episodeOrder = await db.getNextEpisodeOrder(characterId);
    const now = new Date().toISOString();
    const episode = {
      episodeId,
      uid,
      authorName: user?.displayName || 'Creator',
      characterId,
      characterName: characterName || characterId,
      characterFile: characterFile || '',
      title: String(title).trim(),
      script: String(script).trim(),
      niche: niche || '',
      topic: topic || '',
      language: language || 'hinglish',
      voiceGenerationId: voiceGenerationId || undefined,
      voiceUrl: voiceUrl || undefined,
      videoPrompts: Array.isArray(videoPrompts) ? videoPrompts : [],
      videoStyle: videoStyle || 'talking',
      motion: motion || 'zoom-in',
      seriesId: seriesId || undefined,
      episodeOrder,
      status: status === 'published' ? 'published' as const : 'draft' as const,
      createdAt: now,
      updatedAt: now
    };
    await db.saveEpisode(episode);
    res.json({ success: true, episode });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/episodes/mine', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const episodes = await db.getUserEpisodes(uid);
    res.json({ episodes });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/episodes/feed', async (req, res) => {
  try {
    const episodes = await db.getPublishedEpisodes();
    res.json({ episodes });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/episodes/character/:characterId', async (req, res) => {
  try {
    const episodes = await db.getCharacterEpisodes(req.params.characterId as string);
    res.json({ episodes });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/episodes/:id/publish', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const episode = await db.updateEpisode(req.params.id as string, uid, { status: 'published' });
    res.json({ success: true, episode });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/episodes/:id/series', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const { seriesId } = req.body || {};
    const episode = await db.updateEpisode(req.params.id as string, uid, { seriesId: seriesId || undefined });
    res.json({ success: true, episode });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/episodes/:id', async (req, res) => {
  try {
    const uid = getUserId(req);
    const deleted = await db.deleteEpisode(req.params.id as string, uid);
    if (!deleted) return res.status(404).json({ error: 'Episode not found or unauthorized' });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- FOLLOWS (living influencers) ---

app.post('/api/follows/:characterId', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in to follow.' });
    const followed = await db.toggleFollow(uid, req.params.characterId as string);
    res.json({ success: true, followed });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/follows', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const follows = await db.getUserFollows(uid);
    const idsParam = String(req.query.ids || '');
    const ids = idsParam.split(',').map(v => v.trim()).filter(Boolean);
    const counts = ids.length ? await db.getFollowerCounts(ids) : {};
    res.json({ follows, counts });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- EPISODE FAVORITES ---

app.get('/api/episode-favorites', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const episodes = await db.getUserEpisodeFavorites(uid);
    res.json({ episodes });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/episode-favorites', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const { episodeId } = req.body || {};
    if (!episodeId) return res.status(400).json({ error: 'episodeId required.' });
    const favorited = await db.toggleEpisodeFavorite(uid, episodeId);
    res.json({ success: true, favorited });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- FAVORITES ---

app.get('/api/favorites', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const favorites = await db.getUserFavorites(uid);
    res.json({ favorites });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/favorites', async (req, res) => {
  try {
    const uid = getUserId(req);
    if (uid === 'guest') return res.status(401).json({ error: 'Please sign in.' });
    const { generationId } = req.body;
    if (!generationId) return res.status(400).json({ error: 'generationId required.' });
    const favorited = await db.toggleFavorite(uid, generationId);
    res.json({ success: true, favorited });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- ADMIN DASHBOARD & CONTROLS ---

const verifyAdmin = requireAdmin;

app.get('/api/admin/stats', verifyAdmin, async (req, res) => {
  try {
    const stats = await db.getAdminStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/users', verifyAdmin, async (req, res) => {
  try {
    const users = await db.getAllUsers();
    res.json({ users });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/users/:uid/suspend', verifyAdmin, async (req, res) => {
  try {
    const uid = req.params.uid as string;
    const { suspended } = req.body;
    const updatedUser = await db.updateUser(uid, { suspended: Boolean(suspended) });
    res.json({ success: true, user: updatedUser });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/reports', verifyAdmin, async (req, res) => {
  try {
    const reports = await db.getReports();
    res.json({ reports });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/reports/:id/resolve', verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id as string;
    const { status } = req.body;
    await db.resolveReport(id, status);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- FRONTEND INTEGRATION (Vite dev middleware or static dist) ---

async function startServer() {
  if (!isProd) {
    // Development mode: attach Vite middleware
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
      root: rootDir
    });
    app.use(vite.middlewares);
  } else if (!isVercel) {
    // Production mode: serve static build (skipped on Vercel — Vercel serves
    // the static dist/ output itself and routes /api/* to the serverless function).
    const distPath = path.resolve(rootDir, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = SERVER_CONFIG.port;
  app.listen(port, '0.0.0.0', () => {
    console.log(`🚀 KANTHI AI fullstack platform running on http://0.0.0.0:${port}`);
    console.log(`✨ Gemini AI: ${SERVER_CONFIG.hasGeminiKey ? 'Active & Ready' : 'Key missing (configure GEMINI_API_KEY)'}`);
  });
}

// Only auto-start a listener when this file is executed directly
// (e.g. `node dist-server/index.js`) and not on Vercel serverless, where
// api/index.ts imports the app without a listener.
const isMainEntry =
  process.argv[1] != null && import.meta.url === pathToFileURL(process.argv[1]).href;

if (!isVercel && isMainEntry) {
  startServer().catch(err => {
    console.error('Failed to start KANTHI AI server:', err);
    process.exit(1);
  });
}
