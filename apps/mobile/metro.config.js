/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS config file */
// Learn more https://docs.expo.dev/guides/customizing-metro
const path = require('path');
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

const exclusionList = require('metro-config/src/defaults/exclusionList');

const config = getSentryExpoConfig(__dirname);
const workspaceRoot = path.resolve(__dirname, '../..');
// Watch only the workspace packages this app imports. Watching the repo root
// makes the Windows fallback watcher time out before Metro can bundle.
config.watchFolders = [path.resolve(workspaceRoot, 'packages/shared'), path.resolve(workspaceRoot, 'packages/ui')];
// These directories are huge and not source. Keep them out of the file map if a
// watch root still reaches them.
const heavyDirectories = exclusionList([
  /[/\\]\.pnpm-store[/\\].*/,
  /[/\\]\.run[/\\].*/,
  /[/\\]output[/\\].*/,
  /[/\\]\.firebase[/\\].*/,
  /[/\\]\.playwright-cli[/\\].*/,
  /[/\\]\.cursor[/\\].*/,
]);
const currentBlockList = config.resolver.blockList;
config.resolver.blockList = currentBlockList
  ? new RegExp(`${currentBlockList.source}|${heavyDirectories.source}`, currentBlockList.flags)
  : heavyDirectories;
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules'), path.resolve(workspaceRoot, 'node_modules')];
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules ?? {}),
  '@trainerpro/shared': path.resolve(workspaceRoot, 'packages/shared'),
};

// Force `zustand` to its CommonJS build on every platform. Zustand v5 ships an
// ESM build (`zustand/esm/*.mjs`) whose `devtools` middleware references
// `import.meta.env`. Metro doesn't transform `import.meta` in node_modules and
// the Expo web bundle is served as a classic `<script>` (not `type="module"`),
// so `import.meta` becomes a fatal `SyntaxError` that blanks the whole page.
// The CJS entrypoints (`zustand/index.js`, `zustand/middleware.js`, …) use
// `process.env` instead, which Metro handles fine.
const zustandDir = path.dirname(require.resolve('zustand/package.json'));
const baseResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'zustand') {
    return { type: 'sourceFile', filePath: path.join(zustandDir, 'index.js') };
  }
  if (moduleName.startsWith('zustand/')) {
    const sub = moduleName.slice('zustand/'.length);
    return { type: 'sourceFile', filePath: path.join(zustandDir, `${sub}.js`) };
  }
  return (baseResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

// Cada pantalla y overlay pesado (calendario, progreso con gráficas, nutrición, chat...) solo se evalúa
// la primera vez que se usa, en vez de todo al arrancar la app.
config.transformer = {
  ...config.transformer,
  getTransformOptions: async () => ({
    transform: { experimentalImportSupport: false, inlineRequires: true },
  }),
};

module.exports = config;
