import ImageKit from 'imagekit';
import { env } from './env.js';

let client: ImageKit | null = null;

export function isImageKitConfigured(): boolean {
  return Boolean(
    env.imagekitPublicKey && env.imagekitPrivateKey && env.imagekitUrlEndpoint
  );
}

export function getImageKitClient(): ImageKit | null {
  if (!isImageKitConfigured()) return null;
  if (!client) {
    client = new ImageKit({
      publicKey: env.imagekitPublicKey,
      privateKey: env.imagekitPrivateKey,
      urlEndpoint: env.imagekitUrlEndpoint,
    });
  }
  return client;
}

export function getImageKitAuthParameters() {
  const ik = getImageKitClient();
  if (!ik) return null;
  return ik.getAuthenticationParameters();
}
