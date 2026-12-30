import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'

const html = readFileSync('dist/index.html', 'utf8')
const initial = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map(match => match[1])
assert.ok(initial.length, 'No entry script')
const bytes = initial.reduce((total, file) => total + gzipSync(readFileSync('dist' + file)).length, 0)
console.log('Initial scripts (gzip bytes)', bytes)
assert.ok(bytes <= 105000, 'Initial scripts exceed 105 kB gzipped')
assert.doesNotMatch(html, /fonts\.googleapis\.com|node_modules/)
for (const file of readdirSync('dist/assets').filter(file => file.endsWith('.js'))) {
  const source = readFileSync('dist/assets/' + file, 'utf8')
  if (/api\.(openai\.com|groq\.com|together\.xyz)|(?:sb_secret_|sk-proj-)[A-Za-z0-9_-]{16,}/.test(source)) {
    throw new Error('Unexpected server-only provider configuration in ' + file)
  }
}
