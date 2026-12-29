// Node 는 확장자 없는 TS import 를 못 풀어서, 설치된 Vite 로 sim.ts 를 불러 돌린다
// 쓰는 법: npm run sim -- 판수 [방법] [난이도]
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error' });
const { main } = await server.ssrLoadModule('/tools/sim.ts');
main(Number(process.argv[2] ?? 6), process.argv[3], Number(process.argv[4] ?? 1));
await server.close();
