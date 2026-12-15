const BOOKINGS_KEY = 'maytravel-bookings';

export async function readSavedBookings() {
  return typeof localStorage === 'undefined' ? null : localStorage.getItem(BOOKINGS_KEY);
}

export async function writeSavedBookings(value: string) {
  if (typeof localStorage !== 'undefined') localStorage.setItem(BOOKINGS_KEY, value);
}
