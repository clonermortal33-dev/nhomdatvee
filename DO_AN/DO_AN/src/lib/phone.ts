export function cleanVietnamesePhoneInput(value: string) {
  return value.replace(/\D/g, '').slice(0, 10);
}

export function isVietnamesePhoneNumber(value: string) {
  return /^0\d{9}$/.test(value);
}

/** Convert previously saved international Vietnamese numbers to the local form. */
export function normalizeSavedVietnamesePhone(value: string) {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('84')) digits = `0${digits.slice(2)}`;
  else if (digits.length === 9 && !digits.startsWith('0')) digits = `0${digits}`;
  return digits.slice(0, 10);
}
