export function signInReturnPath(search: string): string {
  const redirect = new URLSearchParams(search).get("redirect")
  if (!redirect?.startsWith("/") || redirect.startsWith("//") || redirect.includes("\\")) return "/"

  const base = "https://careerondoor.tech"
  const destination = new URL(redirect, base)
  if (destination.origin !== base || destination.pathname.startsWith("//")) return "/"

  return destination.pathname + destination.search + destination.hash
}
