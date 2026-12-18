import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { erpWebClient } from '@/services/erpweb/erpWebClient';

const DOCS_DIR_NAME = 'portal_docs';

function getDocsDirectory(): Directory {
  const dir = new Directory(Paths.cache, DOCS_DIR_NAME);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function downloadAndShareAuthFile(
  apiPath: string,
  suggestedName: string = 'documento.pdf',
  mimeType: string = 'application/pdf'
): Promise<string> {
  const cleanPath = apiPath.startsWith('/erpweb-api')
    ? apiPath.replace(/^\/erpweb-api/, '')
    : apiPath.startsWith('/')
    ? apiPath
    : `/${apiPath}`;

  const response = await erpWebClient.get<ArrayBuffer>(cleanPath, {
    responseType: 'arraybuffer',
    headers: mimeType === 'application/pdf' ? { Accept: 'application/pdf' } : undefined,
  });

  const bytes = new Uint8Array(response.data);
  if (bytes.byteLength === 0) {
    throw new Error('O arquivo retornado pelo servidor está vazio.');
  }

  const dir = getDocsDirectory();
  const safeName = sanitizeFilename(suggestedName);
  const file = new File(dir, safeName);
  if (!file.exists) {
    file.create({ overwrite: true });
  }
  file.write(bytes);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType,
      dialogTitle: suggestedName,
    });
  }

  return file.uri;
}

const imageUriCache = new Map<string, Promise<string | null>>();

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b1 << 16) | (b2 << 8) | b3;
    result += chars[(triplet >> 18) & 63];
    result += chars[(triplet >> 12) & 63];
    result += i + 1 < bytes.length ? chars[(triplet >> 6) & 63] : '=';
    result += i + 2 < bytes.length ? chars[triplet & 63] : '=';
  }
  return result;
}

export function getAuthenticatedProductImageUri(imagePath?: string | null): Promise<string | null> {
  if (!imagePath) return Promise.resolve(null);
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('data:')) {
    return Promise.resolve(imagePath);
  }

  const cleanUrl = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  const existing = imageUriCache.get(cleanUrl);
  if (existing) return existing;

  const promise = erpWebClient
    .get<ArrayBuffer>(cleanUrl, { responseType: 'arraybuffer' })
    .then((res) => {
      const contentType = String(res.headers?.['content-type'] || 'image/jpeg').toLowerCase();
      if (!contentType.startsWith('image/')) {
        imageUriCache.delete(cleanUrl);
        return null;
      }
      const bytes = new Uint8Array(res.data);
      if (bytes.byteLength === 0) {
        imageUriCache.delete(cleanUrl);
        return null;
      }
      const b64 = uint8ArrayToBase64(bytes);
      return `data:${contentType};base64,${b64}`;
    })
    .catch(() => {
      imageUriCache.delete(cleanUrl);
      return null;
    });

  imageUriCache.set(cleanUrl, promise);
  return promise;
}
