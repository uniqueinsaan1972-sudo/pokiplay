// A per-tab identity so two tabs (or two phones) can be different players in one room.
export function getTabId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    let id = sessionStorage.getItem("pokiplay.tab");
    if (!id) {
      id = "p_" + Math.random().toString(36).slice(2, 9);
      sessionStorage.setItem("pokiplay.tab", id);
    }
    return id;
  } catch {
    return "p_fallback";
  }
}
