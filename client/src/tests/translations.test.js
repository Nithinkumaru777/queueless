import { describe, test, expect } from 'vitest';
import { TRANSLATIONS } from '../utils/translations';

describe('Bilingual Translations', () => {
  test('English and Kannada dictionaries share core OPD keys', () => {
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
    }
  });
});
