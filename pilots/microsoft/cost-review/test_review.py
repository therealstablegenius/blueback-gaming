"""Offline comparisons against synthetic fixtures and malformed records."""
from pathlib import Path
import csv
import json
from tempfile import TemporaryDirectory
import unittest
from review import review, allocation, budgets

ROOT = Path(__file__).resolve().parent
SAMPLE = ROOT / 'synthetic-costs.csv'
MONTH = '2026-02'


class CostTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.temp = Path(temp.name)

    def source(self, day, cost='1', currency='USD', tags='{"blueprintRow":"School"}'):
        path = self.temp / (day + '.csv')
        with path.open('w', encoding='utf-8-sig', newline='') as f:
            csv.writer(f).writerows([['Date', 'Tags', 'BillingCurrencyCode', 'CostInBillingCurrency'],
                                      [day, tags, currency, cost]])
        return path

    def test_sample_and_totals(self):
        out = review([SAMPLE], MONTH)
        self.assertEqual(out, json.loads((ROOT / 'synthetic-review.json').read_text()))
        self.assertEqual(out, review([SAMPLE], MONTH, ROOT / 'budget.json'))
        t = out['total']
        self.assertEqual((t['spend_usd'], t['previous_usd'], t['change_usd'], t['change_pct']),
                         ('16.00', '12.00', '4.00', '33.33'))
        self.assertEqual((t['current_records'], out['ignored_outside_period']), (12, 2))
        self.assertEqual(out['unallocated_records'][MONTH]['missing'], 1)
        self.assertEqual(out['unallocated_records'][MONTH]['unknown'], 1)
        self.assertEqual(out['rows'][-1]['spend_usd'], '1.00')
        self.assertEqual(out['rows'][4]['flags'], ['positive_charge_on_zero_budget'])
        self.assertIsNone(out['rows'][4]['change_pct'])
        self.assertEqual(out['rows'][6]['change_pct'], '0.00')
        self.assertEqual(out['rows'][0]['change_pct'], '-20.00')

    def test_prior_missing_and_present_zero(self):
        p = self.source('2026-02-01', '0')
        report = review([p], MONTH)
        self.assertTrue(report['warnings'])
        self.assertEqual(report['total']['spend_usd'], '0.00')
        self.assertIsNone(report['total']['change_usd'])
        self.assertIsNone(report['rows'][0]['previous_usd'])
        prior = self.source('2026-01-31')
        self.assertEqual(review([prior, p], MONTH)['total']['change_pct'], '-100.00')

    def test_other_year_and_month_boundaries(self):
        self.assertEqual(review([SAMPLE], '2026-01')['total']['previous_usd'], '11.00')
        self.assertEqual(review([self.source('2024-02-29')], '2024-02')['total']['spend_usd'], '1.00')
        for files, month in [([SAMPLE], '2026-04'), ([SAMPLE, SAMPLE], MONTH),
                             ([SAMPLE], '2026-13'), ([self.source('2025-02-29')], MONTH)]:
            with self.assertRaises(ValueError):
                review(files, month)

    def test_bad_inputs(self):
        for cost, currency in [('NaN', 'USD'), ('', 'USD'), ('2', ''), ('3', 'EUR'), ('1,200', 'USD')]:
            with self.assertRaises(ValueError):
                review([self.source('2026-02-10', cost, currency)], MONTH)
        with self.assertRaises(ValueError):
            review([self.source('2026-02-10'), self.source('2026-01-03', currency='CAD')], MONTH)
        invalid = self.temp / 'invalid.csv'
        invalid.write_text('Date,Tags,Price\n')
        with self.assertRaisesRegex(ValueError, 'headers'):
            review([invalid], MONTH)

    def test_tag_classification(self):
        self.assertEqual(allocation('{"BlueprintROW":"  speech "}'), ('Speech', None))
        for raw in ['not-json', '[]', '{"blueprintRow":"School","blueprintrow":"Speech"}']:
            self.assertEqual(allocation(raw), ('Unallocated', 'malformed'))
        p = self.source('2026-02-01', tags='{"blueprintRow":"sensitive-test-name"}')
        data = review([p], MONTH)
        self.assertNotIn('sensitive-test-name', json.dumps(data))
        self.assertEqual(data['rows'][-1]['spend_usd'], '1.00')

    def test_decimal_precision_and_limits(self):
        path = self.temp / 'limits.json'
        path.write_text('{"School":0.10}')
        for cost, over in [('0.1',False), ('0.100000000000000001',True), ('0.095',False)]:
            row = review([self.source('2026-02-01', cost)], MONTH, path)['rows'][0]
            self.assertEqual('over_budget' in row['flags'], over)
        for raw in ['{"School":-1}', '{"School":true}', '{"new":1}', '{"School":2,"school":4}']:
            path.write_text(raw)
            with self.assertRaises(ValueError):
                budgets(path)


if __name__ == '__main__':
    unittest.main()
