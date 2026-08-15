function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let sid = sessionStorage.getItem("vx_session");
  if (!sid) {
    sid = `s_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem("vx_session", sid);
  }
  return sid;
}

export function trackEvent(
  type: string,
  data?: {
    page?: string;
    productId?: string;
    productName?: string;
    searchQuery?: string;
    cartValue?: number;
    metadata?: Record<string, unknown>;
  }
) {
  const sessionId = getSessionId();
  if (!sessionId) return;

  fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, type, ...data }),
  }).catch(() => {});
}
