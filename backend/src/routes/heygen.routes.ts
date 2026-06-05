import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
const HEYGEN_KEY = process.env.HEYGEN_API_KEY ?? '';
const HG_BASE = 'https://api.heygen.com';

function hgHeaders() {
  return { 'X-Api-Key': HEYGEN_KEY, 'Content-Type': 'application/json', 'Accept': 'application/json' };
}

// GET /api/heygen/avatars
router.get('/avatars', authMiddleware, async (_req: Request, res: Response) => {
  try {
    const r = await fetch(`${HG_BASE}/v2/avatars`, { headers: hgHeaders() });
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (e) {
    res.status(500).json({ error: 'Proxy error', detail: String(e) });
  }
});

// GET /api/heygen/voices
router.get('/voices', authMiddleware, async (_req: Request, res: Response) => {
  try {
    const r = await fetch(`${HG_BASE}/v2/voices`, { headers: hgHeaders() });
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (e) {
    res.status(500).json({ error: 'Proxy error', detail: String(e) });
  }
});

// POST /api/heygen/video/generate
router.post('/video/generate', authMiddleware, async (req: Request, res: Response) => {
  try {
    const r = await fetch(`${HG_BASE}/v2/video/generate`, {
      method: 'POST',
      headers: hgHeaders(),
      body: JSON.stringify(req.body),
    });
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (e) {
    res.status(500).json({ error: 'Proxy error', detail: String(e) });
  }
});

// GET /api/heygen/video/status/:videoId
router.get('/video/status/:videoId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const r = await fetch(`${HG_BASE}/v1/video_status.get?video_id=${req.params.videoId}`, { headers: hgHeaders() });
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (e) {
    res.status(500).json({ error: 'Proxy error', detail: String(e) });
  }
});

export default router;
