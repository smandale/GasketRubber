export function speechLangForUi(lang: "en" | "hi" | "mr"): string {
  if (lang === "hi") return "hi-IN";
  if (lang === "mr") return "mr-IN";
  return "en-IN";
}
