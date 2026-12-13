# cryptii: Base58 and Base58Check

> **Official ModJolt catalog mod.**

In [cryptii](https://github.com/cryptii/cryptii) **v4.0.11**, a Base58 encoder brick with Bitcoin, Flickr, Ripple or custom alphabets and optional Base58Check.

![cryptii pipeline: bytes 00 62 e9 07 … encoded by the Base58 brick (Bitcoin alphabet, Base58Check) to the address 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa](images/base58check-address.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.3, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Supported, in ModJolt's Linux VM (opt-in) | Its checks drive a browser, which a Mac never starts for someone else's code. With ModJolt's Linux VM (install Lima with `brew install lima`, then run `modjolt vm setup` once: about 0.4 GB, about 3.5 minutes) the import verifies it there, after your approval on the Mac, and labels it VERIFIED (Linux VM on this Mac); verified this way by the maintainers on 2026-12-13. Without the VM the import stops after your approval. |
| Linux | Verified | In a Debian 13 virtual machine by the maintainers: not on real hardware, not in a desktop session. |

Build notes: Node.js 22. Builds the app before its checks.

Paste this into Claude Code on your Mac (after `brew install lima` and `modjolt vm setup`) or on Linux:

```text
Give me cryptii/cryptii with this exact mod: https://github.com/modjolt/cryptii-base58/tree/4b254a8b25700e4eaf4942e7f4d8d8ecba61345a/base58 and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.3 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 0157dd5af28eb511f6777d3ef3fb35b0e6e86d9928a8ddb3c059999b18410053. Use a fresh copy of the cryptii version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `4b254a8b25700e4eaf4942e7f4d8d8ecba61345a`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap and Chromium from the distribution (not a snap), on a Mac Lima for its Linux VM, and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** A Base58 brick under Encoding, between Base32 and Base64, encodes and decodes with the Bitcoin (default), Flickr, Ripple or a custom alphabet, with an optional Base58Check checksum (reusing the app's own SHA-256). Invalid characters and wrong checksums show the usual error state. Checked offline in headless Chrome through the real UI: all 21 Bitcoin Core base58 test vectors both ways (empty input, leading zero bytes, long inputs), the Flickr and Ripple alphabets, Base58Check on the Bitcoin and XRP genesis addresses, and error cases; a guard keeps Base64, Base64url, Base32 and Crockford Base32 output identical to stock. cryptii's tests pass (586, with 46 new). It answers [cryptii#96](https://github.com/cryptii/cryptii/issues/96).

**[What it changes, its checks and evidence →](base58/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/cryptii-base58%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens, private URLs or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by the cryptii project; the code change follows cryptii's MIT licence ([UPSTREAM-LICENSE](base58/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of cryptii, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
