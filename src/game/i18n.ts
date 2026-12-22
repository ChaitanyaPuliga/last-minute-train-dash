export type Language = 'en' | 'hi'

const strings: Record<Language, Record<string, string>> = {
  en: {
    start: 'Start the dash',
    setup: 'Run setup',
    difficulty: 'Difficulty',
    mode: 'Mode',
    station: 'Station',
    passengers: 'Passengers',
    hints: 'Hints',
    contrast: 'Contrast',
    textSize: 'Text size',
    language: 'Language',
  },
  hi: {
    start: 'Dash shuru karo',
    setup: 'Run setup',
    difficulty: 'Difficulty',
    mode: 'Mode',
    station: 'Station',
    passengers: 'Passengers',
    hints: 'Hints',
    contrast: 'Contrast',
    textSize: 'Text size',
    language: 'Bhasha',
  },
}

export function t(language: Language, key: string): string {
  return strings[language]?.[key] ?? strings.en[key] ?? key
}
