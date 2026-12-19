// Writes the SideStore/AltStore source for a release (AltStore source format, which SideStore reads).
// CI attaches it to each GitHub release, so the source URL users add once is always:
//   https://github.com/ohimeee/Kizuna-iOS/releases/latest/download/source.json
// Usage: node scripts/sidestore-source.mjs <version> <ipa path> <out.json> [notes file]
import { readFileSync, statSync, writeFileSync } from "node:fs";

const [version, ipa, out, notesFile] = process.argv.slice(2);
if (!version || !ipa || !out) {
  console.error("usage: sidestore-source.mjs <version> <ipa> <out.json> [notes file]");
  process.exit(2);
}

const REPO = "https://github.com/ohimeee/Kizuna-iOS";
const RAW = "https://raw.githubusercontent.com/ohimeee/Kizuna-iOS/main";
const notes = notesFile ? readFileSync(notesFile, "utf8").trim() : `Kizuna ${version}`;

const source = {
  name: "Kizuna",
  identifier: "app.kizuna.ios.source",
  subtitle: "Light novel and manga reader",
  description: "Kizuna for iOS: read light novels and manga from the same sources as Kizuna on Android and Windows.",
  iconURL: `${RAW}/src-tauri/icons/ios/AppIcon-512@2x.png`,
  website: REPO,
  tintColor: "#A8344A",
  apps: [
    {
      name: "Kizuna",
      bundleIdentifier: "app.kizuna.ios",
      developerName: "ohimeee",
      subtitle: "Light novel and manga reader",
      localizedDescription:
        "Read light novels and manga from the same sources as Kizuna on Android and Windows. Library, updates, history, offline downloads, a customizable novel reader and a manga reader with paged and webtoon modes. Import your library from a Kizuna backup on Android.",
      iconURL: `${RAW}/src-tauri/icons/ios/AppIcon-512@2x.png`,
      tintColor: "#A8344A",
      category: "entertainment",
      versions: [
        {
          version,
          // The IPA's CFBundleVersion: Tauri sets it to the same value as the version.
          buildVersion: version,
          date: new Date().toISOString(),
          localizedDescription: notes,
          downloadURL: `${REPO}/releases/download/v${version}/Kizuna.ipa`,
          size: statSync(ipa).size,
          minOSVersion: "15.0",
        },
      ],
      appPermissions: { entitlements: [], privacy: {} },
    },
  ],
  news: [],
};

writeFileSync(out, JSON.stringify(source, null, 2) + "\n");
console.log(`wrote ${out} for ${version} (${source.apps[0].versions[0].size} bytes)`);
