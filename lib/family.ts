/** What the elder is called, and who else is at the table, from any request. */
export function family(elder: unknown, names: unknown) {
  const list = (v: unknown, max: number) =>
    String(v ?? "").split(",").map((n) => n.trim().slice(0, 40)).filter(Boolean).slice(0, max);
  const called = list(elder, 5);
  return { called: called.length ? called : ["Dadi"], others: list(names, 20) };
}

export const NO_KEY = "No API key yet. Add SARVAM_API_KEY to .env.local, then restart the app.";
