function base32Decode(base32: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  
  
    if (val === 
  }
  const bytes = new Uint8Array(Math.flo
    bytes[i] = parseInt(bits.slice(i * 8, (i + 1) * 8), 2);
  
}
fu
  let bits = '';
  for (const byte of data) {
  }
  l
  
  }
 

  return result;

  const keyBuffe
  
    'raw',
    { name: 'HMAC', hash: 'SHA-1' },
   
  
  return new Uint8

  const key = base32Decode(secret);
  const counterBuffer = new ArrayBuffer(8);
  c
  
  const offset = hash[hash.length -
    ((hash[offset]
   
  
  return otp;


}
export async function verifyTOTP(
  token: s
  window
  const currentCounter = Math.floor(
  for (let
    const ex
    
  
  return false;

 


  secret: string,
  account
  const label = encodeURIComponent(`${i
    se
    algorithm: 'SHA1',
    period: '30',
  
  retu

  cons
  for (let i = 0; i < count; i++) {
    crypto.getRandom
    const code = Array.from(buffer)
      .join('')
      .match(/.{1,4}/g)
    
  }
  return codes;








  const counter = Math.floor(Date.now() / 1000 / window);
  return generateHOTP(secret, counter);
}

export async function verifyTOTP(
  secret: string,
  token: string,
  window: number = 30,
  windowSize: number = 1
): Promise<boolean> {
  const currentCounter = Math.floor(Date.now() / 1000 / window);
  
  for (let i = -windowSize; i <= windowSize; i++) {
    const counter = currentCounter + i;
    const expectedToken = await generateHOTP(secret, counter);
    if (expectedToken === token) {
      return true;
    }
  }
  
  return false;
}

export function generateSecret(): string {
  const buffer = new Uint8Array(20);
  crypto.getRandomValues(buffer);
  return base32Encode(buffer);
}

export function generateQRCodeURL(
  secret: string,
  issuer: string,
  accountName: string
): string {
  const label = encodeURIComponent(`${issuer}:${accountName}`);
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  });
  
  const otpauthURL = `otpauth://totp/${label}?${params.toString()}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(otpauthURL)}`;
}

export function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = [];
  
  for (let i = 0; i < count; i++) {
    const buffer = new Uint8Array(4);
    crypto.getRandomValues(buffer);
    
    const code = Array.from(buffer)
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
      .match(/.{1,4}/g)
      ?.join('-') || '';
    
    codes.push(code);
  }
  
  return codes;
}
