export async function signOut() {
  const response = await fetch(`/auth/logout`, {
    method: "POST",
    credentials: "include",
    signal: AbortSignal.timeout(10_000),
  })

  if (!response.ok) {
    throw new Error("Could not sign out. Try again.")
  }
}
