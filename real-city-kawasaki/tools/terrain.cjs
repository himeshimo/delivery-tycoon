'use strict';
// Run the shipped converter unmodified, including the browser's lossless PNG decoder.
// Usage and external data credits: ../docs/terrain.md
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {heightFn} = require('./prepare.js');
const args = process.argv.slice(2);
const mode = args.shift();
const file = path.resolve(args.shift() || path.join(__dirname, '../data/dem.json'));
const channel = args.shift() || (process.platform === 'win32' ? 'msedge' : 'chrome');
const sites = [
  ['中央', 35.6160, 139.5685],
  ['登戸駅付近', 35.6208, 139.5702],
  ['向ヶ丘遊園駅付近', 35.6177, 139.5648],
  ['北西部', 35.6230, 139.5595],
  ['南西部', 35.6085, 139.5600],
  ['南東部', 35.6085, 139.5770],
];
function check(d) {
  const sum = Object.values(d.used).reduce((a,b) => a+b, 0);
  if (d.n !== 257 || d.step !== 8 || d.heights.length !== d.n*d.n ||
      !d.heights.every(Number.isFinite) || sum !== d.heights.length ||
      d.origin.join(',') !== '139.5685,35.616' || d.scale.join(',') !== '90596,110950') {
    throw Error('Invalid grid, source counts or coordinate system');
  }
  const H = heightFn(d);
  for (let k = 0; k < d.heights.length; ++k) {
    if (H((k % d.n)*8 - 1024, Math.floor(k/d.n)*8 - 1024) !== d.heights[k])
      throw Error('Vertex mismatch: ' + k);
  }
  const samples = sites.map(([name,lat,lon]) => {
    const x = (lon - d.origin[0])*d.scale[0], y = (lat - d.origin[1])*d.scale[1];
    return {name, lat, lon, display: +H(x,y).toFixed(3)};
  });
  console.log(JSON.stringify({date:d.date, used:d.used, min:Math.min(...d.heights),
    max:Math.max(...d.heights), bytes:d.records.reduce((a,t)=>a+t.bytes,0),
    gridSHA256:createHash('sha256').update(JSON.stringify(d.heights)).digest('hex')}));
  return samples;
}
async function convert() {
  if (fs.existsSync(file)) throw Error('Destination already exists. Specify another file.');
  const browser = await require('playwright').chromium.launch({channel, headless:true});
  try {
    const page = await browser.newPage();
    page.on('console', msg=>console.log(msg.text()));
    await page.addScriptTag({path:path.join(__dirname,'elevation.js')});
    const d = await page.evaluate(()=>elevation(s=>console.log(s)));
    check(d);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file, JSON.stringify(d), {flag:'wx'});
    console.log(file);
  } finally { await browser.close(); }
}
async function main() {
  if (mode === 'fetch') return convert();
  if (mode !== 'check' && mode !== 'compare') throw Error('Expected fetch|check|compare [JSON file] [browser channel]');
  const samples = check(JSON.parse(fs.readFileSync(file,'utf8')));
  if (mode === 'compare') {
    // Six sequential queries against GSI's separate point-elevation service.
    for (const s of samples) {
      const url = 'https://cyberjapandata2.gsi.go.jp/general/dem/scripts/getelevation.php?' +
        new URLSearchParams({lon:s.lon,lat:s.lat,outtype:'JSON'});
      const response = await fetch(url,{signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw Error(url + ' returned HTTP ' + response.status);
      const {elevation,hsrc} = await response.json();
      if (!Number.isFinite(Number(elevation)) || elevation == null) throw Error('No reference elevation for '+url);
      Object.assign(s,{ref:+elevation,hsrc,difference:+(s.display-elevation).toFixed(3)});
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  console.table(samples);
}
main().catch(e=>{console.error(e);process.exitCode=1});
