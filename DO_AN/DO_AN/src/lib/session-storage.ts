import * as SecureStore from 'expo-secure-store';

const SESSION_STORAGE_KEY = 'maytravel-app-session';

export async function readSavedSession() {
  return SecureStore.getItemAsync(SESSION_STORAGE_KEY);
}

export async function writeSavedSession(value: string | null) {
  if (value) await SecureStore.setItemAsync(SESSION_STORAGE_KEY, value);
  else await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
}
