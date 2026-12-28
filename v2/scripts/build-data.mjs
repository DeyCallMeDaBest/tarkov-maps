// Builds the app's game-data files from tarkov.dev's static JSON feed (json.tarkov.dev).
//   node scripts/build-data.mjs [outDir] [--chunks]
// Writes data-pve.json, data-pvp.json, items-pve.json, items-pvp.json into outDir (default ".").
// Runs in GitHub Actions every 6 hours. Never replaces good files with broken ones.
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {SOURCES, buildData} from './data-lib.mjs';

const outDir = (process.argv[2] && !process.argv[2].startsWith('--')) ? process.argv[2] : '.';
const wantChunks = process.argv.includes('--chunks');
const FEEDS = {pve: 'https://json.tarkov.dev/pve/', pvp: 'https://json.tarkov.dev/regular/'};
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(base, name){
  for (let a = 0; a < 3; a++){
    try{
      const r = await fetch(base + name, {headers: {'User-Agent': 'tarkov-maps data builder (fan-made, github pages)'}});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    }catch(e){
      if (a === 2) throw new Error(name + ': ' + e.message);
      await sleep(4000 * (a + 1));
    }
  }
}
const strip = s => s.replace(/"(ts|built)":\d+/g, '');
const same = (file, text) => existsSync(file) && strip(readFileSync(file, 'utf8')) === strip(text);
function put(file, text){
  if (same(file, text)){ console.log(file + ': no data changes.'); return; }
  writeFileSync(file, text); console.log(file + ' written: ' + (text.length / 1048576).toFixed(2) + ' MB');
}

let wrote = 0;
for (const mode of Object.keys(FEEDS)){
  const R = {}; const failed = [];
  await Promise.all(SOURCES.map(async n => { try{ R[n] = await get(FEEDS[mode], n); }catch(e){ failed.push(e.message); } }));
  if (failed.length){ console.log('[' + mode + '] source files unavailable (' + failed.join(' | ') + ') - keeping existing files.'); continue; }
  let built;
  try{ built = buildData(R, mode); }catch(e){ console.log('[' + mode + '] build failed: ' + e.message + ' - keeping existing files.'); continue; }
  const {data, items, stats} = built;
  console.log('[' + mode + '] stats: ' + JSON.stringify(stats));
  if (stats.tasks < 300 || stats.ammo < 120 || stats.mapsOk < 10 || stats.items < 3000){
    console.log('[' + mode + '] core data incomplete - keeping existing files.'); continue;
  }
  const dj = JSON.stringify(data), ij = JSON.stringify(items);
  put(outDir + '/data-' + mode + '.json', dj);
  put(outDir + '/items-' + mode + '.json', ij);
  wrote++;
  if (wantChunks && mode === 'pve'){
    // developer aid: the data split into small text chunks
    const dir = outDir + '/dev-chunks'; mkdirSync(dir, {recursive: true});
    const N = 60000; let k = 0;
    for (let i = 0; i < dj.length; i += N) writeFileSync(dir + '/d' + String(k++).padStart(3, '0') + '.txt', dj.slice(i, i + N));
    writeFileSync(dir + '/count.txt', String(k));
    console.log('chunks: ' + k);
  }
}
console.log(wrote ? 'done.' : 'nothing written.');
