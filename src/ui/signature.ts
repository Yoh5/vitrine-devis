/** Zone de signature au doigt (ou à la souris). Ce n'est pas une signature électronique au sens de la loi 43-20. */

export type Point = { x: number; y: number };

export const POINTS_MIN = 20;
export const LONGUEUR_MIN = 40;

/**
 * Assez de trait pour valoir paraphe : au moins 20 points et 40 px de longueur cumulée.
 * `debuts` : indices où commence un nouveau trait (le saut d'un trait à l'autre ne compte pas).
 */
export function assezDeTrait(points: Point[], debuts: number[] = []): boolean {
  if (points.length < POINTS_MIN) return false;
  const coupe = new Set(debuts);
  let longueur = 0;
  for (let i = 1; i < points.length; i++) {
    if (coupe.has(i)) continue;
    longueur += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return longueur >= LONGUEUR_MIN;
}

export function zoneSignature(canvas: HTMLCanvasElement, encre = '#1f3f8c') {
  const ctx = canvas.getContext('2d')!;
  const points: Point[] = [];
  const debuts: number[] = [];
  let actif = false;

  const ajuster = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = encre;
  };
  ajuster();
  canvas.style.touchAction = 'none';

  const pos = (e: PointerEvent): Point => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  canvas.addEventListener('pointerdown', (e) => {
    actif = true;
    canvas.setPointerCapture(e.pointerId);
    const p = pos(e);
    debuts.push(points.length);
    points.push(p);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!actif) return;
    const p = pos(e);
    points.push(p);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  });
  const lever = () => { actif = false; };
  canvas.addEventListener('pointerup', lever);
  canvas.addEventListener('pointercancel', lever);

  return {
    vide: () => !assezDeTrait(points, debuts),
    effacer: () => {
      points.length = 0;
      debuts.length = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
    /** PNG à fond transparent, recadré sur le trait. */
    png: async (): Promise<Uint8Array> => {
      const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
      const marge = 6, dpr = window.devicePixelRatio || 1;
      const x0 = Math.max(0, Math.min(...xs) - marge), y0 = Math.max(0, Math.min(...ys) - marge);
      const w = Math.max(...xs) - x0 + marge, h = Math.max(...ys) - y0 + marge;
      const out = document.createElement('canvas');
      out.width = Math.round(w * dpr);
      out.height = Math.round(h * dpr);
      out.getContext('2d')!.drawImage(canvas, x0 * dpr, y0 * dpr, w * dpr, h * dpr, 0, 0, out.width, out.height);
      const blob = await new Promise<Blob>((ok, ko) => out.toBlob((b) => (b ? ok(b) : ko(new Error('PNG impossible'))), 'image/png'));
      return new Uint8Array(await blob.arrayBuffer());
    },
  };
}
