import type { ImagePickerAsset } from 'expo-image-picker';

import { apiRequest } from './auth';

function imageFormData(asset: ImagePickerAsset) {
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
  return formData;
}

export async function uploadAdminImage(asset: ImagePickerAsset) {
  const result = await apiRequest<{ path: string }>('/api/admin/images', {
    method: 'POST',
    body: imageFormData(asset),
    timeoutMs: 60_000,
  });
  if (!result.path || !result.path.startsWith('/api/images/')) {
    throw new Error('Máy chủ chưa trả về đường dẫn ảnh hợp lệ.');
  }
  return result.path;
}

export async function uploadAccountAvatar(asset: ImagePickerAsset) {
  const result = await apiRequest<{ user: { avatarUrl?: string } }>('/api/account/avatar', {
    method: 'POST',
    body: imageFormData(asset),
    timeoutMs: 60_000,
  });
  if (!result.user?.avatarUrl || !result.user.avatarUrl.startsWith('/api/images/')) {
    throw new Error('Máy chủ chưa trả về ảnh đại diện hợp lệ.');
  }
  return result.user.avatarUrl;
}
