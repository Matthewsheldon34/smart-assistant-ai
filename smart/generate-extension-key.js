// generate-extension-key.js
import fs from "fs";
import { generateKeyPairSync } from "crypto";

// Generate RSA key pair
const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "der" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

// Convert public key to base64
const keyBase64 = publicKey.toString("base64");

// Save private key securely (DO NOT upload to GitHub or share)
fs.writeFileSync("extension-private.pem", privateKey);
console.log(" Private key saved as extension-private.pem");

// Load manifest.json
const manifestPath = "./manifest.json";
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

// Inject key into manifest.json
manifest.key = keyBase64;

// Save updated manifest
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log(" manifest.json updated with fixed extension key:\n");
console.log(keyBase64);
