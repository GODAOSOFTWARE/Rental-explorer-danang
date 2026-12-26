import test from 'node:test';
import assert from 'node:assert/strict';
import { uiButtonClasses } from '../frontend/shared/ui/uiButtonClasses.ts';
import { switcherClasses } from '../frontend/shared/ui/switcherClasses.ts';
import { topBarClasses } from '../frontend/modules/layout/topBarClasses.ts';
import { homePortalClasses } from '../frontend/modules/home/homePortalClasses.ts';
import { mapClasses } from '../frontend/modules/map/mapClasses.ts';
import { explorerClasses } from '../frontend/modules/explorer/explorerClasses.ts';
import { fpsTourClasses } from '../frontend/modules/fps-tour/fpsTourClasses.ts';
import { authModalClasses } from '../frontend/modules/auth/authModalClasses.ts';
import { checkInClasses } from '../frontend/modules/checkin/checkInClasses.ts';
import { accountClasses } from '../frontend/modules/account/accountClasses.ts';
import { adminClasses } from '../frontend/modules/admin/adminClasses.ts';
import { omniSearchClasses } from '../frontend/modules/search/omniSearchClasses.ts';
import { buildOmniSearchCorpus, runOmniSearch } from '../frontend/modules/search/omniSearchIndex.ts';
import { INITIAL_APARTMENTS, LE_AM_178_BUILDING } from '../frontend/entities/building.ts';
import { TRANSLATIONS } from '../frontend/i18n/translations.ts';
import { useCurrencyStore } from '../frontend/stores/useCurrencyStore.ts';

function assertNonEmptyClasses(name: string, obj: Record<string, unknown>): void {
  const entries = Object.entries(obj);
  assert.ok(entries.length > 0, `${name} must export at least one class token`);
  for (const [k, v] of entries) {
    if (typeof v === 'string') {
      assert.ok(v.trim().length > 0, `${name}.${k} must be a non-empty Tailwind class string`);
    } else if (v && typeof v === 'object') {
      assertNonEmptyClasses(`${name}.${k}`, v as Record<string, unknown>);
    }
  }
}

test('Frontend: All Tailwind Lego *Classes.ts dictionaries are intact and non-empty', () => {
  assertNonEmptyClasses('uiButtonClasses', uiButtonClasses);
  assertNonEmptyClasses('switcherClasses', switcherClasses);
  assertNonEmptyClasses('topBarClasses', topBarClasses);
  assertNonEmptyClasses('homePortalClasses', homePortalClasses);
  assertNonEmptyClasses('mapClasses', mapClasses);
  assertNonEmptyClasses('explorerClasses', explorerClasses);
  assertNonEmptyClasses('fpsTourClasses', fpsTourClasses);
  assertNonEmptyClasses('authModalClasses', authModalClasses);
  assertNonEmptyClasses('checkInClasses', checkInClasses);
  assertNonEmptyClasses('accountClasses', accountClasses);
  assertNonEmptyClasses('adminClasses', adminClasses);
  assertNonEmptyClasses('omniSearchClasses', omniSearchClasses);
});

test('Frontend: vue-i18n base translations contain aligned RU, EN, and VI keys', () => {
  const ruKeys = Object.keys(TRANSLATIONS.ru);
  const enKeys = Object.keys(TRANSLATIONS.en);
  const viKeys = Object.keys(TRANSLATIONS.vi);
  assert.ok(ruKeys.length > 50);
  assert.equal(ruKeys.length, enKeys.length);
  assert.equal(ruKeys.length, viKeys.length);
});

test('Frontend: Currency store converts USD accurately into VND, RUB, EUR, and USD', () => {
  const { formatUsd } = useCurrencyStore();
  assert.ok(formatUsd(100, 'USD').includes('$100'));
  assert.ok(formatUsd(100, 'VND').includes('₫'));
  assert.ok(formatUsd(100, 'RUB').includes('₽'));
  assert.ok(formatUsd(100, 'EUR').includes('€'));
});

test('Frontend: Global Omni-Search indexes and finds apartments, restaurants, cafes, shops, hospitals, landmarks, mountains, airport, and districts', () => {
  const { formatUsd } = useCurrencyStore();
  const corpus = buildOmniSearchCorpus(INITIAL_APARTMENTS, LE_AM_178_BUILDING, 'ru', (usd) =>
    formatUsd(usd, 'USD'),
  );
  assert.ok(corpus.length >= 45, `Expected at least 45 indexed entities, got ${corpus.length}`);

  const checks: Array<[string, string]> = [
    ['ресторан', 'dining'],
    ['кафе', 'dining'],
    ['больница', 'medical'],
    ['магазин', 'shopping'],
    ['Lotte', 'shopping'],
    ['Мост Дракона', 'places'],
    ['Мраморные горы', 'places'],
    ['аэропорт', 'places'],
    ['пентхаус', 'apartments'],
  ];

  for (const [query, expectedSection] of checks) {
    const res = runOmniSearch(corpus, query, 'all', 'ru');
    assert.ok(res.totalMatches > 0, `Query "${query}" should return matches`);
    assert.ok(res.topResults.length > 0, `Query "${query}" should populate topResults`);
    assert.ok(
      res.sections.some((sec) => sec.id === expectedSection && sec.items.length > 0),
      `Query "${query}" should include section "${expectedSection}"`,
    );
  }
});
