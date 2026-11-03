/** Reconcile persisted state after the browser regains connectivity or visibility. */
export function subscribeToRealtimeRecovery(onResume) {
  if (typeof onResume !== "function") throw new TypeError("A realtime recovery callback is required.");
  const resume = () => {
    if (typeof document !== "undefined" && document.visibilityState === "visible" &&
        typeof navigator !== "undefined" && navigator.onLine) onResume();
  };
  if (typeof window === "undefined" || typeof document === "undefined") return () => {};
  window.addEventListener("online", resume);
  document.addEventListener("visibilitychange", resume);
  return () => {
    window.removeEventListener("online", resume);
    document.removeEventListener("visibilitychange", resume);
  };
}
