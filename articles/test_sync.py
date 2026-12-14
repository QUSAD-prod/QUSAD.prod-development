"""Offline fixtures for npm run articles:test."""
import unittest
from sync import LIMIT, parse, sync


SOURCE = {'name': 'journal', 'url': 'https://journal.example/rss'}
RSS = b"""<rss><channel>
<item><title>Old</title><link>https://journal.example/old</link></item>
<item><title>New</title><link>/new</link><pubDate>Wed, 11 Nov 2026 10:00:00 +0300</pubDate></item>
<item><title>New again</title><link>/new#more</link></item>
<item><title>Off-site</title><link>https://other.example/</link></item>
<item><title>Script</title><link>javascript:alert(1)</link></item>
<item><title>Tracking</title><link>https://bad@journal.example/new</link></item>
</channel></rss>"""


class FeedTest(unittest.TestCase):
    def test_rss_links_dates_order_and_duplicates(self):
        items = parse(RSS, SOURCE)
        self.assertEqual([r['title'] for r in items], ['New', 'Old'])
        self.assertEqual(items[0]['url'], 'https://journal.example/new')
        self.assertEqual(items[0]['published'], '2026-11-11T07:00:00+00:00')
        self.assertIsNone(items[1]['published'])

    def test_atom_alternate(self):
        data = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry>
          <title>One &amp; two</title><link rel="self" href="/self"/>
          <link rel="alternate" href="/post"/><updated>2025-01-01T10:00:00Z</updated>
          <content>Never import this</content></entry></feed>"""
        self.assertEqual(parse(data, SOURCE), [dict(
            title='One & two', url='https://journal.example/post',
            source='journal', published='2025-01-01T10:00:00+00:00')])

    def test_json_feed(self):
        raw = b'{"items":[{"url":"/x", "title":"One", "date_published":"not a date"}]}'
        self.assertIsNone(parse(raw, SOURCE)[0]['published'])

    def test_unsafe_feeds(self):
        for body in [b'<!DOCTYPE foo><rss/>', b' ' * (LIMIT + 1), b'<rss/>']:
            with self.assertRaises(ValueError):
                parse(body, SOURCE)

    def test_partial_failure_retains_source(self):
        extra = {'name': 'older', 'url': 'https://older.example/feed'}
        cache = dict(title='Saved', url='https://older.example/a', source='older', published=None)
        result, warnings = sync([SOURCE, extra], [cache], lambda url: RSS if url.hostname == 'journal.example' else b'<bad/>')
        self.assertIn(cache, result)
        self.assertEqual(len(result), 3)
        self.assertEqual(len(warnings), 1)

    def test_total_failure_does_not_replace_snapshot(self):
        with self.assertRaises(ValueError):
            sync([SOURCE], [], lambda _: b'<bad/>')
