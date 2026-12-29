// 판 좌표 720×890. 적은 네모 길을 반시계로 돈다
export const VIEW = { w: 720, h: 890 };
export const PATH = { x0: 46, y0: 72, x1: 674, y1: 846 };
export const COLS = 4, ROWS = 6, SLOTS = COLS * ROWS, CW = 136, CH = 112, FX = 88, FY = 122;
const W = PATH.x1 - PATH.x0, H = PATH.y1 - PATH.y0;
export const PATH_LEN = 2 * (W + H);

export function pathPos(s: number): { x: number; y: number } {
  let d = s % PATH_LEN;
  if (d < H) return { x: PATH.x0, y: PATH.y0 + d };
  d -= H;
  if (d < W) return { x: PATH.x0 + d, y: PATH.y1 };
  d -= W;
  if (d < H) return { x: PATH.x1, y: PATH.y1 - d };
  return { x: PATH.x1 - (d - H), y: PATH.y0 };
}
export const slotPos = (i: number) => ({ x: FX + ((i % COLS) + 0.5) * CW, y: FY + (Math.floor(i / COLS) + 0.5) * CH });
/** 새 유닛이 들어갈 자리 순서: 가운데부터 */
export const FILL = Array.from({ length: SLOTS }, (_, i) => i).sort((a, b) => dist(a) - dist(b) || a - b);
function dist(i: number) { const p = slotPos(i); return Math.round(Math.hypot(p.x - VIEW.w / 2, (p.y - 460) * 0.8)); }
