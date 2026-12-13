// Drives the built cryptii web app in headless Chrome, through its own UI: real mouse clicks on the
// brick titles and the Library dialog to put bricks into the pipe, typed text in the viewers, the
// brick settings changed the way a person changes them, and the result read from the other viewer.
//
//   node base58.mjs proof    The Library lists a "Base58" brick under Encoding. In a pipe
//                            Bytes -> Base58 -> Text, the 21 Bitcoin Core base58 test vectors
//                            (vectors.json: empty input, leading zero bytes, long inputs) encode to
//                            the expected Base58 text and decode back to the same bytes. Text
//                            "Hello World" encodes to "JxF12TrwUP45BMd". Characters outside the
//                            alphabet ("0", "O", "I", "l", a space) give the brick's error state
//                            naming the character and its index. The Flickr and Ripple alphabets
//                            encode and decode their vectors. Base58Check encodes and decodes the Bitcoin genesis
//                            address and an XRP account address, and a wrong checksum gives the
//                            error state.
//   node base58.mjs guard    The app as it loads, the Library list (apart from Base58 itself) and
//                            Base64, Base64url, Base32, Crockford's Base32 and hex (the Bytes viewer)
//                            give exactly what stock v4.0.11 gives (stock-guard.json): encoded text,
//                            decoded bytes, error states, and the bricks' HTML.
//   node base58.mjs record   writes stock-guard.json (run on stock v4.0.11).
//
// Needs the app built into $MODJOLT_BUILD/app and Chrome or Chromium at $CHROME.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'

const mode = process.argv[2]
if (!['proof', 'guard', 'record'].includes(mode)) {
  console.error('usage: node base58.mjs proof|guard|record')
  process.exit(2)
}
const CHECKS = process.env.MODJOLT_CHECKS || process.env.APEX_CHECKS || path.dirname(new URL(import.meta.url).pathname)
const STOCK = path.join(CHECKS, 'stock-guard.json')
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || '', 'app')
if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
  console.error(`no built app at ${ROOT} (run the build first)`)
  process.exit(2)
}
if (!process.env.CHROME || !fs.existsSync(process.env.CHROME)) {
  console.error('set CHROME to the path of Google Chrome or Chromium')
  process.exit(2)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let done = false
const fail = (msg) => {
  console.error(`FAIL: ${msg}`)
  cleanup()
  process.exit(1)
}

// ---- a tiny static server for the build ------------------------------------------------
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon'
}
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (p.endsWith('/')) p += 'index.html'
  const file = path.join(ROOT, path.normalize(p))
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404)
    return res.end()
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`

// ---- headless Chrome over the DevTools protocol ----------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'base58-chrome-'))
const chrome = spawn(process.env.CHROME, [
  // --no-sandbox: the check already runs inside the operating-system sandbox, and Chrome
  // cannot start its own sandbox nested inside that one
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-crash-reporter',
  '--disable-breakpad', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--disable-background-networking', '--disable-sync',
  '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1400,900',
  `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] })
let chromeErr = ''
chrome.stderr.on('data', (d) => { chromeErr += d })
function cleanup () {
  done = true
  try { chrome.kill('SIGKILL') } catch {}
  try { server.close() } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }) } catch {}
}
process.on('exit', cleanup)
process.on('unhandledRejection', (e) => fail(String(e?.stack || e)))
process.on('uncaughtException', (e) => fail(String(e?.stack || e)))
setTimeout(() => fail('timed out'), 500_000)
chrome.on('exit', (code, sig) => {
  if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`)
})

let port
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, 'DevToolsActivePort')
  if (fs.existsSync(f)) port = fs.readFileSync(f, 'utf8').split('\n')[0].trim() || undefined
  if (!port) await sleep(100)
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`)
const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
let nextId = 1
const pending = new Map()
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
  }
}
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`no answer from Chrome to ${method}`)) }, 30_000)
  pending.set(id, {
    resolve: (v) => { clearTimeout(timer); resolve(v) },
    reject: (e) => { clearTimeout(timer); reject(e) }
  })
  ws.send(JSON.stringify({ id, method, params }))
})
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
  return r.result.value
}
const waitFor = async (expr, what, ms = 15_000) => {
  const end = Date.now() + ms
  while (Date.now() < end) {
    try { const v = await evaluate(expr); if (v) return v } catch {}
    await sleep(50)
  }
  if (process.env.BASE58_DEBUG_SHOT) {
    const s = await send('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(process.env.BASE58_DEBUG_SHOT, Buffer.from(s.data, 'base64'))
    console.error(await evaluate(`document.querySelector('.modal')?.className + ' | ' + [...document.querySelectorAll('.pipe .brick .brick__title-inner')].map(t => t.textContent).join(', ')`))
  }
  fail(`waited ${ms / 1000}s for ${what}`)
}
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false })
await send('Emulation.setFocusEmulationEnabled', { enabled: true })

