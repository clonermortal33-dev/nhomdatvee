import { Alert, Platform } from 'react-native';

import { apiRequest, normalizeApiAssetPath, resolveApiAssetUrl } from './auth';

export type Tour = {
  id: string;
  name: string;
  location: string;
  tourType: 'domestic' | 'international';
  description: string;
  price: number;
  image: string;
};

export type TourInput = Omit<Tour, 'id'>;

type TourResponse = {
  _id?: string;
  id?: string;
  name: string;
  location: string;
  tourType?: 'domestic' | 'international';
  description?: string;
  price: number;
  image: string;
};

function mapTour(tour: TourResponse): Tour {
  return {
    id: String(tour._id || tour.id || ''),
    name: tour.name,
    location: tour.location,
    tourType: tour.tourType === 'international' ? 'international' : 'domestic',
    description: tour.description || '',
    price: Number(tour.price),
    image: resolveApiAssetUrl(tour.image),
  };
}

export function showApiAlert(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export async function getTours(): Promise<Tour[]> {
  const payload = await apiRequest<{ tours: TourResponse[] }>('/api/tours');
  if (!Array.isArray(payload.tours)) throw new Error('Dữ liệu danh sách tour từ API không hợp lệ.');
  return payload.tours.map(mapTour);
}

export async function getTour(id: string): Promise<Tour> {
  const payload = await apiRequest<{ tour: TourResponse }>(`/api/tours/${encodeURIComponent(id)}`);
  if (!payload.tour) throw new Error('API không trả về thông tin tour.');
  return mapTour(payload.tour);
}

export async function createTour(tour: TourInput): Promise<Tour> {
  const payload = await apiRequest<{ tour: TourResponse }>('/api/tours', {
    method: 'POST',
    body: { ...tour, image: normalizeApiAssetPath(tour.image) },
  });
  if (!payload.tour) throw new Error('API chưa trả về tour vừa tạo.');
  return mapTour(payload.tour);
}

export async function updateTour(id: string, tour: TourInput): Promise<Tour> {
  const payload = await apiRequest<{ tour: TourResponse }>(`/api/tours/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: { ...tour, image: normalizeApiAssetPath(tour.image) },
  });
  if (!payload.tour) throw new Error('API chưa trả về tour vừa cập nhật.');
  return mapTour(payload.tour);
}

export async function removeTour(id: string): Promise<{ id: string; message: string }> {
  const result = await apiRequest<{ id: string; message: string }>(`/api/tours/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (result.id !== id) throw new Error('API trả về mã tour không khớp sau khi xóa.');
  return result;
}
