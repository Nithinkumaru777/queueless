import { describe, test, expect } from 'vitest';
import { TRANSLATIONS } from '../utils/translations';

describe('Bilingual Translations', () => {
  test('English, Kannada and Hindi dictionaries share core OPD keys', () => {
    const requiredKeys = [
      'brandSub',
      'nowServing',
      'peopleAhead',
      'estWait',
      'bookToken',
      'callNext',
      'leaveHomeNow',
      'serving',
      'waitingStamp',
    ];
    for (const key of requiredKeys) {
      expect(TRANSLATIONS.en[key]).toBeTruthy();
      expect(TRANSLATIONS.kn[key]).toBeTruthy();
      expect(TRANSLATIONS.hi[key]).toBeTruthy();
    }
  });

  test('Kannada and Hindi have every key English has', () => {
    const en = Object.keys(TRANSLATIONS.en).sort();
    expect(Object.keys(TRANSLATIONS.kn).sort()).toEqual(en);
    expect(Object.keys(TRANSLATIONS.hi).sort()).toEqual(en);
  });
});
