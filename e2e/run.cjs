// Runs every browser check in this folder against a dev server it starts on port 5199.
// A suite fails if any check prints FAIL, or if it crashes or exits non-zero (a crash prints no FAIL line).
// Usage: npm run e2e            (all suites)
//        npm run e2e -- went-well avatar-voice   (some suites)
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const dir = __dirname, PORT = 5199, BASE = `http://localhost:${PORT}/`;
const only = process.argv.slice(2);
const suites = fs.readdirSync(dir).filter(f => f.endsWith('.cjs') && f !== 'run.cjs')
  .filter(f => !only.length || only.includes(f.replace('.cjs', ''))).sort();

const up = () => new Promise(res => http.get(BASE, r => { r.resume(); res(true); }).on('error', () => res(false)));
(async () => {
  const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: path.join(dir, '..'), stdio: 'ignore', shell: process.platform === 'win32' });
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise(r => setTimeout(r, 500));
  if (!(await up())) { console.error('Dev server did not start on port ' + PORT); server.kill(); process.exit(1); }
  let pass = 0, fail = 0, broken = [];
  for (const s of suites) {
    const r = spawnSync(process.execPath, [path.join(dir, s)], { env: { ...process.env, URL: BASE }, encoding: 'utf8', timeout: 300000 });
    const out = (r.stdout || '') + (r.stderr || '');
    const p = (out.match(/^PASS /gm) || []).length, f = (out.match(/^FAIL /gm) || []).length;
    const crashed = r.status !== 0 && f === 0;
    pass += p; fail += f; if (f || crashed) broken.push(s);
    console.log(`${f || crashed ? '✗' : '✓'} ${s.padEnd(24)} ${p} passed${f ? `, ${f} failed` : ''}${crashed ? ', CRASHED' : ''}`);
    if (f || crashed) out.split('\n').filter(l => /^FAIL |Error/.test(l)).slice(0, 8).forEach(l => console.log('    ' + l));
  }
  server.kill();
  console.log(`\n${pass} checks passed, ${fail} failed, ${broken.length} of ${suites.length} suites with problems`);
  process.exit(broken.length ? 1 : 0);
})();
