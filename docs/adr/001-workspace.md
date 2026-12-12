# 001 · Portable kernel (accepted)

Browser and headless consumers need the same engine. Use one tagged Nx project and compile strict TypeScript directly to ES2022 modules with declarations. Copy metadata, license and API documentation into dist/core. This avoids bundler and framework dependencies at runtime. Consumers need ESM support. Keep Node-only helpers outside the kernel.

Nx 24 and typescript-eslint 8 require TypeScript below 7, so pin 6.0.3. Use Node 24 and lock development tools with npm. Direct tooling uses MIT or Apache-2.0. The initial lockfile also declares ISC, BSD-2-Clause, BSD-3-Clause, 0BSD, BlueOak-1.0.0, Python-2.0, CC-BY-4.0 (caniuse-lite) and MPL-2.0 (lightningcss). These are development tools and data. None ship in the core tarball. Recheck notices and redistribution terms before bundling any of them.
