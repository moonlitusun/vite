import { describe, expect, test } from 'vitest'
import { resolveConfig } from '../../config'
import { isModuleCSSRequest, preprocessCSS } from '../../plugins/css'

const cssLanguages = [
  'css',
  'less',
  'sass',
  'scss',
  'styl',
  'stylus',
  'pcss',
  'postcss',
  'sss',
]

describe('ESBoot CSS Modules query', () => {
  for (const extension of cssLanguages) {
    test(`recognizes .${extension}?module`, () => {
      expect(isModuleCSSRequest(`/style.${extension}?module`)).toBe(true)
      expect(isModuleCSSRequest(`/style.${extension}?module&direct`)).toBe(true)
      expect(isModuleCSSRequest(`/style.${extension}?module&t=123`)).toBe(true)
    })

    test(`leaves .${extension} without ?module global`, () => {
      expect(isModuleCSSRequest(`/style.${extension}`)).toBe(false)
      expect(isModuleCSSRequest(`/style.module.${extension}`)).toBe(false)
      expect(isModuleCSSRequest(`/style.${extension}?modules`)).toBe(false)
      expect(isModuleCSSRequest(`/style.${extension}?module=false`)).toBe(false)
    })
  }

  for (const transformer of ['postcss', 'lightningcss'] as const) {
    for (const extension of ['css', 'scss']) {
      test(`${transformer} compiles .${extension}?module and preserves global CSS`, async () => {
        const config = await resolveConfig(
          {
            configFile: false,
            css: { transformer, preprocessorMaxWorkers: 0 },
          },
          'serve',
        )
        const source = '.example { color: red; }'
        const id = `/style.${extension}`
        const result = await preprocessCSS(source, `${id}?module`, config)
        const direct = await preprocessCSS(
          source,
          `${id}?module&direct`,
          config,
        )
        const classname = result.modules!.example

        expect(classname).not.toBe('example')
        expect(result.code).toContain(`.${classname}`)
        expect(direct.modules).toStrictEqual(result.modules)

        const global = await preprocessCSS(source, id, config)
        expect(global.modules).toBeUndefined()
        expect(global.code).toContain('.example')
      })
    }
  }
})
