// Copies the game rules out of index.html into the online server, so both run
// the same code. Run from the repo root after editing the GAME CORE block:
//   node tools/sync-core.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const page = readFileSync('index.html', 'utf8');
const core = page.slice(page.indexOf('/* <core> */'), page.indexOf('/* </core> */'));
if (!core.includes('const Ops =')) throw new Error('GAME CORE block not found in index.html');
writeFileSync('supabase/functions/room/core.js',
  `// Generated from index.html by tools/sync-core.mjs. Edit it there, not here.\n${core}\nexport { cleanCode, cleanName, MAX_PLAYERS, Ops, publicView, Rules };\n`);
console.log('supabase/functions/room/core.js updated');
