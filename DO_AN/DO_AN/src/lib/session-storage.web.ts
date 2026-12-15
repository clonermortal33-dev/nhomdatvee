const SESSION_STORAGE_KEY = 'maytravel-app-session';

export async function readSavedSession() {
  return typeof localStorage === 'undefined' ? null : localStorage.getItem(SESSION_STORAGE_KEY);
}

export async function writeSavedSession(value: string | null) {
  if (typeof localStorage === 'undefined') return;
  if (value) localStorage.setItem(SESSION_STORAGE_KEY, value);
  else localStorage.removeItem(SESSION_STORAGE_KEY);
}
