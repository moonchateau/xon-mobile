/** `npm run test:races`: sets RACES (works the same in every shell) and runs races.test.ts. */
import { startVitest } from 'vitest/node';

process.env.RACES = '1';
const vitest = await startVitest('test', ['test/races.test.ts'], { run: true });
await vitest?.close();
