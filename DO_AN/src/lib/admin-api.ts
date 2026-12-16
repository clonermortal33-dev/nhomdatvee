import { apiRequest } from './auth';
import type { TicketBooking } from './travel-data';

export type AdminBookingStatus = 'pending_approval' | 'approved' | 'demo_only' | 'cancelled';

export type AdminBooking = TicketBooking & {
  customerName: string;
  customerEmail: string;
  status: AdminBookingStatus;
};

type AdminBookingDocument = Omit<AdminBooking, 'id'> & { _id: string };

function toAdminBooking(booking: AdminBookingDocument): AdminBooking {
  const { _id, ...fields } = booking;
  return { ...fields, id: _id };
}

export async function listAdminBookings() {
  const result = await apiRequest<{ bookings: AdminBookingDocument[] }>('/api/admin/bookings');
  return result.bookings.map(toAdminBooking);
}

export async function updateAdminBookingStatus(id: string, status: AdminBookingStatus) {
  const result = await apiRequest<{ booking: AdminBookingDocument }>(
    `/api/admin/bookings/${encodeURIComponent(id)}/status`,
    { method: 'PATCH', body: { status } },
  );
  return toAdminBooking(result.booking);
}

export type VoucherInput = {
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderVnd: number;
  maxDiscountVnd: number;
  usageLimit: number;
  validFrom: string;
  validUntil: string;
  active: boolean;
};

export type Voucher = VoucherInput & {
  id: string;
  usedCount: number;
  createdAt: string;
};

type VoucherDocument = Omit<Voucher, 'id'> & { _id: string };

function toVoucher(voucher: VoucherDocument): Voucher {
  const { _id, ...fields } = voucher;
  return { ...fields, id: _id };
}

export async function listAdminVouchers() {
  const result = await apiRequest<{ vouchers: VoucherDocument[] }>('/api/admin/vouchers');
  return result.vouchers.map(toVoucher);
}

export async function createAdminVoucher(input: VoucherInput) {
  const result = await apiRequest<{ voucher: VoucherDocument }>('/api/admin/vouchers', {
    method: 'POST',
    body: input,
  });
  return toVoucher(result.voucher);
}

export async function updateAdminVoucher(id: string, input: VoucherInput) {
  const result = await apiRequest<{ voucher: VoucherDocument }>(`/api/admin/vouchers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: input,
  });
  return toVoucher(result.voucher);
}

export type VoucherQuote = {
  code: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  discountVnd: number;
  totalAfterDiscount: number;
};

export function validateVoucher(code: string, subtotalVnd: number) {
  return apiRequest<VoucherQuote>('/api/vouchers/validate', {
    method: 'POST',
    body: { code, subtotalVnd },
  });
}
