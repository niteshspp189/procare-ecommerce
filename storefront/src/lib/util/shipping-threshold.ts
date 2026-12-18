/**
 * Fetch the dynamic free-shipping threshold from the client using a same-origin
 * path on production domains so www vs apex hostnames never trigger CORS errors.
 */
export async function fetchShippingThresholdClient(): Promise<number | null> {
  const envBackend =
    process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
    "https://propremiumcare.com"
  const isBrowserProd =
    typeof window !== "undefined" &&
    (window.location.hostname === "propremiumcare.com" ||
      window.location.hostname.endsWith(".propremiumcare.com"))
  const url = isBrowserProd
    ? "/store/shipping-threshold"
    : `${envBackend.replace(/\/$/, "")}/store/shipping-threshold`

  try {
    const res = await fetch(url, {
      headers: {
        "x-publishable-api-key":
          process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
      },
    })
    if (!res.ok) return null
    const data = await res.json()
    return typeof data?.threshold === "number" ? data.threshold : null
  } catch {
    return null
  }
}
