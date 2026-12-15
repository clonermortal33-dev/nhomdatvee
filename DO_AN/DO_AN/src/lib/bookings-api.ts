import { apiRequest } from './auth';
import type { Flight, TicketBooking } from './travel-data';

type BookingDocument = Omit<TicketBooking, 'id' | 'returnFlight'> & {
  _id: string;
  returnFlight?: Flight | null;
};

function toTicketBooking(booking: BookingDocument): TicketBooking {
  const { _id, ...fields } = booking;
  return { ...fields, id: _id, returnFlight: booking.returnFlight || undefined };
}

export type CreateBookingInput = {
  flightId: string;
  returnFlightId: string;
  travelDate: string;
  returnDate: string;
  passengerCount: number;
  cabin: 'Phổ thông' | 'Thương gia';
  passengerNames: string[];
  passengerEmail: string;
  passengerPhone: string;
  paymentMethod: 'card' | 'transfer';
  voucherCode?: string;
};

export async function createAccountBooking(input: CreateBookingInput) {
  const result = await apiRequest<{ booking: BookingDocument }>('/api/bookings', {
    method: 'POST',
    body: input,
  });
  return toTicketBooking(result.booking);
}

export async function listAccountBookings() {
  const result = await apiRequest<{ bookings: BookingDocument[] }>('/api/bookings');
  return result.bookings.map(toTicketBooking);
}

export async function getAccountBooking(id: string) {
  const result = await apiRequest<{ booking: BookingDocument }>(`/api/bookings/${encodeURIComponent(id)}`);
  return toTicketBooking(result.booking);
}

export type UpdateBookingInput = Pick<TicketBooking, 'travelDate' | 'returnDate' | 'passengerNames' | 'passengerEmail' | 'passengerPhone'>;
export async function updateAccountBooking(id: string, input: UpdateBookingInput) {
  const result = await apiRequest<{ booking: BookingDocument }>(`/api/bookings/${encodeURIComponent(id)}`, { method: 'PUT', body: input });
  return toTicketBooking(result.booking);
}
export function deleteAccountBooking(id: string) {
  return apiRequest<{ id: string; message: string }>(`/api/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
