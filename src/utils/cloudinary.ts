import { v2 as cloudinary } from 'cloudinary';

export function initCloudinary() {
  const url = process.env.CLOUDINARY_URL;
  if (url) {
    cloudinary.config({ secure: true });
  } else {
    const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
    const api_key = process.env.CLOUDINARY_API_KEY;
    const api_secret = process.env.CLOUDINARY_API_SECRET;
    if (!cloud_name || !api_key || !api_secret) throw new Error('Missing Cloudinary credentials');
    cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
  }
}

export async function uploadBase64Image(base64: string, folder: string, publicId?: string): Promise<string> {
  initCloudinary();
  const res = await cloudinary.uploader.upload(`data:image/jpeg;base64,${base64}`, {
    folder,
    public_id: publicId,
    overwrite: true,
  });
  return res.secure_url;
}

export async function uploadBase64Images(base64List: string[], folder: string): Promise<string[]> {
  const out: string[] = [];
  for (let i = 0; i < (base64List || []).length; i++) {
    const b64 = base64List[i];
    if (!b64) continue;
    const url = await uploadBase64Image(b64, folder);
    out.push(url);
  }
  return out;
}
