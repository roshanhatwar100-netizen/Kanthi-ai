// Shared in-browser photo animator (extracted from the removed standalone
// ImageAnimator component). Used by InfluencerStudio to render an episode's
// 5s vertical video from a character portrait. No server involved.
export type MotionPreset = 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right';

// Draw one animation frame. t is 0..1 progress through the clip.
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  t: number,
  motion: MotionPreset,
  W: number,
  H: number
) {
  const base = Math.max(W / img.width, H / img.height);
  const ZOOM_RANGE = 0.28;
  let scale = base;
  let dx = 0;
  let dy = 0;
  if (motion === 'zoom-in') {
    scale = base * (1 + ZOOM_RANGE * t);
  } else if (motion === 'zoom-out') {
    scale = base * (1 + ZOOM_RANGE * (1 - t));
  } else {
    // pans run slightly zoomed-in so edges never show
    scale = base * (1 + ZOOM_RANGE);
    const travel = W * 0.12;
    dx = motion === 'pan-left' ? travel / 2 - travel * t : -travel / 2 + travel * t;
  }
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(img, (W - dw) / 2 + dx, (H - dh) / 2 + dy, dw, dh);
}
