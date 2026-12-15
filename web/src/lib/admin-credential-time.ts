export function credentialsCurrent(authSeconds: number, validAfter: string | undefined) {
  const cutoff = validAfter ? Date.parse(validAfter) : NaN;
  // Firebase authentication timestamps have second precision. Reject ambiguous ties.
  return Number.isSafeInteger(authSeconds) && authSeconds > 0 &&
    Number.isFinite(cutoff) && authSeconds > Math.floor(cutoff / 1000);
}
