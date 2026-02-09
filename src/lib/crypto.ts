/**
 * Cryptographic Utilities for Secure Digital Queue Token System
 * Demonstrates: AES encryption, RSA key exchange, SHA-256 hashing, Digital signatures
 */

// Generate a random AES-256 key
export async function generateAESKey(): Promise<CryptoKey> {
  return await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}

// Generate RSA key pair for key exchange
export async function generateRSAKeyPair(): Promise<CryptoKeyPair> {
  return await crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"]
  );
}

// Generate RSA key pair for digital signatures
export async function generateSigningKeyPair(): Promise<CryptoKeyPair> {
  return await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"]
  );
}

// Encrypt data using AES-GCM
export async function encryptAES(data: string, key: CryptoKey): Promise<{ encrypted: string; iv: string }> {
  const encoder = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(data)
  );
  
  return {
    encrypted: arrayBufferToBase64(encryptedBuffer),
    iv: arrayBufferToBase64(iv.buffer),
  };
}
  

// Decrypt data using AES-GCM
export async function decryptAES(encrypted: string, iv: string, key: CryptoKey): Promise<string> {
  const decoder = new TextDecoder();
  
  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToArrayBuffer(iv) },
    key,
    base64ToArrayBuffer(encrypted)
  );
  
  return decoder.decode(decryptedBuffer);
}

// Encrypt AES key using RSA public key (key exchange)
export async function encryptKeyWithRSA(aesKey: CryptoKey, publicKey: CryptoKey): Promise<string> {
  const exportedKey = await crypto.subtle.exportKey("raw", aesKey);
  const encryptedKey = await crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    publicKey,
    exportedKey
  );
  return arrayBufferToBase64(encryptedKey);
}

// Decrypt AES key using RSA private key
export async function decryptKeyWithRSA(encryptedKey: string, privateKey: CryptoKey): Promise<CryptoKey> {
  const decryptedKeyBuffer = await crypto.subtle.decrypt(
    { name: "RSA-OAEP" },
    privateKey,
    base64ToArrayBuffer(encryptedKey)
  );
  
  return await crypto.subtle.importKey(
    "raw",
    decryptedKeyBuffer,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
}

// Hash data using SHA-256
export async function hashSHA256(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(data));
  return arrayBufferToHex(hashBuffer);
}

// Create digital signature
export async function signData(data: string, privateKey: CryptoKey): Promise<string> {
  const encoder = new TextEncoder();
  const signature = await crypto.subtle.sign(
    { name: "RSASSA-PKCS1-v1_5" },
    privateKey,
    encoder.encode(data)
  );
  return arrayBufferToBase64(signature);
}

// Verify digital signature
export async function verifySignature(data: string, signature: string, publicKey: CryptoKey): Promise<boolean> {
  const encoder = new TextEncoder();
  return await crypto.subtle.verify(
    { name: "RSASSA-PKCS1-v1_5" },
    publicKey,
    base64ToArrayBuffer(signature),
    encoder.encode(data)
  );
}

// Generate secure salt for password hashing
export function generateSalt(): string {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return arrayBufferToHex(salt.buffer);
}

// Simulate bcrypt-style password hashing (PBKDF2 in browser)
export async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: hexToArrayBuffer(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  
  return arrayBufferToHex(derivedBits);
}

// Generate OTP code
export function generateOTP(): string {
  const otp = crypto.getRandomValues(new Uint32Array(1))[0];
  return String(otp % 1000000).padStart(6, "0");
}

// Utility functions
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function arrayBufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToArrayBuffer(hex: string): ArrayBuffer {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes.buffer;
}

// Export key to JWK format for storage/display
export async function exportKeyToJWK(key: CryptoKey): Promise<JsonWebKey> {
  return await crypto.subtle.exportKey("jwk", key);
}

// Import key from JWK format
export async function importKeyFromJWK(jwk: JsonWebKey, algorithm: string, usages: KeyUsage[]): Promise<CryptoKey> {
  const algParams = algorithm === "AES-GCM" 
    ? { name: "AES-GCM", length: 256 }
    : algorithm === "RSA-OAEP"
    ? { name: "RSA-OAEP", hash: "SHA-256" }
    : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    
  return await crypto.subtle.importKey("jwk", jwk, algParams, true, usages);
}
