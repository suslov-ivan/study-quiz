import { mathjax } from '@mathjax/src/js/mathjax.js'
import { TeX } from '@mathjax/src/js/input/tex.js'
import '@mathjax/src/js/input/tex/ams/AmsConfiguration.js'
import { SVG } from '@mathjax/src/js/output/svg.js'
import { liteAdaptor } from '@mathjax/src/js/adaptors/liteAdaptor.js'
import { RegisterHTMLHandler } from '@mathjax/src/js/handlers/html.js'

mathjax.asyncLoad = (file) => import(file)
const adaptor = liteAdaptor()
RegisterHTMLHandler(adaptor)

const document = mathjax.document('', {
  InputJax: new TeX({
    packages: ['base', 'ams'],
    formatError: (_jax, error) => {
      throw new Error(error.message, { cause: error })
    },
  }),
  // Each expression is stored as one image, so MathJax must not split inline math.
  OutputJax: new SVG({ fontCache: 'none', linebreaks: { inline: false } }),
})

export async function renderFormula(value, display = false) {
  const container = await mathjax.handleRetriesFor(() => document.convert(value, { display }))
  const children = adaptor.childNodes(container)
  const [svg] = children
  if (children.length !== 1 || adaptor.kind(svg) !== 'svg') {
    throw new Error('Expected one complete SVG for formula: ' + value)
  }
  if (adaptor.tags(svg, 'text').length) {
    throw new Error('Formula requires a character outside MathJax SVG paths: ' + value)
  }
  const width = adaptor.getAttribute(svg, 'width')
  const height = adaptor.getAttribute(svg, 'height')
  const verticalAlign = adaptor.getStyle(svg, 'vertical-align') || '0'
  adaptor.removeAttribute(svg, 'style')
  // SVG data is used as an image; remove the redundant per-node TeX metadata.
  for (const node of adaptor.tags(svg, 'g')) {
    adaptor.removeAttribute(node, 'data-latex')
  }

  return { svg: adaptor.outerHTML(svg), width, height, verticalAlign }
}
