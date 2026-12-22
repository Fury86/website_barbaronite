/**
 * pg вече третира sslmode=require като verify-full и предупреждава за това при всяко пускане.
 * Записваме го изрично – поведението е същото, предупреждението изчезва.
 */
export function pgUrl(url: string): string {
  return url.replace(/([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}
