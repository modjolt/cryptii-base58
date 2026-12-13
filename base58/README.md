# cryptii/cryptii: Base58 and Base58Check encoding in cryptii (Bitcoin, Flickr and Ripple alphabets)

_In the author's words:_ Base58 support (cryptii issue #96 'Feature: Base58 support': 'I'd love to see Base58 support for the site. It's very popular for use with user facing identifiers and also used for bitcoin identifiers.'): a Base58 encoder brick in the Encoding category, next to Base32 and Base64, that encodes bytes to Base58 and decodes Base58 back to bytes, keeping leading zero bytes as leading '1's; alphabet variants Bitcoin (default), Flickr, Ripple and Custom; an optional Base58Check checksum (4 bytes of double SHA-256) added on encode and verified and removed on decode; characters outside the alphabet, or a wrong checksum, show the brick's error state instead of output. Other bricks and the pipe UI are unchanged.

## What it does

**Benefit:** cryptii gets a **Base58** brick in its Encoding category, next to Base32 and Base64. Put it in a pipe to turn bytes or text into Base58 and back, for example Bitcoin addresses, IPFS-style IDs or short user-facing identifiers.

- **Encode and decode** both ways, like every cryptii encoder. Leading zero bytes stay as leading `1`s (the first alphabet character), so `00 00 28 7f b4 cd` is `11233QC4`, and empty input stays empty.
- **Variant:** Bitcoin (default), Flickr or Ripple alphabet, or Custom (a field for your own 58 unique characters appears, as with Base32's Custom variant).
- **Checksum:** *None* (default) or *Base58Check*: 4 bytes of double SHA-256 are added on encode, and on decode they are checked and removed. `00 62 e9 07 ... 8f 18` with Base58Check is the address `1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa`; with the Ripple alphabet, `rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh` decodes to its 21 account bytes.
- **Errors** use the brick's own error state, worded like Base64's: `Forbidden character '0' at index 3`, `Base58Check checksum does not match`, `Too short to contain a Base58Check checksum`. As with the other encoders, the other viewer keeps its last good value while the error shows.
- No new dependency: the checksum uses the same SHA-256 that cryptii's Hash function brick uses (Web Crypto in the browser, Node's crypto in the tests). Other bricks, the Library and the start pipe are unchanged.

Answers [cryptii/cryptii#96 "Feature: Base58 support"](https://github.com/cryptii/cryptii/issues/96).

![Text "Hello World" encoded to Base58: JxF12TrwUP45BMd](images/text-to-base58.png)

![Bytes with a leading zero byte, Base58Check on: the Bitcoin genesis address](images/base58check-address.png)

![A mistyped address (last character changed): the brick shows "Base58Check checksum does not match"](images/checksum-error.png)

- **Verified on:** cryptii **v4.0.11** (commit `c04a823b5f3f`, 2024-10-27, the latest release; `main` is the same commit), macOS (darwin-arm64), **Node 22.22.1** (the repository's `.nvmrc` says 20; install, build, tests and the dev server all work on 22). This changes your own local copy of cryptii (run with `npx vite` / `npm run dev`), not cryptii.com.

**Checks** (headless Chrome against the production build, driven through the app's own UI: clicks on a brick's title and on the Library entry to put bricks in the pipe, text typed into the viewers, settings changed in the brick):

- `base58-works` (proof, fails without the mod: `the brick Library has no "Base58" brick`): the Library lists Base58 under Encoding; text `Hello World` <-> `JxF12TrwUP45BMd`; in a pipe Bytes -> Base58 -> Text, all 21 vectors of Bitcoin Core's `base58_encode_decode.json` (empty input, runs of zero bytes, a 50-byte input) encode to the expected text and decode back to the same bytes; `bad0IOl`, `invalid`, `O1`, `I` and `2g 2g` show the error state naming the character and its index, and a valid string decodes again afterwards; Flickr and Ripple alphabets both ways; Base58Check both ways for the Bitcoin genesis address, Bitcoin Core's `00eb15...` address and an XRP account; a wrong checksum (Bitcoin Core's vector `1NS17iag9jJgTHD1VXjvLCEnZuQ3rJDE9L`), `1111` and a too-short input give the error state; checksum off again decodes the same text as plain Base58. About 7 s.
- `other-encodings-unchanged` (guard): the start page's three bricks (HTML), the Library list (apart from Base58), and Base64, Base64url, Base32 and Crockford's Base32 with the Bytes (hex) viewer: 6 inputs encoded and decoded back, 3 invalid inputs, each brick's HTML and status text, all identical to stock v4.0.11 (`checks/stock-guard.json`, recorded from stock twice, byte-identical). About 18 s.
- The app's own tests (`modjolt test`): mocha on `test/*.js` and `test/Encoder/*.js`, then `standard`. Untouched v4.0.11: 540 passing; with the mod: 586 passing (the mod adds `test/Encoder/Base58.js`, 46 tests), `standard` clean. Note: upstream's `npm test` runs only `test/*.js` (98 tests); its encoder tests use import paths without `.js`, which Node's ES modules refuse, so the test command adds a small resolve hook to run them.

**Limits**

- Decoding is strict: spaces, line breaks and other characters outside the alphabet are errors (Bitcoin Core skips surrounding whitespace; here, remove it first).
- Base58Check is the Bitcoin/XRP form (double SHA-256, 4 bytes); version bytes are not interpreted, they are part of the bytes you give. Other checksum schemes (Monero's Keccak, SS58) are not included.
- Encoding time grows with the square of the input length, like every Base58 coder; fine for IDs and keys, slow for megabytes.
- The checks need Chrome or Chromium at `$CHROME`.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export base58 --url <its GitHub address, pinned to a commit>`)._

## What changes

- `src/Encoder/Base58.js`
- `src/Factory/Brick.js`
- `test/Encoder/Base58.js`

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/cryptii/cryptii.git |
| Base / mod version | v4.0.11 (`c04a823b5f3f`) / mod `0d842fb1fc3b` |
| Last tested | VERIFIED on v4.0.11 · darwin-arm64 · Node 22.22.1 (`.nvmrc` says 20; 22 works) · 2026-12-12 |
| Behavioral checks | `base58-works` (fail without the mod, pass with it); guards: `other-encodings-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12: mocha on `test/*.js` and `test/Encoder/*.js` plus `standard` passes on untouched v4.0.11 (540 tests) and with the mod (586 tests), no failures added |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep base58 as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update cryptii/cryptii or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- cryptii is made by its authors and contributors (MIT). The request is #96 by evanmoran (2020), with 2 thumbs-up; no upstream pull request exists for it.
- Test vectors: Bitcoin Core's `src/test/data/base58_encode_decode.json` (MIT); the alphabet and Base58Check vectors were computed independently and match the well-known Bitcoin genesis address and XRP genesis account.
- Upstream: [cryptii/cryptii](https://github.com/cryptii/cryptii.git), MIT; its notice: [UPSTREAM-LICENSE](UPSTREAM-LICENSE). The code change is a modification of cryptii/cryptii and is shared under its licence.
- This mod: ModJolt
- Independent mod, not endorsed by the cryptii/cryptii project. Made with ModJolt (this line may be removed; licence notices stay).
