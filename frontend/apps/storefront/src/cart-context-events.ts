type CartContextEvent = { prefix: string; kind: 'processed' | 'refilled' };

export function cartContextChannel(): BroadcastChannel | undefined {
  return typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('dagantara-cart-context');
}

export function notifyCartContext(event: CartContextEvent): void {
  const channel = cartContextChannel();
  channel?.postMessage(event);
  channel?.close();
}
