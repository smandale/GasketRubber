import { en, type Dictionary } from "./en";
import { hi } from "./hi";
import { mr } from "./mr";

export type Lang = "en" | "hi" | "mr";

const dictionaries: Record<Lang, Dictionary> = { en, hi, mr };

export function t(lang: Lang, key: keyof Dictionary, params?: Record<string, string | number>): string {
  let text: string = dictionaries[lang][key] ?? dictionaries.en[key] ?? String(key);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}

export function translateMessage(
  lang: Lang,
  message: { key: string; params?: Record<string, string | number> },
): string {
  return t(lang, message.key as keyof Dictionary, message.params);
}
