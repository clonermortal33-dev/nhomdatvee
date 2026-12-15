import { apiRequest } from './auth';
import type { LocalTravelBooking } from './travel-extras';

export type ReviewServiceType = LocalTravelBooking['type'] | 'tour';

export type ServiceReview = {
  id: string;
  serviceId: string;
  serviceType: ReviewServiceType;
  customerName: string;
  anonymous: boolean;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
};

export type ServiceReviewList = {
  reviews: ServiceReview[];
  summary: { count: number; average: number };
};

export type ServiceReviewSummary = { count: number; average: number };

export type ServiceReviewInput = { rating: number; comment: string; anonymous: boolean };

export async function listServiceReviews(serviceId: string) {
  return apiRequest<ServiceReviewList>(`/api/reviews?serviceId=${encodeURIComponent(serviceId)}`);
}

export async function getServiceReviewSummaries(serviceIds: string[]) {
  const result = await apiRequest<{ summaries: Record<string, ServiceReviewSummary> }>(
    `/api/reviews/summaries?serviceIds=${encodeURIComponent(serviceIds.join(','))}`,
  );
  return result.summaries;
}

export async function getMyServiceReview(serviceId: string) {
  const result = await apiRequest<{ review: ServiceReview | null }>(
    `/api/reviews/mine?serviceId=${encodeURIComponent(serviceId)}`,
  );
  return result.review;
}

export async function createServiceReview(
  serviceId: string,
  serviceType: ReviewServiceType,
  input: ServiceReviewInput,
) {
  const result = await apiRequest<{ review: ServiceReview }>('/api/reviews', {
    method: 'POST',
    body: { serviceId, serviceType, ...input },
  });
  return result.review;
}

export async function updateServiceReview(reviewId: string, input: ServiceReviewInput) {
  const result = await apiRequest<{ review: ServiceReview }>(`/api/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'PUT',
    body: input,
  });
  return result.review;
}

export async function deleteServiceReview(reviewId: string) {
  return apiRequest<{ message: string }>(`/api/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'DELETE',
  });
}
