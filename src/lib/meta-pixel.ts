/**
 * Meta Pixel event helpers.
 * Standard events: https://developers.facebook.com/docs/meta-pixel/reference
 */

export function fbEvent(eventName: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (!window.fbq) return;
  window.fbq("track", eventName, params);
}

export function fbViewContent(product: { id: string; name: string; price: number; category?: string }) {
  fbEvent("ViewContent", {
    content_name: product.name,
    content_ids: [product.id],
    content_type: "product",
    value: product.price,
    currency: "INR",
    content_category: product.category || "",
  });
}

export function fbAddToCart(product: { id: string; name: string; price: number; quantity: number }) {
  fbEvent("AddToCart", {
    content_name: product.name,
    content_ids: [product.id],
    content_type: "product",
    value: product.price * product.quantity,
    currency: "INR",
    num_items: product.quantity,
  });
}

export function fbInitiateCheckout(value: number, numItems: number) {
  fbEvent("InitiateCheckout", {
    value,
    currency: "INR",
    num_items: numItems,
  });
}

export function fbPurchase(value: number, orderNumber: string, items: { id: string; quantity: number }[]) {
  fbEvent("Purchase", {
    value,
    currency: "INR",
    content_ids: items.map((i) => i.id),
    content_type: "product",
    num_items: items.reduce((sum, i) => sum + i.quantity, 0),
    order_id: orderNumber,
  });
}
