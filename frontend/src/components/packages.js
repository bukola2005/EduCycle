// Feature 2: match the help to the leak.
// The rules are simple and shown to the user on the Planner page.

export const PACKAGES = {
  textbooks: {
    name: "Reusable textbook kit",
    short: "Textbooks",
    why: "Children are missing from school, so the priority is materials that reach new learners and can be passed on.",
    color: "var(--access)",
  },
  teaching: {
    name: "Teacher guide + lesson pack",
    short: "Teaching",
    why: "Children are in school but not learning, so more textbooks would sit unused. Teacher guides and structured lessons come first.",
    color: "var(--learning)",
  },
  combined: {
    name: "Combined kit: textbooks + teacher guide",
    short: "Combined",
    why: "Both leaks are severe, so the kit carries reusable textbooks and teacher guides together.",
    color: "var(--sev-5)",
  },
};
export const GIRLS_PACK = {
  name: "Girls' retention pack",
  why: "Girls trail boys by 5 or more points in secondary school, so the kit adds support that keeps girls enrolled.",
  color: "var(--girls)",
};
export const SDG_LESSON = "Every package includes a short SDG 12 lesson on reducing waste, reuse and repair.";

export const COMBINED_AT = 75; // both scores at or above this -> combined kit
export const GIRLS_GAP_AT = 5; // girls behind boys by this many points or more -> girls' pack

export function packageFor(c) {
  const a = c.access_score ?? 0, l = c.learning_score ?? 0;
  if (a >= COMBINED_AT && l >= COMBINED_AT) return "combined";
  return a >= l ? "textbooks" : "teaching";
}

// detail: /api/countries/<code>/ response (may be null while loading)
export function girlsGap(detail) {
  const s = detail?.girls_vs_boys?.length ? detail.girls_vs_boys[detail.girls_vs_boys.length - 1] : null;
  if (!s || s.secondary_girls == null || s.secondary_boys == null) return null;
  return { gap: Math.round((s.secondary_boys - s.secondary_girls) * 10) / 10, year: s.year };
}
export const needsGirlsPack = (detail) => (girlsGap(detail)?.gap ?? 0) >= GIRLS_GAP_AT;
