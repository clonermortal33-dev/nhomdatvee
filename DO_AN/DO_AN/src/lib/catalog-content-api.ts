import { apiRequest, normalizeApiAssetPath, resolveApiAssetUrl } from './auth';

export type CatalogContentType = 'hotel' | 'activity' | 'train' | 'bus' | 'cruise' | 'package' | 'transfer' | 'offer' | 'banner' | 'destination';

export type CatalogContentItem = {
  id: string;
  type: CatalogContentType;
  name: string;
  location: string;
  detail: string;
  priceVnd: number;
  emoji: string;
  imageUrl: string;
  imageAttribution?: string;
  imageSourceUrl?: string;
  imageLicense?: string;
  category: string;
  code?: string;
  featured: boolean;
  active: boolean;
};

export type CatalogContentInput = Omit<CatalogContentItem, 'id'> & { id: string };

type CatalogItemDocument = Omit<CatalogContentItem, 'id'> & { id: string; _id?: string };

function mapCatalogItem(item: CatalogItemDocument): CatalogContentItem {
  return {
    id: item.id,
    type: item.type,
    name: item.name,
    location: item.location,
    detail: item.detail,
    priceVnd: Number(item.priceVnd),
    emoji: item.emoji,
    imageUrl: resolveApiAssetUrl(item.imageUrl || ''),
    imageAttribution: item.imageAttribution || '',
    imageSourceUrl: item.imageSourceUrl || '',
    imageLicense: item.imageLicense || '',
    category: item.category || '',
    code: item.code || '',
    featured: item.featured === true,
    active: item.active !== false,
  };
}

export async function listCatalogContent(): Promise<CatalogContentItem[]> {
  const result = await apiRequest<{ items: CatalogItemDocument[] }>('/api/catalog-items');
  if (!Array.isArray(result.items)) throw new Error('Dữ liệu danh mục dịch vụ không hợp lệ.');
  return result.items.map(mapCatalogItem);
}

export async function listAdminCatalogContent(): Promise<CatalogContentItem[]> {
  const result = await apiRequest<{ items: CatalogItemDocument[] }>('/api/admin/catalog-items');
  if (!Array.isArray(result.items)) throw new Error('Dữ liệu quản trị nội dung không hợp lệ.');
  return result.items.map(mapCatalogItem);
}

export async function createCatalogContent(input: CatalogContentInput): Promise<CatalogContentItem> {
  const result = await apiRequest<{ item: CatalogItemDocument }>('/api/admin/catalog-items', {
    method: 'POST',
    body: { ...input, imageUrl: normalizeApiAssetPath(input.imageUrl) },
  });
  if (!result.item) throw new Error('Máy chủ chưa trả về nội dung vừa tạo.');
  return mapCatalogItem(result.item);
}

export async function updateCatalogContent(id: string, input: CatalogContentInput): Promise<CatalogContentItem> {
  const result = await apiRequest<{ item: CatalogItemDocument }>(`/api/admin/catalog-items/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: { ...input, imageUrl: normalizeApiAssetPath(input.imageUrl) },
  });
  if (!result.item) throw new Error('Máy chủ chưa trả về nội dung vừa cập nhật.');
  return mapCatalogItem(result.item);
}

export async function deleteCatalogContent(id: string): Promise<void> {
  const result = await apiRequest<{ id: string; message: string }>(`/api/admin/catalog-items/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (result.id !== id) throw new Error('Mã nội dung trả về không khớp sau khi xóa.');
}
