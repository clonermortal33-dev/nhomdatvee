import { apiRequest } from './auth';
import type { Flight } from './travel-data';

export type FlightInput = Omit<Flight, 'id'> & { id: string };

export async function listFlights() {
  const result = await apiRequest<{ flights: Flight[] }>('/api/flights');
  if (!Array.isArray(result.flights)) throw new Error('Dữ liệu chuyến bay từ máy chủ không hợp lệ.');
  return result.flights;
}

export async function getFlight(id: string) {
  const result = await apiRequest<{ flight: Flight }>(`/api/flights/${encodeURIComponent(id)}`);
  return result.flight;
}
export async function createFlight(flight: FlightInput) {
  const result = await apiRequest<{ flight: Flight }>('/api/flights', { method: 'POST', body: flight });
  return result.flight;
}
export async function updateFlight(id: string, flight: FlightInput) {
  const result = await apiRequest<{ flight: Flight }>(`/api/flights/${encodeURIComponent(id)}`, { method: 'PUT', body: flight });
  return result.flight;
}
export async function deleteFlight(id: string) {
  return apiRequest<{ id: string; message: string }>(`/api/flights/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
