<div align="center">

<a href="https://github.com/ohimeee/Kizuna-Desktop">
    <img src="./assets/icon.png" alt="Kizuna logo" title="Kizuna logo" width="96"/>
</a>

# Kizuna Desktop

### Your light novels and manga, on a real reader for Windows.

Free and open source. No ads, no account. The Windows companion to [Kizuna](https://github.com/ohimeee/Kizuna) for Android.

<a href="https://github.com/ohimeee/Kizuna-Desktop/releases/latest"><img src="https://img.shields.io/badge/Download_for-Windows-0078D4?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows"/></a>

[![Latest release](https://img.shields.io/github/v/release/ohimeee/Kizuna-Desktop?label=release&color=ef98a6&labelColor=3b2a2e)](https://github.com/ohimeee/Kizuna-Desktop/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/ohimeee/Kizuna-Desktop/total?color=ef98a6&labelColor=3b2a2e)](https://github.com/ohimeee/Kizuna-Desktop/releases)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache%202.0-ef98a6?labelColor=3b2a2e)](/LICENSE)
[![Windows 10 and 11](https://img.shields.io/badge/Windows-10%20%7C%2011-ef98a6?labelColor=3b2a2e)](https://github.com/ohimeee/Kizuna-Desktop/releases/latest)

[![Built with Rust](https://img.shields.io/badge/Rust-built_with-000000?logo=rust&logoColor=white&labelColor=b7410e)](https://www.rust-lang.org)
[![Tauri 2](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri&logoColor=white&labelColor=1b1b1d)](https://tauri.app)
[![Svelte 5](https://img.shields.io/badge/Svelte-5-ff3e00?logo=svelte&logoColor=white&labelColor=1b1b1d)](https://svelte.dev)

<img src="./docs/screenshots/library.png" alt="The Kizuna library with novels and manga side by side" width="900"/>

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./docs/readme/package.png" width="80" alt=""/>
      <h1>5 MB</h1>
      <b>Tiny download</b><br>
      <sub>built in Rust, updates itself</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/readme/books.png" width="80" alt=""/>
      <h1>2 in 1</h1>
      <b>Novels and manga</b><br>
      <sub>one library, one app</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/readme/palette.png" width="80" alt=""/>
      <h1>15</h1>
      <b>Themes</b><br>
      <sub>each in light, dark and pure black</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/readme/gift.png" width="80" alt=""/>
      <h1>100%</h1>
      <b>Free</b><br>
      <sub>no ads, no account, ever</sub>
    </td>
  </tr>
</table>

**[Download](#download)** · **[Screenshots](#screenshots)** · **[Features](#features)** · **[Coming from the phone app?](#coming-from-kizuna-on-android)** · **[Build from source](#building-from-source)**

</div>

## Why Kizuna Desktop?

**Light on your PC. Easy on your eyes. Your phone library comes along.**

<img src="./docs/readme/cards.png" alt="Kizuna Desktop takes 14 MB installed, 27 times less than an Electron app's 384 MB; 15 themes in light, dark and pure black make 45 looks; one backup file brings your library, read chapters and history over from the phone" width="100%"/>

<sub>Installed size measured on the same Windows 11 PC: Kizuna Desktop 0.4.0 against Obsidian 1.15, a popular app built on Electron.</sub>

<div align="left">

* **A reader made for long sessions.** The novel reader is a port of Kizuna's Android reader, with the
  same paragraph handling, title styling and reading themes, plus a column width that makes sense on a
  wide monitor.
* **Novels and manga together.** Add the novel sources you already know, plus manga from the Mihon
  extension repos you already use, and keep everything in one library with categories and unread badges.
* **Picks up where your phone left off.** Sync with Kizuna on Android through your own Google Drive,
  or import a backup to bring over your library, categories, read chapters and history in one step.
* **Light and quick, because it's Rust.** Built with Rust and Tauri on the WebView2 that Windows
  already has, instead of shipping a whole browser like Electron apps do. About 5 MB to install, no
  admin rights needed, and the app updates itself.

</div>

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/novel-reader.png" alt="Novel reader in the sepia theme"/></td>
    <td width="50%"><img src="./docs/screenshots/reader-settings.png" alt="Reader settings panel"/></td>
  </tr>
  <tr>
    <td><b>Read in comfort</b>: Lora or Nunito, sepia, paper or night colours, and a text width you set.</td>
    <td><b>Make it yours</b>: text size, line height, padding, alignment and fonts, changed live.</td>
  </tr>
  <tr>
    <td><img src="./docs/screenshots/manga-reader.png" alt="Manga reader"/></td>
    <td><img src="./docs/screenshots/manga-details.png" alt="Manga details page"/></td>
  </tr>
  <tr>
    <td><b>Manga too</b>: a long-strip reader with a page counter, online or from your downloads.</td>
    <td><b>Every chapter in one place</b>: continue where you stopped, download chapters with one click.</td>
  </tr>
  <tr>
    <td><img src="./docs/screenshots/browse-popular.png" alt="Browsing popular novels on a source"/></td>
    <td><img src="./docs/screenshots/novel-details.png" alt="Novel details page"/></td>
  </tr>
  <tr>
    <td><b>Find your next read</b>: Popular, Latest, search and filters for every source.</td>
    <td><b>Know what you're getting</b>: cover, author, status, tags and the full chapter list.</td>
  </tr>
</table>

<div align="center">

<img src="./docs/screenshots/themes-split.png" alt="The same library in the Kizuna dark, light and Tokyo Night themes" width="900"/>

**One app, 15 themes.** Kizuna, Mihon, Catppuccin, Tokyo Night, Nord, Strawberry and more, in light, dark and pure black.

</div>

## Features

<div align="left">

**Reading**
* A native novel reader: font size and family (bundled Lora and Nunito), reading colours, line spacing,
  padding, column width, bionic reading and auto-scroll.
* A vertical seekbar and a battery, progress and clock strip.
* Keyboard controls: ← → for chapters, C for the chapter list, S for settings, F11 for fullscreen.
* A manga reader for Mihon extensions, with an optional manga engine that the app downloads for you
  (More → Enable manga).

**Library**
* Categories, sorting, unread badges and a downloaded-chapter badge.
* Check your whole library for new chapters, with History and Updates screens.
* Offline downloads with a download queue for novels and manga, saved under readable folder names in a
  location you choose.

**Sources**
* Novel sources from the Kizuna plugin list: Wattpad, NovelFire, WTR-LAB, Royal Road, Webnovel, Novel Phoenix,
  NovelPing, Azure Chronicles.
* Manga from any Mihon extension repo you add (no repos are built in).
* Sites behind a Cloudflare check open in a real browser window, where you solve the check yourself.
  The app never tries to get around it.

**App**
* First-run setup: pick a theme, choose where downloads go, then import a backup or start browsing.
* 15 themes in light, dark and pure black.
* Automatic updates.

</div>

## Coming from Kizuna on Android?

<div align="left">

Make a backup in the phone app, copy the `.tachibk` file to your PC, then open
**More → Library → Import backup from the phone app**. Your library, categories, read chapters,
bookmarks, history and extension repos come across. Importing again never loses progress, so you can
re-import whenever you like.

To keep both in step from then on, turn on **More → Library → Sync** on the phone and on the PC and
sign in with the same Google account. Kizuna keeps its sync file in a hidden app folder in your Google
Drive and can't see your other files.

</div>

## Download

<div align="center">

<a href="https://github.com/ohimeee/Kizuna-Desktop/releases/latest"><img src="https://img.shields.io/badge/Download_for-Windows-0078D4?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows"/></a>

</div>

<div align="left">

On the [latest release](https://github.com/ohimeee/Kizuna-Desktop/releases/latest), pick one:

| File | Choose it when |
| --- | --- |
| `Kizuna_x.y.z_x64-setup.exe` | **Not sure? Take this one.** Installs for your user only, without admin rights, and updates itself. |
| `Kizuna_x.y.z_x64_en-US.msi` | You prefer an MSI package, for example to deploy it with your own tools. |

Requires Windows 10 or 11 (64-bit).

> [!NOTE]
> The installer isn't code-signed yet, so Windows SmartScreen may say *"Windows protected your PC"*
> the first time. Click **More info**, then **Run anyway**.

</div>

## Support

<div align="left">

Kizuna is free and always will be. If it makes your reading better, you can tip the developer on Ko-fi.
Nothing in the app changes or unlocks.

[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20Kizuna-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/kizunaorg)

A ⭐ on GitHub helps too: it's how other readers find the app.

</div>

## Building from source

<details>
<summary>Requirements and commands</summary>

<div align="left">

You need Node.js 20 or later, Rust (stable, MSVC), and the Visual Studio C++ Build Tools.

```sh
npm install
npm run tauri dev     # run with hot reload
npm run tauri build   # build the installers
npm test              # frontend tests (from src-tauri/: cargo test --lib)
```

The manga extension host lives in `ext-host/` (Kotlin, built with Gradle: `.\gradlew.bat :host:fatJar`).

</div>

</details>

## Questions or suggestions?

<div align="left">

We'd love to hear from you. Everything goes through GitHub (a free account is all you need):

| You want to… | Do this |
| --- | --- |
| 🐞 Report something broken | [Open a bug report](https://github.com/ohimeee/Kizuna-Desktop/issues/new?labels=bug&title=Bug%3A+) and say what you did, what happened, and your app version (More → About). |
| 💡 Suggest a feature or a new source | [Share your idea](https://github.com/ohimeee/Kizuna-Desktop/issues/new?labels=enhancement&title=Idea%3A+). Sites you'd like to read from are welcome too. |
| ❓ Ask a question | [Ask here](https://github.com/ohimeee/Kizuna-Desktop/issues/new?labels=question&title=Question%3A+). Someone may have asked already, so [look through the existing ones](https://github.com/ohimeee/Kizuna-Desktop/issues?q=is%3Aissue) first. |
| 📱 Something in the phone app | Use the [Kizuna for Android issues](https://github.com/ohimeee/Kizuna/issues) instead. |

</div>

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

## About the name

Kizuna (絆) means "bond" or "connection": one library that connects your phone and your PC.

### Credits

Kizuna Desktop's reader follows the [Kizuna](https://github.com/ohimeee/Kizuna) Android reader,
which builds on [Mihon](https://github.com/mihonapp/mihon) and patterns from
[LNReader](https://github.com/LNReader/lnreader). The manga add-on runs Mihon extensions using
[Suwayomi](https://github.com/Suwayomi/Suwayomi-Server)'s Android compatibility layer (MPL-2.0, see
[ext-host/NOTICE.md](./ext-host/NOTICE.md)). Thank you to all contributors of those projects.

### Disclaimer

<div align="left">

* **Kizuna hosts no content.** It is a reader: it shows what websites already publish, the same way a
  web browser does. No novels, manga, chapters or images are stored on or served by this project.
* **No affiliation with any site.** The developers are not affiliated with, endorsed by or connected to
  any of the websites or content providers that sources and extensions load from. All names, logos and
  trademarks belong to their owners.
* **Sources and extensions are third-party.** Novel plugins and manga extensions are made and maintained
  by other people. You choose which ones to add, and you are responsible for how you use them and for
  following the laws where you live.
* **Copyright questions go to the site.** Since Kizuna hosts nothing, it can't remove content. Please
  contact the website that publishes it.
* **Support the creators.** If you enjoy a series, read it on official platforms and buy the books when
  you can.

Covers and pages in the screenshots belong to their respective owners and are shown only to illustrate
the app.

</div>

### License

<pre>
Copyright © 2026 Kizuna Contributors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
</pre>

The bundled Lora and Nunito fonts are licensed under the SIL Open Font License. See
[docs/third-party-licenses/fonts](./docs/third-party-licenses/fonts).
