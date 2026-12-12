"""Check deployed bytes against the reviewed release manifest. No site mutations."""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import time
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', required=True)
    args = parser.parse_args()
    base = args.url
    parsed = urlsplit(base)
    if parsed.scheme != 'https' or not parsed.netloc or parsed.query or parsed.fragment or not base.endswith('/'):
        raise SystemExit('A public HTTPS site base ending in / is required.')
    manifest = json.loads((Path(__file__).resolve().parents[1] / 'release-manifest.json').read_text())
    entries = manifest['files']

    def verify(entry):
        relative = entry['path']
        url = base + quote(relative, safe='/')
        failure = None
        for attempt in range(4):
            try:
                request = Request(url, headers={'Cache-Control': 'no-cache', 'User-Agent': 'karada-release-verifier'})
                with urlopen(request, timeout=20) as response:
                    body = response.read()
                    if response.status != 200 or urlsplit(response.url).netloc != parsed.netloc:
                        raise ValueError('Unexpected HTTP status or redirect')
                if len(body) != entry['bytes'] or hashlib.sha256(body).hexdigest() != entry['sha256']:
                    raise ValueError('Published bytes do not match the release')
                return relative
            except Exception as error:
                failure = error
                if attempt < 3:
                    time.sleep(5)
        raise RuntimeError(f'{relative}: {failure}')

    with ThreadPoolExecutor(max_workers=6) as executor:
        verified = list(executor.map(verify, entries))
    print(json.dumps({'version': manifest['version'], 'url': base, 'verifiedFiles': len(verified), 'status': 'passed'}))


if __name__ == '__main__':
    main()
