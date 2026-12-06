export function getOrigin(
  request: Request,
): string | null {
  const origin = request.headers.get('origin')

  if (origin) {
    return origin
  }

  const referer =
    request.headers.get('referer')

  if (!referer) {
    return null
  }

  try {
    return new URL(referer).origin
  } catch {
    return null
  }
}

export function isSameOrigin(
  request: Request,
): boolean {
  const origin = getOrigin(request)

  if (!origin) {
    return true
  }

  const requestOrigin =
    new URL(request.url).origin

  if (origin === requestOrigin) return true

  // Keep CI diagnostics server-side only; never weaken the origin decision or
  // reflect request metadata into the API response.
  if (process.env.NODE_ENV === "test") {
    const originHost = (() => {
      try { return new URL(origin).host } catch { return "invalid-origin" }
    })()
    const requestUrl = new URL(request.url)
    console.warn("[credi-csrf] same-origin mismatch", {
      originHost,
      requestOriginHost: requestUrl.host,
      requestProtocol: requestUrl.protocol,
      host: request.headers.get("host"),
      forwardedHost: request.headers.get("x-forwarded-host"),
      forwardedProto: request.headers.get("x-forwarded-proto"),
    })
  }

  return false
}

export function assertSameOrigin(
  request: Request,
): void {
  if (!isSameOrigin(request)) {
    throw new Error('CSRF_VALIDATION_FAILED')
  }
}
