const PRODUCTION_BASE_URL = "https://www.propremiumcare.com"

export const getBaseURL = () => {
  const raw = (process.env.NEXT_PUBLIC_BASE_URL || "").trim()

  if (
    process.env.NODE_ENV === "production" &&
    (!raw || /localhost|127\.0\.0\.1/i.test(raw))
  ) {
    return PRODUCTION_BASE_URL
  }

  if (raw) {
    return raw.replace(/\/+$/, "")
  }

  return "http://localhost:8000"
}
