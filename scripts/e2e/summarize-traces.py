#!/usr/bin/env python3
"""Publish a tiny allowlisted trace summary, never trace bodies, headers or credentials."""
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit
from zipfile import ZipFile

PATHS = {'/prijava', '/admin', '/admin/postavke', '/admin/korisnici', '/admin/komunikacije', '/admin/vijesti', '/admin/live', '/api/auth/login', '/api/auth/me', '/api/backend/auth/me'}
LABELS = ('Nemate dozvolu za ovu stranicu', 'Pristup nije dozvoljen', 'Pristup privremeno blokiran')


def summarize(path):
    network, frames = [], []
    with ZipFile(path) as archive:
        for name in archive.namelist():
            if not (name.endswith('.trace') or name.endswith('.network')):
                continue
            for line in archive.read(name).splitlines():
                try:
                    event = json.loads(line)
                except (json.JSONDecodeError, UnicodeDecodeError):
                    continue
                snapshot = event.get('snapshot') or {}
                if event.get('type') == 'resource-snapshot':
                    request = snapshot.get('request') or {}
                    request_path = urlsplit(request.get('url', '')).path
                    if request_path in PATHS:
                        network.append({'path': request_path, 'method': request.get('method'), 'status': (snapshot.get('response') or {}).get('status'), 'ms': snapshot.get('time')})
                elif event.get('type') == 'frame-snapshot':
                    frame_path = urlsplit(snapshot.get('url', '')).path
                    if frame_path in PATHS:
                        html = json.dumps(snapshot.get('html', ''), ensure_ascii=False)
                        visible_labels = [label for label in LABELS if label in html]
                        if visible_labels:
                            frames.append({'path': frame_path, 'labelsPresentInSnapshot': visible_labels})
    return {'network': network[-24:], 'snapshots': frames[-8:]}


def main():
    # Only isolated test artifacts, never arbitrary workspace paths or file contents.
    traces = sorted(Path('frontend-next/test-results').glob('**/trace.zip'))
    print(f'Isolated Playwright trace files: {len(traces)}')
    for i, path in enumerate(traces[:9], 1):
        summary = json.dumps(summarize(path), ensure_ascii=True, separators=(',', ':'))
        safe_name = path.parent.name[:120].replace('%', '').replace(':', '')
        message = json.dumps({'test': safe_name, 'trace': summary[:3000]}, separators=(',', ':'))
        print(f'::notice title=E2E-TRACE-{i}::{message}')


if __name__ == '__main__':
    main()
