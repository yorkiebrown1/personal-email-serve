const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Decode(base32: string): Uint8Array {
  const cleanedBase32 = base32.toUpperCase().replace(/[=\s]/g, '');
  
  let bits = '';
  for (const char of cleanedBase32) {
    const val = alphabet.indexOf(char);
    if (val === -1) throw new Error('Invalid base32 character');
    bits += val.toString(2).padStart(5, '0');
  }
  
  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(bits.slice(i * 8, (i + 1) * 8), 2);
  }
  
  return bytes;
}

function base32Encode(data: Uint8Array): string {
  let bits = '';
  
  for (const byte of data) {
    bits += byte.toString(2).padStart(8, '0');
  }
  
  let result = '';
  for (let i = 0; i < bits.length; i += 5) {
    const chunk = bits.slice(i, i + 5).padEnd(5, '0');
    result += alphabet[parseInt(chunk, 2)];
  }
  
  while (result.length % 8 !== 0) {
    result += '=';
  }
  
  return result;
}

async function generateHOTP(secret: string, counter: number): Promise<string> {
  const key = base32Decode(secret);
  
  const keyBuffer = new Uint8Array(key).buffer as ArrayBuffer;
  
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  
  const counterBuffer = new ArrayBuffer(8);
  const counterView = new DataView(counterBuffer);
  counterView.setBigUint64(0, BigInt(counter), false);
  
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, counterBuffer);
  const hash = new Uint8Array(signature);
  
  const offset = hash[hash.length - 1] & 0x0f;
  const binary = 
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);
  
  const otp = binary % 1000000;
  return otp.toString().padStart(6, '0');
}

export async function generateTOTP(secret: string, window: number = 30): Promise<string> {
  const counter = Math.floor(Date.now() / 1000 / window);
  return generateHOTP(secret, counter);
}

export async function verifyTOTP(
  secret: string,
  token: string,
  window: number = 30
): Promise<boolean> {
  const counter = Math.floor(Date.now() / 1000 / window);
  
  for (let i = -1; i <= 1; i++) {
    const expectedToken = await generateHOTP(secret, counter + i);
    if (expectedToken === token) {
      return true;
    }
  }
  
  return false;
}

export function generateSecret(): string {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return base32Encode(bytes);
}

export function generateOTPAuthURL(
  secret: string,
  issuer: string,
  accountName: string
): string {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedAccount = encodeURIComponent(accountName);
  const encodedSecret = encodeURIComponent(secret);
  
  return `otpauth://totp/${encodedIssuer}:${encodedAccount}?secret=${encodedSecret}&issuer=${encodedIssuer}`;
}

export function generateQRCodeURL(
  secret: string,
  issuer: string,
  accountName: string
): string {
  const otpAuthUrl = generateOTPAuthURL(secret, issuer, accountName);
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpAuthUrl)}`;
}

export function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = [];
  const bytes = new Uint8Array(4);
  
  for (let i = 0; i < count; i++) {
    crypto.getRandomValues(bytes);
    const code = Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    codes.push(code);
  }
  
  return codes;
}




