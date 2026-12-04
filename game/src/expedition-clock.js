// The 40-sol expedition window: jumps, landings and long scans spend sols,
// and the window closing ends the expedition wherever Meridian-9 stands.

export function spendSols(state, amount) {
  state.resources.solsLeft -= amount;
  return state.resources.solsLeft;
}

export function checkExpeditionEnd(state) {
  if (state.resources.hull <= 0) return { ended: true, won: false, reason: "hull" };
  if (state.resources.solsLeft <= 0) return { ended: true, won: false, reason: "sols" };
  return { ended: false };
}

export function solLabel(state) {
  const elapsed = state.resources.solsTotal - state.resources.solsLeft + 1;
  return `Sol ${elapsed} of ${state.resources.solsTotal}`;
}
