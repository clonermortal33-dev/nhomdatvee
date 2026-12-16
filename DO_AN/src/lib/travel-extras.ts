import { useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { getAppSession, normalizeApiAssetPath, resolveApiAssetUrl } from './auth';
import { emptyAccountTravelData, getAccountTravelData, saveAccountTravelData, type AccountTravelData, type TravelPreferences } from './travel-account-api';

export type SavedTravelItem = {
  id: string;
  type: 'hotel' | 'destination' | 'activity' | 'offer' | 'transfer' | 'train' | 'bus' | 'cruise' | 'package';
  name: string;
  detail: string;
  priceVnd: number;
  emoji: string;
  imageUrl?: string;
  imageAttribution?: string;
  imageSourceUrl?: string;
  imageLicense?: string;
  route: string;
};

export type TravelCollection = {
  id: string;
  name: string;
  itemIds: string[];
};

export type LocalTravelBooking = {
  id: string;
  type: 'hotel' | 'transfer' | 'activity' | 'train' | 'bus' | 'cruise' | 'package';
  title: string;
  detail: string;
  priceVnd: number;
  createdAt: string;
};

export type TravellerProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

const SAVED_INDEX = 'maytravel-saved-index';
const COLLECTION_INDEX = 'maytravel-collection-index';
const BOOKING_INDEX = 'maytravel-extra-booking-index';
const MIGRATED_ACCOUNT_KEY = 'maytravel-account-travel-data-migrated';

function keyFor(prefix: string, id: string) {
  let first = 2166136261;
  let second = 0x9e3779b9;
  for (let index = 0; index < id.length; index += 1) {
    const character = id.charCodeAt(index);
    first = Math.imul(first ^ character, 16777619);
    second = Math.imul(second ^ character, 2246822519);
  }
  return `${prefix}-${(first >>> 0).toString(36)}-${(second >>> 0).toString(36)}`;
}

async function getValue(key: string) {
  if (Platform.OS === 'web') return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}

async function setValue(key: string, value: string) {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function removeValue(key: string) {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

let savedItems: SavedTravelItem[] = [];
let collections: TravelCollection[] = [];
let localBookings: LocalTravelBooking[] = [];
let travellers: TravellerProfile[] = [];
let preferences: TravelPreferences = { bookingUpdates: true, promotions: false, language: 'vi' };
let listeners = new Set<() => void>();
let loadPromise: Promise<void> | null = null;
let loadedAccountId: string | null | undefined;
let mutationQueue = Promise.resolve();

function notify() {
  listeners.forEach((listener) => listener());
}

async function readRecords<T>(indexKey: string, prefix: string): Promise<T[]> {
  const index = await getValue(indexKey);
  const ids = index ? JSON.parse(index) as string[] : [];
  const values = await Promise.all(ids.map((id) => getValue(keyFor(prefix, id))));
  return values.filter((value): value is string => Boolean(value)).map((value) => JSON.parse(value) as T);
}

async function writeRecords<T extends { id: string }>(indexKey: string, prefix: string, records: T[]) {
  const previous = await getValue(indexKey);
  const previousIds = previous ? JSON.parse(previous) as string[] : [];
  await Promise.all(records.map((record) => setValue(keyFor(prefix, record.id), JSON.stringify(record))));
  await setValue(indexKey, JSON.stringify(records.map((record) => record.id)));
  await Promise.all(previousIds.filter((id) => !records.some((record) => record.id === id)).map((id) => removeValue(keyFor(prefix, id))));
}

async function readDeviceData(): Promise<AccountTravelData> {
  const [deviceSavedItems, deviceCollections, deviceBookings, deviceTravellers, devicePreferences] = await Promise.all([
    readRecords<SavedTravelItem>(SAVED_INDEX, 'maytravel-saved'),
    readRecords<TravelCollection>(COLLECTION_INDEX, 'maytravel-collection'),
    readRecords<LocalTravelBooking>(BOOKING_INDEX, 'maytravel-extra-booking'),
    getValue('maytravel-preference-travellers'),
    getValue('maytravel-preference-settings'),
  ]);
  return {
    savedItems: deviceSavedItems,
    collections: deviceCollections,
    serviceRequests: deviceBookings,
    travellers: deviceTravellers ? JSON.parse(deviceTravellers) as TravellerProfile[] : [],
    preferences: devicePreferences
      ? JSON.parse(devicePreferences) as TravelPreferences
      : { bookingUpdates: true, promotions: false, language: 'vi' },
  };
}

function applyData(data: AccountTravelData) {
  savedItems = data.savedItems.map((item) => ({
    ...item,
    imageUrl: resolveApiAssetUrl(item.imageUrl || ''),
  }));
  collections = data.collections;
  localBookings = data.serviceRequests;
  travellers = data.travellers;
  preferences = data.preferences;
  notify();
}

function currentData(): AccountTravelData {
  return { savedItems, collections, serviceRequests: localBookings, travellers, preferences };
}

async function storeOnDevice(data: AccountTravelData) {
  await Promise.all([
    writeRecords(SAVED_INDEX, 'maytravel-saved', data.savedItems),
    writeRecords(COLLECTION_INDEX, 'maytravel-collection', data.collections),
    writeRecords(BOOKING_INDEX, 'maytravel-extra-booking', data.serviceRequests),
    setValue('maytravel-preference-travellers', JSON.stringify(data.travellers)),
    setValue('maytravel-preference-settings', JSON.stringify(data.preferences)),
  ]);
}

export function restoreTravelExtras() {
  const accountId = getAppSession()?.user.id || null;
  if (loadedAccountId === accountId && loadPromise) return loadPromise;
  if (loadedAccountId === accountId && !loadPromise) return Promise.resolve();

  loadedAccountId = accountId;
  const request = (async () => {
    const deviceData = await readDeviceData();
    if (!accountId) {
      if (!getAppSession()) applyData(deviceData);
      return;
    }

    if (getAppSession()?.user.id === accountId) applyData(emptyAccountTravelData());
    const accountData = await getAccountTravelData();
    if (getAppSession()?.user.id !== accountId) return;

    let data = accountData;
    const migrationAlreadyUsed = await getValue(MIGRATED_ACCOUNT_KEY);
    if (!accountData) {
      const shouldMigrateDeviceData = !migrationAlreadyUsed;
      data = shouldMigrateDeviceData ? deviceData : emptyAccountTravelData();
      data = await saveAccountTravelData(data);
    }
    if (migrationAlreadyUsed !== 'true') await setValue(MIGRATED_ACCOUNT_KEY, 'true');
    if (getAppSession()?.user.id === accountId) applyData(data || emptyAccountTravelData());
  })();

  loadPromise = request.catch((error: unknown) => {
    if (loadedAccountId === accountId) {
      loadedAccountId = undefined;
      loadPromise = null;
    }
    throw error;
  }).finally(() => {
    if (loadedAccountId === accountId) loadPromise = null;
  });
  return loadPromise;
}

export function useSavedTravelItems() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => savedItems, () => savedItems);
}

export function useTravelCollections() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => collections, () => collections);
}

