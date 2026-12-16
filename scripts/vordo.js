const { publicEncrypt, randomBytes } = require('node:crypto');

// The free tunnel may rotate. Never send plaintext contacts to a reassigned URL.
// Only the VORDO instance that decrypted this request can confirm the nonce.
const site = 'https://kodvoltdigital.vercel.app';
const endpoint = 'https://13dc2b95dafe5e.app.lhr.life/api/intake/ef2a28008690ea9562f0c78e0df3ee3f28df';
const key = `-----BEGIN PUBLIC KEY-----
MIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAxsxjh85InX7GgwoAPliI
KuRqilRKmyelBBFOGke8M3SpHUM/n0+R5CspAREmhiz9go/JrMSP7mzk/CiC2wfg
AOu5GtX+2gWiECda22GrMzQLG8lhIsq5NdtB0yBmTzSGc4pvGP/cweaoOFG434xL
9E0V+gASCsahHTpWf+yTVr/XAWQLSPpQI8vH6CE4x5i8Doezm2rFdmnWUl9REZ6B
uUtElRNfadTA29gPSCzVNdZV0+2A1u5QxyyAdS97EeNJANPSVqXiRqHuq2sTMmJR
PjRDCorUwXXliA1t5C4/3JsAYuiCMQ2Ioh9TrxR/rvCkZ8gYZV8VH96jr43vuYf/
WbAZgHpjwitWGno/tcbNw3h9P6fPi0DC28Re/9bfOe+W/3vkL9SGII501uMIYR7x
Yo1pJzJdgh2zDkIPpoCsgVqrwoEbokeEaZM/CYrEeN7CnjSl3L7qa3XDmm3u8BgU
C2vNC+R1uJUVfdaLa7gwYU2NFDElBQW/H1C8Ro2WwLjqG5ecH7JPVcscUkkY7PUM
R89FyVBtCLXTNgg8l2jCPNE89a2lbWlYYRUddcfF3iBDFvEga+OyFpaAYkFOtGj0
Su907YB+KMypjjytQTKv6H1N3dGCIOKcTQmwDqJf8RhC+UsWouyFNtUUOTNue2fM
YbMjVdwP880D4nuXPYxbWqUCAwEAAQ==
-----END PUBLIC KEY-----`;

async function deliver({ name, phone, siteType }, send = globalThis.fetch) {
  const nonce = randomBytes(18).toString('base64url');
  const body = publicEncrypt(
    { key, oaepHash: 'sha256' },
    Buffer.from(JSON.stringify([Date.now(), nonce, name, phone, siteType]))
  );
  const response = await send(endpoint, {
    method: 'POST',
    redirect: 'error',
    headers: { Origin: site, 'Content-Type': 'application/octet-stream' },
    body,
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return false;
  const receipt = await response.json();
  return receipt?.accepted === true && receipt.nonce === nonce;
}

module.exports = { deliver };