// ---- driving the cryptii UI ------------------------------------------------------------
const J = JSON.stringify
const brick = (i) => `document.querySelectorAll('.pipe .brick')[${i}]`
const openApp = async () => {
  await send('Page.navigate', { url: `${origin}/?${Date.now()}` })
  await waitFor(`document.querySelectorAll('.pipe .brick').length === 3 && ${brick(2)}.querySelector('textarea').value.length > 0`, 'the app to load')
}
// a real left click in the middle of the element (scrolled into view first)
const click = async (expr, what) => {
  let c
  for (let k = 0; k < 40; k++) { // up to 2 s for dialogs that are still sliding in
    c = await evaluate(`(() => { const e = ${expr}; if (!e) return null; e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2;
      const hit = document.elementFromPoint(x, y); return (hit === e || e.contains(hit)) ? [x, y] : 'covered' })()`)
    if (c !== 'covered') break
    await sleep(50)
  }
  if (!c) fail(`${what}: not found`)
  if (c === 'covered') fail(`${what}: covered by another element`)
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x: c[0], y: c[1], button: 'left', clickCount: 1 })
  }
}
const libraryList = () => evaluate(`[...document.querySelectorAll('.modal-library__category')].map(c =>
  [c.querySelector('.modal-library__category-title').textContent,
   [...c.querySelectorAll('.modal-library__brick-title')].map(b => b.textContent)])`)
const openLibrary = async (i) => {
  await click(`${brick(i)}.querySelector('.brick__title')`, `title of brick ${i}`)
  await waitFor(`!!document.querySelector('.modal-library.modal--visible')`, 'the Library dialog')
  // it slides in: wait until it stands still
  let last = ''
  for (let k = 0; k < 60; k++) {
    const r = await evaluate(`JSON.stringify(document.querySelector('.modal-library .modal__dialog').getBoundingClientRect()) + getComputedStyle(document.querySelector('.modal-library .modal__dialog')).opacity`)
    if (r === last) break
    last = r
    await sleep(80)
  }
}
// replaces brick i by the Library entry with this title, as a person does
const replaceBrick = async (i, title) => {
  await openLibrary(i)
  const found = await evaluate(`[...document.querySelectorAll('.modal-library__brick')].some(b => b.textContent === ${J(title)})`)
  if (!found) {
    const list = await libraryList()
    const enc = (list.find(([c]) => c === 'Encoding') || ['', []])[1]
    fail(`the brick Library has no "${title}" brick (Encoding lists: ${enc.join(', ')})`)
  }
  await click(`[...document.querySelectorAll('.modal-library__brick')].find(b => b.textContent === ${J(title)})`, `Library entry ${title}`)
  await waitFor(`!document.querySelector('.modal-library.modal--visible') && ${brick(i)}.querySelector('.brick__title-inner').textContent === ${J(title)}`, `the ${title} brick in the pipe`)
  await sleep(150)
}
// types text into the textarea of viewer brick i (selecting what is there first)
const typeInto = async (i, text) => {
  await click(`${brick(i)}.querySelector('textarea')`, `textarea of brick ${i}`)
  await evaluate(`${brick(i)}.querySelector('textarea').select()`)
  if (text === '') {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
  } else {
    await send('Input.insertText', { text })
  }
  const now = await evaluate(`${brick(i)}.querySelector('textarea').value`)
  if (now !== text) fail(`typing into brick ${i}: it holds ${J(now)}, expected ${J(text)}`)
}
const textOf = (i) => evaluate(`${brick(i)}.querySelector('textarea').value`)
const statusOf = (i) => evaluate(`(() => { const s = ${brick(i)}.querySelector('.brick__status');
  return { state: s.className.replace('brick__status ', '').replace('brick__status--', ''),
           message: s.querySelector('.brick__status-message').textContent } })()`)
