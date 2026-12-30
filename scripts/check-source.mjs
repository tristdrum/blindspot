import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// Only report paths. Never include the matched credential in CI logs.
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0')
for (const file of files.filter(file => /\.(?:sql|tsx?|m?js|md|json|ya?ml)$/.test(file))) {
  if (/(?:sb_secret_|sk-proj-)[\w-]{16,}|eyJ[\w-]{12,}\.eyJ[\w-]+\.[\w-]{16,}|VITE_(?:OPENAI|TOGETHER|GROQ)_API_KEY/.test(readFileSync(file, 'utf8'))) {
    throw new Error('Remove server credentials or browser provider keys from ' + file)
  }
}
