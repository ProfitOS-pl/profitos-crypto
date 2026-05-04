import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const [moduleSha256 = '', moduleSri = ''] = process.argv.slice(2);
const template = readFileSync('tools/decrypt.html', 'utf8');
const bundle = readFileSync('dist/profitos-crypto.iife.js', 'utf8');

const handler = String.raw`
(function () {
  const $ = (id) => document.getElementById(id);
  const setOutput = (text, isError) => {
    const output = $('output');
    output.textContent = text;
    output.dataset.state = isError ? 'error' : 'ok';
  };
  const bytesToRows = (env) => [
    ['Wersja', String(env.v)],
    ['Algorytm', env.alg],
    ['KDF', env.kdf],
    ['Argon2 memoryCost', String(env.kdfParams.memoryCost)],
    ['Argon2 timeCost', String(env.kdfParams.timeCost)],
    ['Argon2 parallelism', String(env.kdfParams.parallelism)],
    ['AAD', env.aad],
    ['Key version', String(env.keyVersion)]
  ];
  const renderMeta = (env) => {
    $('metadata').innerHTML = bytesToRows(env).map(([k, v]) => '<tr><th>' + k + '</th><td>' + v + '</td></tr>').join('');
  };
  const messageFor = (error) => {
    if (error && typeof error === 'object' && 'code' in error) {
      return 'Błąd formatu (' + error.code + '): ' + error.message;
    }
    if (error instanceof DOMException) {
      return 'Nie udało się odszyfrować. Sprawdź hasło, AAD i integralność envelope.';
    }
    return error instanceof Error ? error.message : String(error);
  };
  $('decrypt').addEventListener('click', async () => {
    try {
      setOutput('Pracuję lokalnie...', false);
      const env = ProfitOSCrypto.parseEncryptedCost($('envelope').value);
      const key = await ProfitOSCrypto.deriveKey($('password').value, ProfitOSCrypto.base64ToBytes(env.salt), env.kdfParams);
      const plaintext = await ProfitOSCrypto.decryptCost(
        key,
        ProfitOSCrypto.base64ToBytes(env.iv),
        ProfitOSCrypto.base64ToBytes(env.ct),
        env.aad
      );
      renderMeta(env);
      setOutput(plaintext, false);
    } catch (error) {
      $('metadata').innerHTML = '';
      setOutput(messageFor(error), true);
    }
  });
}());`;

const script = `${bundle}\n${handler}`;
const scriptHash = createHash('sha256').update(script).digest('base64');
const html = template
  .replace('__CSP_SCRIPT_HASH__', scriptHash)
  .replace('__SCRIPT__', script)
  .replaceAll('__MODULE_SHA256__', moduleSha256)
  .replaceAll('__MODULE_SRI__', moduleSri)
  .replaceAll('__CRYPTO_VERSION__', '1');

writeFileSync('dist/decrypt.html', html);