// chooses an option of the select field with this label inside brick i
const choose = async (i, label, optionText) => {
  const ok = await evaluate(`(() => { const f = [...${brick(i)}.querySelectorAll('.field')].find(f => f.querySelector('.field__label')?.textContent === ${J(label)});
    const s = f && f.querySelector('select'); if (!s) return 'no field';
    const o = [...s.options].find(o => o.textContent === ${J(optionText)}); if (!o) return 'options: ' + [...s.options].map(o => o.textContent).join(' | ');
    s.focus(); s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
  if (ok !== true) fail(`brick ${i}, field ${label}, option ${optionText}: ${ok}`)
  await sleep(100)
}
// sets the Yes/No (boolean) field with this label inside brick i by clicking its toggle
const toggle = async (i, label, want) => {
  const sel = `[...${brick(i)}.querySelectorAll('.field')].find(f => f.querySelector('.field__label')?.textContent === ${J(label)})`
  const cur = await evaluate(`(() => { const f = ${sel}; return f ? f.querySelector('input').checked : null })()`)
  if (cur === null) fail(`brick ${i} has no ${label} field`)
  if (cur !== want) await click(`${sel}.querySelector('.field-boolean__toggle')`, `${label} toggle`)
  await waitFor(`${sel}.querySelector('input').checked === ${want}`, `${label} = ${want}`, 5000)
  await sleep(100)
}
const clickAction = async (i, name) => {
  await click(`[...${brick(i)}.querySelectorAll('.brick__action')].find(a => a.textContent === ${J(name)})`, `${name} on brick ${i}`)
  await sleep(100)
}
const hex = (s) => s.replace(/\s/g, '').toLowerCase()
// types `input` into viewer `from`, waits until viewer `to` shows `want` (compared by `norm`)
const expectFlow = async (what, from, input, to, want, norm = (s) => s) => {
  await typeInto(from, input)
  const end = Date.now() + 8000
  let got
  while (Date.now() < end) {
    got = norm(await textOf(to))
    const st = await statusOf(1)
    if (got === want && st.state !== 'error') return
    await sleep(40)
  }
  fail(`${what}: shows ${J(got)}, expected ${J(want)} (encoder status: ${J(await statusOf(1))})`)
}
const expectError = async (what, from, input, to, re) => {
  await typeInto(from, input)
  const end = Date.now() + 8000
  let st
  while (Date.now() < end) {
    st = await statusOf(1)
    if (st.state === 'error') break
    await sleep(40)
  }
  if (st.state !== 'error') fail(`${what}: no error state (status ${J(st)}, other side shows ${J(await textOf(to))})`)
  if (!re.test(st.message)) fail(`${what}: error message ${J(st.message)} does not match ${re}`)
  const shown = await evaluate(`getComputedStyle(${brick(1)}.querySelector('.brick__status')).display !== 'none' && ${brick(1)}.querySelector('.brick__status').getBoundingClientRect().height > 0`)
  if (!shown) fail(`${what}: the error is not visible`)
  return st.message
}

const enc = new TextEncoder()
const hexOf = (s) => Buffer.from(enc.encode(s)).toString('hex')

if (mode === 'proof') {
  const vectors = JSON.parse(fs.readFileSync(path.join(CHECKS, 'vectors.json'), 'utf8'))
  const startedAt = Date.now()
  await openApp()
  // Text -> Base58 -> Text first (the brick replaces the Enigma machine of the start pipe)
  await replaceBrick(1, 'Base58')
  await expectFlow('text "Hello World" encoded', 0, 'Hello World', 2, 'JxF12TrwUP45BMd')
  await expectFlow('"JxF12TrwUP45BMd" decoded to text', 2, 'JxF12TrwUP45BMd', 0, 'Hello World')
  // the brick sits in the Encoding category of the Library
  await openLibrary(1)
  const list = await libraryList()
  await click(`document.querySelector('.modal-library .modal__btn-close')`, 'Library close button')
  await waitFor(`!document.querySelector('.modal-library.modal--visible')`, 'the Library to close')
  const encoding = (list.find(([c]) => c === 'Encoding') || ['', []])[1]
  if (!encoding.includes('Base58')) fail(`Library Encoding category: ${encoding.join(', ')}`)
  // Bytes (hex) -> Base58 -> Text
  await replaceBrick(0, 'Bytes')
  let n = 0
  for (const [h, b58] of vectors.bitcoin) {
    await expectFlow(`bytes ${h || '(empty)'} encoded`, 0, h, 2, b58)
    await expectFlow(`"${b58}" decoded`, 2, b58, 0, h.toLowerCase(), hex)
    n++
  }
  // characters that are not in the Bitcoin alphabet
  const errors = []
  const valid = [['a3gV', '626262'], ['aPEr', '636363'], ['2g', '61'], ['Rt5zm', '10c8511e'], ['3EFU7m', '572e4794']]
  for (const [bad, ch, at] of [['bad0IOl', '0', 3], ['invalid', 'l', 4], ['O1', 'O', 0], ['I', 'I', 0], ['2g 2g', ' ', 2]]) {
    errors.push(await expectError(`decode of "${bad}"`, 2, bad, 0, new RegExp(`^Forbidden character '${ch}' at index ${at}$`)))
    const [b58, h] = valid.shift()
    await expectFlow(`after "${bad}", a valid "${b58}" decodes again`, 2, b58, 0, h, hex)
  }
  // alphabets
  for (const [variant, cases] of Object.entries(vectors.alphabets)) {
    await choose(1, 'Variant', variant)
    for (const [h, b58] of cases) {
      await expectFlow(`${variant}: bytes ${h} encoded`, 0, h, 2, b58)
      await expectFlow(`${variant}: "${b58}" decoded`, 2, b58, 0, h, hex)
    }
  }
  await expectError('Ripple: decode of "r0" (0 is not in its alphabet)', 2, 'r0', 0, /^Forbidden character '0' at index 1$/)
  // Base58Check
  await toggle(1, 'Checksum', true)
  for (const [variant, cases] of Object.entries(vectors.check)) {
    await choose(1, 'Variant', variant)
    for (const [h, b58] of cases) {
      await expectFlow(`Base58Check ${variant}: bytes ${h || '(empty)'} encoded`, 0, h, 2, b58)
      await expectFlow(`Base58Check ${variant}: "${b58}" decoded`, 2, b58, 0, h, hex)
    }
  }
  await choose(1, 'Variant', 'Bitcoin')
  const ck = await expectError('Base58Check: decode of the Bitcoin Core vector "1NS17iag9jJgTHD1VXjvLCEnZuQ3rJDE9L" (its last 4 bytes are not a checksum)', 2, '1NS17iag9jJgTHD1VXjvLCEnZuQ3rJDE9L', 0, /checksum/i)
  await expectError('Base58Check: decode of "1111" (checksum of nothing is not 00000000)', 2, '1111', 0, /checksum/i)
  await expectError('Base58Check: decode of "2g" (shorter than a checksum)', 2, '2g', 0, /./)
  // and switched off again: the same text is plain Base58
  await toggle(1, 'Checksum', false)
  await expectFlow('checksum off: "1NS17iag9jJgTHD1VXjvLCEnZuQ3rJDE9L" decoded as plain Base58', 2, '1NS17iag9jJgTHD1VXjvLCEnZuQ3rJDE9L', 0, '00eb15231dfceb60925886b67d065299925915aeb172c06647', hex)
  console.log(`ok: Base58 in Library (Encoding: ${encoding.join(', ')}); "Hello World" <-> JxF12TrwUP45BMd as text; ${n} Bitcoin Core vectors both ways; invalid characters give the error state (${J(errors[0])}); Flickr and Ripple alphabets; Base58Check both ways and checksum errors (${J(ck)}); ${((Date.now() - startedAt) / 1000).toFixed(1)} s`)
} else {
  // ---- guard / record: what stock does ------------------------------------------------
  const out = {}
  await openApp()
  out.start = await evaluate(`[...document.querySelectorAll('.pipe .brick')].map(b => b.outerHTML)`)
  out.startValues = [await textOf(0), await textOf(2)]
  await openLibrary(1)
  out.library = (await libraryList()).map(([c, bricks]) => [c, bricks.filter((b) => b !== 'Base58')])
  await click(`document.querySelector('.modal-library .modal__btn-close')`, 'Library close button')
  await waitFor(`!document.querySelector('.modal-library.modal--visible')`, 'the Library to close')
  const inputs = ['', '00', '0000287fb4cd', hexOf('Hello 👋 World'), hexOf('The quick brown fox jumps over the lazy dog.'),
    Buffer.from(Array.from({ length: 256 }, (_, i) => i)).toString('hex')]
  const configs = [
    ['Base64', null], ['Base64', 'Base64url (RFC 4648 §5)'],
    ['Base32', null], ['Base32', 'Crockford\'s Base32']
  ]
  const settle = async (i) => { // waits until viewer i stops changing
    let last = null
    for (let k = 0; k < 100; k++) {
      const v = J([await textOf(i), await statusOf(1)])
      if (v === last) return JSON.parse(v)
      last = v
      await sleep(60)
    }
    return JSON.parse(last)
  }
  for (const [title, variant] of configs) {
    await openApp()
    await replaceBrick(1, title)
    await replaceBrick(0, 'Bytes')
    if (variant) await choose(1, 'Variant', variant)
    const key = `${title}${variant ? ' / ' + variant : ''}`
    const res = { html: await evaluate(`[...document.querySelectorAll('.pipe .brick')].map(b => b.outerHTML)`), cases: [] }
    for (const h of inputs) {
      await typeInto(0, h)
      const [encoded, st1] = await settle(2)
      await typeInto(2, encoded)
      const [back, st2] = await settle(0)
      res.cases.push({ in: h, encoded, encodeStatus: st1, decoded: back, decodeStatus: st2 })
    }
    for (const bad of ['#$%', 'TWFu!', 'é']) {
      await typeInto(2, bad)
      const [shown, st] = await settle(0)
      res.cases.push({ decodeOf: bad, shown, status: st })
    }
    out[key] = res
  }
  if (mode === 'record') {
    fs.writeFileSync(STOCK, JSON.stringify(out, null, 1) + '\n')
    console.log(`recorded ${Object.keys(out).length} groups to ${path.basename(STOCK)}`)
  } else {
    const stock = JSON.parse(fs.readFileSync(STOCK, 'utf8'))
    const diffs = []
    for (const k of new Set([...Object.keys(stock), ...Object.keys(out)])) {
      if (J(stock[k]) !== J(out[k])) {
        const a = J(stock[k]) || ''; const b = J(out[k]) || ''
        let i = 0
        while (i < a.length && a[i] === b[i]) i++
        diffs.push(`${k}: stock ${a.slice(Math.max(0, i - 80), i + 120)}\n    now   ${b.slice(Math.max(0, i - 80), i + 120)}`)
      }
    }
    if (diffs.length) fail(`differs from stock v4.0.11:\n  ${diffs.join('\n  ')}`)
    console.log(`ok: start page, Library list and ${configs.length} encoders x ${inputs.length + 3} cases identical to stock (${Object.keys(out).length} groups)`)
  }
}
cleanup()
process.exit(0)
