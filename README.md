# cryptii: Base58 and Base58Check

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by the cryptii project.

![cryptii pipeline: bytes 00 62 e9 07 … encoded by the Base58 brick (Bitcoin alphabet, Base58Check) to the address 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa](images/base58check-address.png)

**[Open it in your browser](https://github.com/modjolt/cryptii-base58/releases/latest/download/cryptii-base58.html)**: one HTML file (0.3 MB). Save it, open it, and it works offline.

In [cryptii](https://github.com/cryptii/cryptii) **v4.0.11**, a Base58 encoder brick with Bitcoin, Flickr, Ripple or custom alphabets and optional Base58Check.

**Asked for in** [cryptii #96](https://github.com/cryptii/cryptii/issues/96) ([our answer](https://github.com/cryptii/cryptii/issues/96#issuecomment-7667970796)).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. It also runs on Linux. Checked on Debian, in a virtual machine.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me cryptii/cryptii with this exact mod: https://github.com/modjolt/cryptii-base58/tree/4b254a8b25700e4eaf4942e7f4d8d8ecba61345a/base58 and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the cryptii version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `4b254a8b25700e4eaf4942e7f4d8d8ecba61345a`.

## What it does and does not do

A Base58 brick under Encoding, between Base32 and Base64, encodes and decodes with the Bitcoin (default), Flickr, Ripple or a custom alphabet, with an optional Base58Check checksum (reusing the app's own SHA-256). Invalid characters and wrong checksums show the usual error state. Checked offline in headless Chrome through the real UI: all 21 Bitcoin Core base58 test vectors both ways (empty input, leading zero bytes, long inputs), the Flickr and Ripple alphabets, Base58Check on the Bitcoin and XRP genesis addresses, and error cases; a guard keeps Base64, Base64url, Base32 and Crockford Base32 output identical to stock. cryptii's tests pass (586, with 46 new). It answers [cryptii#96](https://github.com/cryptii/cryptii/issues/96).

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-15, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. See Linux. |
| Linux | The app runs on Linux. | Debian 13 virtual machine. Code: cryptii v4.0.11, mod tree `4b254a8b25700e4eaf4942e7f4d8d8ecba61345a`. Evidence: `base58/images/base58check-address.png` in that tree. Checks: `base58-works` and `other-encodings-unchanged`. |

Checked with Node.js 22. Builds the app before its checks.

## Licence

Independent mod, not endorsed by the cryptii project; the code change follows cryptii's MIT licence ([UPSTREAM-LICENSE](base58/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
