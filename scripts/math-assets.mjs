import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { normalizePath } from 'vite'
import { mathKey, splitMathText } from '../src/shared/lib/mathText.ts'
import { renderFormula } from './math-renderer.mjs'

const moduleId = 'virtual:study-math'
const resolvedId = '\0' + moduleId

function collectFormulas(value, formulas) {
  if (typeof value === 'string') {
    for (const part of splitMathText(value)) {
      if (part.kind === 'math') {
        formulas.set(mathKey(part.value, part.display), part)
      }
    }
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectFormulas(item, formulas)
    }
    return
  }
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) {
      collectFormulas(item, formulas)
    }
  }
}

export function mathAssets() {
  let directory
  let building

  return {
    name: 'study-math-assets',
    configResolved(config) {
      directory = resolve(config.root, 'src/entities/subject/data')
      building = config.command === 'build'
    },
    resolveId(id) {
      return id === moduleId ? resolvedId : undefined
    },
    async load(id) {
      if (id !== resolvedId) {
        return undefined
      }
      const formulas = new Map()
      const files = await readdir(directory, { recursive: true })
      for (const filename of files.filter((file) => file.endsWith('.json'))) {
        const path = resolve(directory, filename)
        this.addWatchFile(path)
        collectFormulas(JSON.parse(await readFile(path, 'utf8')), formulas)
      }

      const entries = []
      for (const [key, { value, display }] of formulas) {
        const { svg, ...dimensions } = await renderFormula(value, display)
        let source
        if (building) {
          const reference = this.emitFile({ type: 'asset', name: 'formula.svg', source: svg })
          source = 'import.meta.ROLLUP_FILE_URL_' + reference
        } else {
          source = JSON.stringify('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))
        }
        entries.push(
          JSON.stringify(key) + ': { ...' + JSON.stringify(dimensions) + ', src: ' + source + ' }',
        )
      }
      return 'export default {' + entries.join(',') + '}'
    },
    handleHotUpdate({ file, server, modules }) {
      if (
        normalizePath(file).startsWith(normalizePath(directory) + '/') &&
        file.endsWith('.json')
      ) {
        const mathModule = server.moduleGraph.getModuleById(resolvedId)
        if (mathModule) {
          return [...modules, mathModule]
        }
      }
      return undefined
    },
  }
}
