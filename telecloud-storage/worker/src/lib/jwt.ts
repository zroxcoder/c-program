import { SignJWT, jwtVerify } from 'jose';

const ALGORITHM = 'HS256';

export async function signJWT(
  secret: string,
  payload: Record<string, unknown>
): Promise<string> {
  const secretKey = new TextEncoder().encode(secret);
  
  return new SignJWT(payload)
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(secretKey);
}

export async function verifyJWT(
  secret: string,
  token: string
): Promise<Record<string, unknown>> {
  const secretKey = new TextEncoder().encode(secret);
  
  const { payload } = await jwtVerify(token, secretKey, {
    algorithms: [ALGORITHM],
  });
  
  return payload as Record<string, unknown>;
}
