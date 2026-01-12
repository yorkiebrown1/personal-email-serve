const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Decode(base32: string): Uint8Array {
  const cleanedBase32 = base32.toUpperCase().replace(/[=\s]/g, '');
  
  let bits = '';
    bits += val.toString(2).padStart(
    const val = alphabet.indexOf(char);
  
}
fun
  
    bits += byte.toString(2).padStart(8, '0');
  
  for (let i = 0; i < bits.length; i += 5) {
   
  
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

  return generateHOTP(secret, counter);


export async function verifyTOTP(











    }

  

}



  crypto.getRandomValues(bytes);

}





): string {




export function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = [];
  const bytes = new Uint8Array(4);
  


    const code = Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')

    codes.push(code);

  
  return codes;

