const LOCALE_FLAGS: Record<string, string> = {
  "af-ZA": "/flags/south-africa.png",
  "ar-SA": "/flags/saudi-arabia.png",
  "ca-ES": "/flags/spain.png",
  "cs-CZ": "/flags/czechia.png",
  "da-DK": "/flags/denmark.png",
  "de-DE": "/flags/germany.png",
  "el-GR": "/flags/greece.png",
  en: "/flags/uk.png",
  "en-US": "/flags/uk.png",
  "es-ES": "/flags/spain.png",
  "fi-FI": "/flags/finland.png",
  "fr-FR": "/flags/france.png",
  "he-IL": "/flags/israel.png",
  "hu-HU": "/flags/hungary.png",
  "it-IT": "/flags/italy.png",
  "ja-JP": "/flags/japan.png",
  "ko-KR": "/flags/south-korea.png",
  "nl-NL": "/flags/netherlands.png",
  "no-NO": "/flags/norway.png",
  "pl-PL": "/flags/poland.png",
  "pt-BR": "/flags/brazil.png",
  "pt-PT": "/flags/portugal.png",
  "ro-RO": "/flags/romania.png",
  "ru-RU": "/flags/russia.png",
  "sr-SP": "/flags/serbia.png",
  "sv-SE": "/flags/sweden.png",
  "tr-TR": "/flags/turkey.png",
  "uk-UA": "/flags/ukraine.png",
  "vi-VN": "/flags/vietnam.png",
  "zh-CN": "/flags/china.png",
  "zh-TW": "/flags/taiwan.png",
};

export function getLocaleFlag(locale: string): string | null {
  if (!locale) return null;
  if (LOCALE_FLAGS[locale]) return LOCALE_FLAGS[locale];
  const lower = locale.toLowerCase();
  const match = Object.keys(LOCALE_FLAGS).find((k) => k.toLowerCase() === lower);
  return match ? LOCALE_FLAGS[match] : null;
}
