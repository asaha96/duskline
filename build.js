import { build } from 'esbuild'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { asset } from './files.js'

mkdirSync('dist', { recursive: true })
const text = (path) => readFileSync(path, 'utf8')
const notices = [
  'node_modules/three/LICENSE',
  'node_modules/ws/LICENSE',
  ...['peerjs', 'peerjs-js-binarypack', 'eventemitter3', 'webrtc-adapter', 'sdp', '@msgpack/msgpack'].map(
    (name) =>
      'node_modules/' +
      name +
      '/' +
      readdirSync('node_modules/' + name).find((f) => /^LICENSE(\.md)?$/i.test(f)),
  ),
  ...readdirSync('licenses')
    .sort()
    .map((f) => 'licenses/' + f),
]
  .map((file) => file + '\n' + text(file))
  .join('\n\n')
const options = { bundle: true, logLevel: 'warning', legalComments: 'inline' }
const paths = readdirSync('public', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && !entry.name.endsWith('.png'))
  .map((entry) => join(entry.parentPath, entry.name).replaceAll('\\', '/').slice('public'.length))
  .concat('/three.module.js', '/three.core.js')
  .sort()
const files = {}
for (const path of paths) files[path] = (await asset(path)).toString('base64')

// Replace only the asset reader. The server and WebSocket protocol stay unchanged.
await build({
  ...options,
  entryPoints: ['server.js'],
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  outfile: 'dist/Duskline.cjs',
  banner: { js: '/* Third-party notices\n' + notices.replaceAll('*/', '* /') + '\n*/' },
  define: { 'process.env.WS_NO_BUFFER_UTIL': 'true', 'process.env.WS_NO_UTF_8_VALIDATE': 'true' },
  plugins: [
    {
      name: 'embedded-assets',
      setup(ctx) {
        ctx.onLoad({ filter: /[\\/]files\.js$/ }, () => ({
          contents: `const files=${JSON.stringify(files)}
      export function asset(path) {
        if (!Object.hasOwn(files,path)) throw new Error('Missing asset')
        return Buffer.from(files[path],'base64')
      }`,
        }))
      },
    },
  ],
})

if (!process.argv.includes('--server-only')) {
  const css = text('public/style.css').replace(/url\(([^)]+)\)/g, (_, name) => {
    const bytes = files['/' + name]
    if (!bytes) throw new Error('Missing CSS asset ' + name)
    const type = name.endsWith('.woff2') ? 'font/woff2' : 'image/svg+xml'
    return 'url(data:' + type + ';base64,' + bytes + ')'
  })
  const result = await build({
    ...options,
    entryPoints: ['public/main.js'],
    write: false,
    platform: 'browser',
    minify: true,
    plugins: [
      {
        name: 'bundled-three',
        setup(ctx) {
          ctx.onResolve({ filter: /^\.\/three\.module\.js$/ }, () => ({
            path: join(process.cwd(), 'node_modules/three/build/three.module.js'),
          }))
        },
      },
    ],
  })
  const local = await build({
    ...options,
    entryPoints: ['offline.js'],
    write: false,
    platform: 'browser',
    globalName: 'DusklineLocal',
    minify: true,
  })
  const js =
    local.outputFiles[0].text +
    '\nwindow.dusklineOffline={connect:DusklineLocal.connect};\n' +
    result.outputFiles[0].text
  const html = text('public/index.html')
    .replace('<link rel="stylesheet" href="/style.css" />', () => '<style>' + css + '</style>')
    .replace(
      '<script type="module" src="/main.js"></script>',
      () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
    )
    .replace(
      '</body>',
      () => '<!-- Third-party notices\n' + notices.replaceAll('-->', '-- >') + '\n-->\n</body>',
    )
  writeFileSync('dist/Duskline-Solo.html', html)
  const peer = await build({
    ...options,
    entryPoints: ['peer.js'],
    write: false,
    platform: 'browser',
    globalName: 'DusklinePeer',
    minify: true,
  })
  mkdirSync('dist/site', { recursive: true })
  const site = html.replace(
    '<script>',
    () => '<script>' + peer.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '\n',
  )
  writeFileSync('dist/site/index.html', site)
  writeFileSync('dist/site/.nojekyll', '')
}
