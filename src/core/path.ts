// 판 좌표 720×540. 몹은 네모 길을 반시계로 돈다
export const VIEW = { w: 720, h: 540 };
export const PATH = { x0: 45, y0: 42, x1: 675, y1: 498 };
export const COLS = 6, ROWS = 4, SLOTS = COLS * ROWS, CELL = 92, FX = 84, FY = 86;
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
export const slotPos = (i: number) => ({ x: FX + ((i % COLS) + 0.5) * CELL, y: FY + (Math.floor(i / COLS) + 0.5) * CELL });
