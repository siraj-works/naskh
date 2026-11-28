// Preflight secret scan. Runs before every publish (prepublishOnly).
// Fails if tracked files contain credential-shaped strings.
const { execSync } = require('child_process');
const patterns = [
  /npm_[A-Za-z0-9]{30,}/,        // npm access tokens
  /ghp_[A-Za-z0-9]{30,}/,        // GitHub classic PATs
  /github_pat_[A-Za-z0-9_]{30,}/,// GitHub fine-grained PATs
  /_authToken\s*=\s*\S+/,        // npmrc auth lines
];
const files = execSync('git ls-files', { encoding: 'utf8' }).trim().split('\n');
const fs = require('fs');
let bad = 0;
for (const f of files) {
  let text;
  try { text = fs.readFileSync(f, 'utf8'); } catch { continue; }
  for (const re of patterns) {
    const m = text.match(re);
    if (m) { console.error(`PREFLIGHT FAIL: ${f}: matches ${re}`); bad++; }
  }
}
if (fs.existsSync('.npmrc')) { console.error('PREFLIGHT FAIL: .npmrc present in package dir'); bad++; }
if (bad) { console.error(`${bad} secret-pattern hit(s). Aborting.`); process.exit(1); }
console.log(`preflight: ${files.length} tracked files clean`);
