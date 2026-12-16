import { specs as bootSpecs } from './boot.js'
import { specs as navSpecs } from './nav.js'
import { specs as themeSpecs } from './theme.js'
import { specs as particleSpecs } from './particle.js'
import { specs as practiceSpecs } from './practice.js'
import { specs as linkSpecs } from './link.js'

export function allSpecs(deps = {}) {
  return [
    ...bootSpecs(deps),
    ...navSpecs(deps),
    ...themeSpecs(deps),
    ...particleSpecs(deps),
    ...practiceSpecs(deps),
    ...linkSpecs(deps),
  ]
}
