import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UrlNotAllowed, checkUrl, isBlockedIp, makeRequestGuard } from './ssrf';

const pub = async () => ['93.184.215.14'];
const priv = async () => ['10.0.0.5'];
const mixed = async () => ['93.184.215.14', '169.254.169.254'];

test('blocked IP ranges', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '::ffff:a9fe:a9fe'])
    assert.equal(isBlockedIp(ip), true, ip);
  for (const ip of ['93.184.215.14', '8.8.8.8', '2606:4700:4700::1111']) assert.equal(isBlockedIp(ip), false, ip);
});

test('a public site passes', async () => {
  assert.equal((await checkUrl('https://example.com/a?b=1', { lookup: pub })).hostname, 'example.com');
});

test('bad URLs fail', async () => {
  const bad = [
    'ftp://example.com', 'file:///etc/passwd', 'javascript:alert(1)', 'not a url',
    'http://localhost', 'http://app.internal', 'http://127.0.0.1', 'http://[::1]/', 'http://169.254.169.254/latest/meta-data',
    'http://user:pass@example.com', 'http://example.com:5432', 'http://intranet', 'http://2130706433', 'http://0x7f.1',
  ];
  for (const b of bad) await assert.rejects(checkUrl(b, { lookup: pub }), UrlNotAllowed, b);
});

test('a host that resolves to a private address fails', async () => {
  await assert.rejects(checkUrl('https://evil.example', { lookup: priv }), UrlNotAllowed);
  await assert.rejects(checkUrl('https://evil.example', { lookup: mixed }), UrlNotAllowed);
});

test('the request guard blocks subrequests to private hosts', async () => {
  const guard = makeRequestGuard({ lookup: async (h) => (h === 'cdn.example.com' ? ['93.184.215.14'] : ['192.168.0.10']) });
  assert.equal(await guard('https://cdn.example.com/a.js'), true);
  assert.equal(await guard('http://router.example.com/admin'), false);
  assert.equal(await guard('http://169.254.169.254/'), false);
  assert.equal(await guard('data:image/png;base64,AAAA'), true);
});
