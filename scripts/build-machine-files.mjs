import { readFile, writeFile } from 'node:fs/promises'
import { renderMachineFiles } from './machine-files.mjs'

// Writes public/llms.txt, public/llms-full.txt and public/resume.json from the
// English résumé data. Run it after editing cv-data-en.json or cv-config.json
// (npm run resume:data); a unit test fails while the files are out of date.
const data = JSON.parse(await readFile('public/cv-data-en.json', 'utf8'))
const config = JSON.parse(await readFile('public/cv-config.json', 'utf8'))

for (const [name, content] of Object.entries(renderMachineFiles(data, config))) {
  await writeFile(`public/${name}`, content)
  console.log(`Wrote public/${name} (${content.length} characters)`)
}
