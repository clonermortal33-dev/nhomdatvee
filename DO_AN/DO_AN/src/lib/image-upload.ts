import type { ImagePickerAsset } from 'expo-image-picker';

import { apiRequest } from './auth';

export async function uploadAdminImage(asset: ImagePickerAsset) {
  const formData = new FormData();
  const fileName = asset.fileName || 'travel-image.jpg';
  const mimeType = asset.mimeType || 'image/jpeg';

  if (asset.file) {
    formData.append('image', asset.file, fileName);
  } else {
    formData.append('image', {
      uri: asset.uri,
      name: fileName,
      type: mimeType,
    } as unknown as Blob);
  }

  const result = await apiRequest<{ path: string }>('/api/admin/images', {
    method: 'POST',
    body: formData,
    timeoutMs: 60_000,
  });
  if (!result.path || !result.path.startsWith('/api/images/')) {
    throw new Error('Máy chủ chưa trả về đường dẫn ảnh hợp lệ.');
  }
  return result.path;
}
