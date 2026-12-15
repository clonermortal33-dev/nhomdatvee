import * as SecureStore from 'expo-secure-store';
import type { TicketBooking } from './travel-data';

const BOOKING_INDEX_KEY = 'maytravel-booking-index';
const bookingKey = (id: string) => `maytravel-booking-${id}`;

export async function readSavedBookings() {
  const index = await SecureStore.getItemAsync(BOOKING_INDEX_KEY);
  const ids = index ? JSON.parse(index) as string[] : [];
  const saved = await Promise.all(ids.map((id) => SecureStore.getItemAsync(bookingKey(id))));
  return JSON.stringify(saved.filter(Boolean).map((value) => JSON.parse(value!) as TicketBooking));
}

export async function writeSavedBookings(value: string) {
  const next = JSON.parse(value) as TicketBooking[];
  const previousIndex = await SecureStore.getItemAsync(BOOKING_INDEX_KEY);
  const previousIds = previousIndex ? JSON.parse(previousIndex) as string[] : [];
  const retained = next.slice(0, 20);
  const retainedIds = retained.map((booking) => booking.id);
  await Promise.all(retained.map((booking) => SecureStore.setItemAsync(bookingKey(booking.id), JSON.stringify(booking))));
  await SecureStore.setItemAsync(BOOKING_INDEX_KEY, JSON.stringify(retainedIds));
  await Promise.all(previousIds.filter((id) => !retainedIds.includes(id)).map((id) => SecureStore.deleteItemAsync(bookingKey(id))));
}
