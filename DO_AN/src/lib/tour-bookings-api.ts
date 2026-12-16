import { apiRequest } from './auth';

export type TourBookingStatus = 'pending_approval' | 'approved' | 'cancelled';

export type TourBooking = {
  id: string;
  bookingCode: string;
  tourId: string;
  tourName: string;
  location: string;
  tourType: 'domestic' | 'international';
  travelDate: string;
  guestCount: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  pricePerGuestVnd: number;
  totalVnd: number;
  status: TourBookingStatus;
  createdAt: string;
};

export type AdminTourBooking = TourBooking & {
  customerName: string;
  customerEmail: string;
};

export type CreateTourBookingInput = {
  tourId: string;
  travelDate: string;
  guestCount: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
};

type TourBookingDocument = Omit<TourBooking, 'id'> & { _id: string };
type AdminTourBookingDocument = Omit<AdminTourBooking, 'id'> & { _id: string };

function toTourBooking(booking: TourBookingDocument): TourBooking {
  const { _id, ...fields } = booking;
  return { ...fields, id: _id };
}

function toAdminTourBooking(booking: AdminTourBookingDocument): AdminTourBooking {
  const { _id, ...fields } = booking;
  return { ...fields, id: _id };
}

export async function createTourBooking(input: CreateTourBookingInput) {
  const result = await apiRequest<{ booking: TourBookingDocument }>('/api/tour-bookings', {
    method: 'POST',
    body: input,
  });
  return toTourBooking(result.booking);
}

export async function listTourBookings() {
  const result = await apiRequest<{ bookings: TourBookingDocument[] }>('/api/tour-bookings');
  return result.bookings.map(toTourBooking);
}

export async function getTourBooking(id: string) {
  const result = await apiRequest<{ booking: TourBookingDocument }>(`/api/tour-bookings/${encodeURIComponent(id)}`);
  return toTourBooking(result.booking);
}

export async function listAdminTourBookings() {
  const result = await apiRequest<{ bookings: AdminTourBookingDocument[] }>('/api/admin/tour-bookings');
  return result.bookings.map(toAdminTourBooking);
}

export async function updateAdminTourBookingStatus(id: string, status: TourBookingStatus) {
  const result = await apiRequest<{ booking: AdminTourBookingDocument }>(
    `/api/admin/tour-bookings/${encodeURIComponent(id)}/status`,
    { method: 'PATCH', body: { status } },
  );
  return toAdminTourBooking(result.booking);
}
