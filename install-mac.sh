#!/bin/sh
set -eu

RELEASE_ZIP="https://github.com/Pabra2001/cirkular/releases/download/v1.9.0/cirkular-mac.zip"
FALLBACK_ZIP="https://cirkular.pages.dev/cirkular-mac.zip?rev=1.9.0"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "Downloading CIRKULAR Mac widget (v1.9.0)..."
if ! curl -fsSL "$RELEASE_ZIP" -o "$TMP_DIR/cirkular-mac.zip"; then
  curl -fsSL "$FALLBACK_ZIP" -o "$TMP_DIR/cirkular-mac.zip"
fi

echo "Installing to /Applications/CIRKULAR.app..."
ditto -xk "$TMP_DIR/cirkular-mac.zip" "$TMP_DIR/extract"
pkill -x CIRKULAR 2>/dev/null || true
rm -rf /Applications/CIRKULAR.app
ditto --norsrc "$TMP_DIR/extract/CIRKULAR.app" /Applications/CIRKULAR.app
xattr -dr com.apple.quarantine /Applications/CIRKULAR.app 2>/dev/null || true

echo "Launching CIRKULAR..."
open /Applications/CIRKULAR.app
echo "Done."
