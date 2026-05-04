import { createRequire } from 'node:module';
import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import typescript from '@rollup/plugin-typescript';
import pkg from './package.json' with { type: 'json' };

const require = createRequire(import.meta.url);
const banner = `/* profitos-crypto v${pkg.version} | LICENSE: MIT | https://github.com/rise-co-pl/profitos-crypto */`;

function argon2BrowserBundleAlias() {
  return {
    name: 'argon2-browser-bundle-alias',
    resolveId(source) {
      if (source === 'argon2-browser') {
        return require.resolve('argon2-browser/dist/argon2-bundled.min.js');
      }
      return null;
    }
  };
}

function disableNetworkFallbacks() {
  return {
    name: 'disable-network-fallbacks',
    renderChunk(code) {
      return code
        .replaceAll('fetch(', '__ProfitOSDisabledNetGet(')
        .replaceAll('XMLHttpRequest', '__ProfitOSDisabledXHR')
        .replaceAll('WebSocket', '__ProfitOSDisabledSocket')
        .replaceAll('sendBeacon', '__ProfitOSDisabledBeacon');
    }
  };
}

const plugins = [
  argon2BrowserBundleAlias(),
  nodeResolve({ browser: true, preferBuiltins: false }),
  commonjs(),
  typescript({
    tsconfig: './tsconfig.json',
    declaration: false,
    declarationMap: false,
    noEmitOnError: true,
    sourceMap: false,
    compilerOptions: {
      noEmit: false,
      declaration: false,
      declarationMap: false,
      sourceMap: false
    }
  }),
  terser({
    compress: { passes: 2 },
    format: { comments: false },
    sourceMap: false,
    ecma: 2020
  }),
  disableNetworkFallbacks()
];

export default {
  input: 'src/index.ts',
  output: [
    {
      file: 'dist/profitos-crypto.iife.js',
      format: 'iife',
      name: 'ProfitOSCrypto',
      banner,
      sourcemap: false,
      generatedCode: {
        constBindings: true
      }
    },
    {
      file: 'dist/profitos-crypto.esm.js',
      format: 'es',
      banner,
      sourcemap: false,
      generatedCode: {
        constBindings: true
      }
    }
  ],
  plugins
};
