export function countryCodeFromFlagEmoji(value: string) {
  const symbols = Array.from(value);
  if (symbols.length !== 2) return null;

  const first = symbols[0].codePointAt(0);
  const second = symbols[1].codePointAt(0);
  if (
    first === undefined
    || second === undefined
    || first < 0x1f1e6 || first > 0x1f1ff
    || second < 0x1f1e6 || second > 0x1f1ff
  ) return null;

  return String.fromCharCode(first - 0x1f1e6 + 65, second - 0x1f1e6 + 65).toLowerCase();
}
