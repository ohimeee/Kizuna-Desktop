"""Adjusts the Xcode project that `tauri ios init` generates (CI runs this right after init).

- Launch screen: Kizuna's splash pink (#EF98A6, as in src/app.html) instead of white, so there
  is no white flash before the web view's splash appears.
- App icon: Kizuna's icons from src-tauri/icons/ios (init fills the set with Tauri's logo).

Usage: python3 scripts/patch-ios-project.py [src-tauri/gen/apple]
"""

import pathlib
import shutil
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src-tauri/gen/apple")

storyboard = root / "LaunchScreen.storyboard"
text = storyboard.read_text(encoding="utf-8")
white = '<color key="backgroundColor" systemColor="systemBackgroundColor"/>'
pink = (
    '<color key="backgroundColor" red="0.9373" green="0.5961" blue="0.6510" alpha="1" '
    'colorSpace="custom" customColorSpace="sRGB"/>'
)
if white in text:
    storyboard.write_text(text.replace(white, pink), encoding="utf-8")
    print("launch screen: pink background")
elif pink in text:
    print("launch screen: already pink")
else:
    sys.exit("launch screen: background color not found; the template changed")

icons = pathlib.Path(__file__).resolve().parent.parent / "src-tauri" / "icons" / "ios"
iconset = root / "Assets.xcassets" / "AppIcon.appiconset"
if not iconset.is_dir():
    sys.exit(f"app icon: {iconset} not found; the template changed")
copied = 0
for png in sorted(icons.glob("*.png")):
    target = iconset / png.name
    if not target.exists():
        sys.exit(f"app icon: {png.name} isn't in the generated set; the template changed")
    shutil.copyfile(png, target)
    copied += 1
print(f"app icon: {copied} Kizuna icons")
