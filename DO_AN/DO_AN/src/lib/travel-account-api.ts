import { apiRequest } from './auth';
import type { LocalTravelBooking, SavedTravelItem, TravelCollection } from './travel-extras';

export type TravellerProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

export type TravelPreferences = {
  bookingUpdates: boolean;
  promotions: boolean;
  language: 'vi' | 'en';
};

export type AccountTravelData = {
  savedItems: SavedTravelItem[];
  collections: TravelCollection[];
  serviceRequests: LocalTravelBooking[];
  travellers: TravellerProfile[];
  preferences: TravelPreferences;
};

const EMPTY_TRAVEL_DATA: AccountTravelData = {
  savedItems: [],
  collections: [],
  serviceRequests: [],
  travellers: [],
  preferences: { bookingUpdates: true, promotions: false, language: 'vi' },
};

export function emptyAccountTravelData(): AccountTravelData {
  return {
    ...EMPTY_TRAVEL_DATA,
    savedItems: [],
    collections: [],
    serviceRequests: [],
    travellers: [],
    preferences: { ...EMPTY_TRAVEL_DATA.preferences },
  };
}

export async function getAccountTravelData() {
  const result = await apiRequest<{ profile: AccountTravelData | null }>('/api/account/travel-data');
  return result.profile;
}

export async function saveAccountTravelData(data: AccountTravelData) {
  const result = await apiRequest<{ profile: AccountTravelData }>('/api/account/travel-data', {
    method: 'PUT',
    body: data,
  });
  return result.profile;
}
