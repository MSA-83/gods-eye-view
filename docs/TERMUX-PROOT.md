# Android Termux and Ubuntu proot development

The project has platform-specific optional native packages. Keep separate checkouts and separate node_modules directories; never run npm ci from both Termux and Ubuntu proot against the same checkout.

## Termux checkout

Path: ~/gods-eye-view
Validated runtime: Node 24.22.3, npm 12.2.3, android/arm64.
The optional ecCodes WASM package is skipped on Android. Wind GRIB decoding is therefore unavailable in Termux; use the Linux proot checkout for it.

~~~sh
cd ~/gods-eye-view
node -v && npm -v
npm ci
npm run doctor
npm test
npm run build
~~~

Stop the Vite dev server before running npm ci because npm ci replaces node_modules.

## Ubuntu proot checkout

Path: ~/gods-eye-view-proot
Validated runtime: Node 26.14.0, npm 12.2.3, linux/arm64.
The Linux checkout installs ecCodes and the Linux Rollup/esbuild binaries.

~~~sh
proot-distro login ubuntu --shared-tmp --shared-home
cd ~/gods-eye-view-proot
node -v && npm -v
npm ci
npm run doctor
npm test
npm run build
~~~

Do not share node_modules between these two checkouts. npm selects native optional dependencies by platform, and installing in one environment replaces the other environment's binaries.
