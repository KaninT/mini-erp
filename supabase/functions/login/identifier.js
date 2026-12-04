const syntheticEmailSuffix = '@auth.mini-erp.invalid'

export function getUsernameFromIdentifier(identifier) {
  const normalizedIdentifier = identifier.trim().toLowerCase()

  if (!normalizedIdentifier.includes('@')) return normalizedIdentifier
  if (normalizedIdentifier.endsWith(syntheticEmailSuffix)) {
    return normalizedIdentifier.slice(0, -syntheticEmailSuffix.length)
  }

  return null
}
