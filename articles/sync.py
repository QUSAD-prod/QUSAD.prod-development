"""Import public RSS 2.0, Atom or JSON Feed metadata. Never fetch linked articles."""
from __future__ import annotations

import argparse
import http.client
import json
import re
import ssl
import sys
import tempfile
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit
from xml.etree import ElementTree as ET

BASE = Path(__file__).resolve().parent
DEST = BASE.parent / 'src' / 'data' / 'articles-feed.json'
LIMIT = 3 * 1024 * 1024
PER_SOURCE = 5


def https_url(value):
    if not isinstance(value, str) or re.search(r'[\s\\\x00-\x1f]', value):
        raise ValueError('invalid URL')
    url = urlsplit(value)
    if (url.scheme != 'https' or not url.hostname or url.username is not None
            or url.port not in (443, None) or not re.fullmatch(r'[a-z0-9.-]+', url.hostname)):
        raise ValueError('expected a public https:// domain without credentials')
    return url


def download(url):
    # Only the maintainer's versioned sources.json provides network destinations.
    # No redirect following, cookies, browser credentials or arbitrary URL input.
    if not re.fullmatch(r'[a-z0-9.-]+\.[a-z]{2,}', url.hostname) or url.hostname.endswith(('.local', '.internal', '.localhost')):
        raise ValueError('invalid feed host')
    ctx = ssl.create_default_context()
    if sys.platform == 'darwin' and Path('/etc/ssl/cert.pem').is_file():
        ctx.load_verify_locations('/etc/ssl/cert.pem')
    conn = http.client.HTTPSConnection(url.hostname, timeout=10, context=ctx)
    try:
        conn.request('GET', urlunsplit(('', '', url.path or '/', url.query, '')),
                     headers={'User-Agent': 'QUSAD-articles/1.0', 'Accept-Encoding': 'identity'})
        response = conn.getresponse()
        if response.status != 200:
            raise ValueError(f'HTTP {response.status}; use the final HTTPS URL')
        return response.read(LIMIT + 1)
    finally:
        conn.close()


def field(node, key):
    child = node.find('{*}' + key)
    return ''.join(child.itertext()).strip() if child is not None else ''


def entries(raw):
    if len(raw) > LIMIT:
        raise ValueError('feed exceeds 3 MiB')
    text = raw.decode('utf-8-sig')
    if text.lstrip().startswith('{'):
        for item in json.loads(text)['items']:
            yield item.get('title'), item.get('url'), item.get('date_published')
        return
    if '\0' in text or re.search(r'<!\s*(?:DOCTYPE|ENTITY)\b', text, re.I):
        raise ValueError('DTD and entities are not supported')
    root = ET.fromstring(text)
    if root.tag.rsplit('}', 1)[-1] == 'feed':
        for item in root.findall('{*}entry'):
            href = next((link.get('href') for link in item.findall('{*}link')
                         if link.get('rel', 'alternate') == 'alternate' and link.get('href')), '')
            yield field(item, 'title'), href, field(item, 'published') or field(item, 'updated')
    else:
        for item in root.findall('{*}channel/{*}item'):
            yield field(item, 'title'), field(item, 'link'), field(item, 'pubDate') or field(item, 'date')


def iso_date(value):
    if not isinstance(value, str) or not value:
        return None
    try:
        try:
            date = datetime.fromisoformat(value.replace('Z', '+00:00'))
        except ValueError:
            date = parsedate_to_datetime(value)
        if date.tzinfo is None:
            date = date.replace(tzinfo=timezone.utc)
        return date.astimezone(timezone.utc).isoformat(timespec='seconds')
    except (ValueError, TypeError, OverflowError):
        return None


def parse(raw, source):
    feed = https_url(source['url'])
    records = {}
    for title, link, published in entries(raw):
        if not isinstance(title, str) or not isinstance(link, str) or not link.strip():
            continue
        title = ' '.join(title.split())
        if not title or len(title) > 280:
            continue
        try:
            url = https_url(urljoin(feed.geturl(), link))
        except ValueError:
            continue
        if url.hostname != feed.hostname:
            continue
        key = url._replace(fragment='').geturl()
        records.setdefault(key, dict(title=title, url=url.geturl(), source=source['name'],
                                     published=iso_date(published)))
    if not records:
        raise ValueError('no eligible entries')
    return sorted(records.values(), key=lambda row: row['published'] or '', reverse=True)[:PER_SOURCE]


def sync(sources, previous, fetch=download):
    merged, errors = {}, []
    for source in sources:
        name = source['name']
        try:
            rows = parse(fetch(https_url(source['url'])), source)
        except (ValueError, KeyError, TypeError, OSError, ET.ParseError, http.client.HTTPException) as exc:
            errors.append(f'{name}: {exc}')
            rows = [r for r in previous if r['source'] == name and
                    urlsplit(r['url']).hostname == urlsplit(source['url']).hostname]
        for row in rows:
            merged.setdefault(row['url'].split('#')[0], row)
    if not sources or len(errors) == len(sources):
        raise ValueError('no feed updated; leaving snapshot intact. ' + '; '.join(errors))
    rows = sorted(merged.values(), key=lambda row: row['published'] or '', reverse=True)
    return rows, errors


def main():
    args = argparse.ArgumentParser(description=__doc__)
    mode = args.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true', help='fetch and validate without writing')
    mode.add_argument('--demo', action='store_true', help='reset to curated examples; no network')
    options = args.parse_args()
    snapshot = {'updatedAt': None, 'items': []}
    if not options.demo:
        sources = json.loads((BASE / 'sources.json').read_text(encoding='utf-8'))
        previous = json.loads(DEST.read_text(encoding='utf-8'))['items'] if DEST.is_file() else []
        items, warnings = sync(sources, previous)
        for warning in warnings:
            print(warning, file=sys.stderr)
        snapshot = {'updatedAt': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'items': items}
        for source in sources:
            print(source['name'], sum(r['source'] == source['name'] for r in items))
        if options.check:
            return 1 if warnings else 0
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=DEST.parent, delete=False) as out:
        json.dump(snapshot, out, ensure_ascii=False, indent=2)
        out.write('\n')
    Path(out.name).replace(DEST)
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError, TypeError) as error:
        sys.exit(str(error))
