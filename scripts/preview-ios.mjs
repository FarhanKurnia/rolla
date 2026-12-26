import { execFileSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { preview } from "vite";

const device = process.env.ROLLA_INTERFACE || "en0";
const host = networkInterfaces()[device]?.find(
  ({ family, internal, address }) =>
    family === "IPv4" &&
    !internal &&
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address),
)?.address;
if (!host || process.platform !== "darwin")
  throw new Error(
    "Connect this Mac to a private Wi-Fi network and check ROLLA_INTERFACE.",
  );

process.umask(0o077);
const dir = join(tmpdir(), "rolla-ios-" + host);
const publicDir = join(dir, "share");
mkdirSync(publicDir, { recursive: true, mode: 0o700 });
const caFile = join(publicDir, "Rolla-Test.cer");
const openssl = (...args) =>
  execFileSync("/usr/bin/openssl", args, {
    cwd: dir,
    stdio: ["ignore", "pipe", "pipe"],
  });
function issue() {
  writeFileSync(
    join(dir, "extensions.cnf"),
    `[req]
distinguished_name=dn
[dn]
[root]
basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
[server]
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=IP:${host}
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid
`,
  );
  const caKey = join(dir, "issuer.key");
  try {
    openssl(
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-sha256",
      "-days",
      "7",
      "-config",
      "extensions.cnf",
      "-extensions",
      "root",
      "-subj",
      "/CN=Rolla Local Test " + host,
      "-keyout",
      caKey,
      "-out",
      "issuer.pem",
    );
    openssl(
      "req",
      "-new",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-sha256",
      "-subj",
      "/CN=" + host,
      "-keyout",
      "server.key",
      "-out",
      "server.csr",
    );
    openssl(
      "x509",
      "-req",
      "-in",
      "server.csr",
      "-CA",
      "issuer.pem",
      "-CAkey",
      caKey,
      "-set_serial",
      "1",
      "-days",
      "7",
      "-sha256",
      "-extfile",
      "extensions.cnf",
      "-extensions",
      "server",
      "-out",
      "server.pem",
    );
    openssl("x509", "-in", "issuer.pem", "-outform", "DER", "-out", caFile);
  } finally {
    // Never retain the signing key after issuing this one leaf.
    if (existsSync(caKey)) unlinkSync(caKey);
  }
}

const certFile = join(dir, "server.pem");
const keyFile = join(dir, "server.key");
if (
  ![caFile, certFile, keyFile].every(
    (file) => existsSync(file) && readFileSync(file).length > 0,
  ) ||
  Date.parse(new X509Certificate(readFileSync(caFile)).validTo) <
    Date.now() + 3600000
)
  issue();

const root = new X509Certificate(readFileSync(caFile));
const server = await preview({
  configFile: false,
  preview: {
    host,
    port: 4173,
    strictPort: true,
    cors: false,
    https: { cert: readFileSync(certFile), key: readFileSync(keyFile) },
  },
});
server.printUrls();
console.log("Camera test: https://" + host + ":4173/camera-test");
console.log("AirDrop only this public certificate:", caFile);
console.log("SHA-256:", root.fingerprint256, "Expires:", root.validTo);