export function useLocalTravelBookings() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => localBookings, () => localBookings);
}

async function updateData(mutator: (data: AccountTravelData) => AccountTravelData) {
  const task = mutationQueue.then(async () => {
    await restoreTravelExtras();
    const accountId = getAppSession()?.user.id || null;
    const next = mutator(currentData());
    if (accountId) {
      const savedItemsForAccount = next.savedItems.map((item) => ({
        ...item,
        imageUrl: normalizeApiAssetPath(item.imageUrl || ''),
      }));
      const saved = await saveAccountTravelData({ ...next, savedItems: savedItemsForAccount });
      if (getAppSession()?.user.id !== accountId) throw new Error('Tài khoản đã thay đổi. Hãy tải lại dữ liệu trước khi tiếp tục.');
      applyData(saved);
    } else {
      await storeOnDevice(next);
      applyData(next);
    }
  });
  mutationQueue = task.catch(() => undefined);
  return task;
}

export async function toggleSavedTravelItem(item: SavedTravelItem) {
  let added = false;
  await updateData((data) => {
    const exists = data.savedItems.some((saved) => saved.id === item.id);
    added = !exists;
    return {
      ...data,
      savedItems: exists ? data.savedItems.filter((saved) => saved.id !== item.id) : [item, ...data.savedItems],
      collections: exists
        ? data.collections.map((collection) => ({ ...collection, itemIds: collection.itemIds.filter((id) => id !== item.id) }))
        : data.collections,
    };
  });
  return added;
}

export async function createTravelCollection(name: string) {
  const cleanName = name.trim();
  if (cleanName.length < 2 || cleanName.length > 40) throw new Error('Tên bộ sưu tập cần từ 2 đến 40 ký tự.');
  const collection = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: cleanName, itemIds: [] as string[] };
  await updateData((data) => {
    if (data.collections.some((item) => item.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase())) {
      throw new Error('Tên bộ sưu tập đã tồn tại.');
    }
    return { ...data, collections: [collection, ...data.collections] };
  });
  return collection;
}

export async function addSavedItemToCollection(collectionId: string, itemId: string) {
  await updateData((data) => ({
    ...data,
    collections: data.collections.map((collection) => collection.id === collectionId && !collection.itemIds.includes(itemId)
      ? { ...collection, itemIds: [...collection.itemIds, itemId] }
      : collection),
  }));
}

export async function removeTravelCollection(id: string) {
  await updateData((data) => ({ ...data, collections: data.collections.filter((collection) => collection.id !== id) }));
}

export async function createLocalTravelBooking(input: Omit<LocalTravelBooking, 'id' | 'createdAt'>) {
  const booking: LocalTravelBooking = {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  await updateData((data) => ({ ...data, serviceRequests: [booking, ...data.serviceRequests].slice(0, 100) }));
  return booking;
}

export async function removeLocalTravelBooking(id: string) {
  await updateData((data) => ({ ...data, serviceRequests: data.serviceRequests.filter((booking) => booking.id !== id) }));
}

export async function readLocalPreference<T>(name: string, fallback: T): Promise<T> {
  await restoreTravelExtras();
  if (getAppSession()) {
    if (name === 'travellers') return travellers as T;
    if (name === 'settings') return preferences as T;
  }
  const value = await getValue(`maytravel-preference-${name}`);
  return value == null ? fallback : JSON.parse(value) as T;
}

export async function writeLocalPreference<T>(name: string, value: T) {
  if (getAppSession() && (name === 'travellers' || name === 'settings')) {
    await updateData((data) => name === 'travellers'
      ? { ...data, travellers: value as TravellerProfile[] }
      : { ...data, preferences: value as TravelPreferences });
    return;
  }
  await setValue(`maytravel-preference-${name}`, JSON.stringify(value));
}
