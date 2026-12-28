import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const ler = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const trecho = (s) => { const a = s.indexOf('// ---------- limites'), b = s.indexOf('// ---------- o jogo ----------'); assert.ok(a >= 0 && b > a); return s.slice(a, b); };
test('CA-1: a leitura do corpo é igual à do Inclina!', () => assert.equal(trecho(ler('../leitura.js')), trecho(ler('../../camtv-inclina/jogo.js'))));
test('CA-11: a página barra conexão para fora e nada grava a imagem', () => {
  assert.match(ler('../index.html'), /Content-Security-Policy" content="connect-src 'self' wss:\/\/qvdvkqydhnadhewcidia\.supabase\.co"/);   // a única exceção, só para jogar na TV (camada 6)
  for (const f of readdirSync(new URL('..', import.meta.url)).filter((n) => /\.(js|html)$/.test(n))) {
    const s = ler('../' + f); assert.doesNotMatch(s, /https?:\/\//, f); assert.doesNotMatch(s, /MediaRecorder|toDataURL|toBlob|sendBeacon/, f);
  }
});
