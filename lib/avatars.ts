export const avatarOptions = Array.from({ length: 6 }, (_, index) => `/avatars/avatar-${index + 1}.webp`)

const legacyAvatar = /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/real-estate-315ad\.appspot\.com\/o\/avatar([1-6])\.png(?:\?|$)/

export function resolveAvatar(value?: string | null) {
  const match = value?.match(legacyAvatar)
  return match ? avatarOptions[Number(match[1]) - 1] : value || undefined
}
