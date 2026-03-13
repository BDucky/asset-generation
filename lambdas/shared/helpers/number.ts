export function toFixed(value: string | number, fractionDigits?: number) {
  const number = Number(value).toFixed(fractionDigits ?? 2);
  return Number(number);
}