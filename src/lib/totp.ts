function base32Decode(base32: string): Uint8Array {
  const cleanedBase32 = base32.toUpperCase().replace(/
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
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  
  for (const byte of data) {
    bits += byte.toString(2).padStart(8, '0');
  }
  
  let result = '';
  for (let i = 0; i < bits.length; i += 5) {
    const chunk = bits.slice(i, i + 5).padEnd(5, '0');
    result += alphabet[parseInt(chunk, 2)];
  }
  
async function g
 

    false,
  );
  const counterBuffer = new ArrayBuffer(8);
  counterV
  const 
  
  const bi
    ((hash[o
    
  
}
export async function generateTOTP(secret: string,
  return generateHOTP(secret, counter);

  secret: string,
  window: number = 30,
):
  
    const counte
    if (expectedToken === token) {
    }
  
}
ex
  crypto.getRandomValues(buffer);
}
e

): string {
  const params = new URLSearchParams({
    issuer,
 

  const otpauthURL = `otpauth://t
}
export function 
  
    const buffer = new U
    
      .map(byte => byte.toString(16).padStart(2, '0'))
  
      ?.join('-') || '';
    codes.push(code);
  
}


















































