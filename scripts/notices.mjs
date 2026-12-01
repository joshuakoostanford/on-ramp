import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
const lock = JSON.parse(read('package-lock.json'))
const sections = [
  'ON-RAMP / BUNDLED MATERIAL\n\nThe two workshop photographs come from the team’s original NGF midterm materials. The ink proofs are adaptations of those photographs; they are not additional events. The printed transfer artwork and its geometry were created for On-Ramp.',
  'BRICOLAGE GROTESQUE\n\n' + read('src/assets/type/BRICOLAGE-OFL.txt'),
  'DEPARTURE MONO\n\n' + read('src/assets/type/DEPARTURE-OFL.txt'),
  'GEOGRAPHIC DATA\n\n' + read('src/data/geo/README.md'),
]
for (const [dir, item] of Object.entries(lock.packages)) {
  if (!dir || item.dev || item.optional) continue
  const names = readdirSync(new URL(dir + '/', root))
  const notices = names.filter(name => /^(licen[sc]e|copying|notice)(\.|$)/i.test(name))
  const pkg = JSON.parse(read(dir + '/package.json'))
  const rights = notices.map(name => read(`${dir}/${name}`).trim()).join('\n\n')
  sections.push(`${pkg.name} ${pkg.version}\n${pkg.license || 'See package metadata'}\n\n${rights || pkg.repository?.url || ''}`)
}
writeFileSync(resolve(process.argv[2] || 'dist/NOTICES.txt'), sections.join('\n\n' + '—'.repeat(50) + '\n\n') + '\n')
