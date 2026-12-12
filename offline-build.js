// Run after Vite so every hashed asset (including both font formats) is known.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const worker = readFileSync('worker.js', 'utf8')
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) =>
    (entry.parentPath + '/' + entry.name)
      .replaceAll('\\', '/')
      .replace(/^dist\//, ''),
  )
  .sort()
const hash = createHash('sha256').update(worker)
for (const file of files) hash.update(file).update(readFileSync('dist/' + file))
writeFileSync(
  'dist/sw.js',
  'const version = ' +
    JSON.stringify(hash.digest('hex').slice(0, 16)) +
    '\nconst files = ' +
    JSON.stringify(files) +
    '\n' +
    worker,
)
