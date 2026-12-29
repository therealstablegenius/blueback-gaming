"""Run the existing room assertions with a separate disposable server per case."""
from contextlib import contextmanager
import json
import re
import subprocess
import sys
from pathlib import Path

from check_ten_room_fixture import GAMES, SERVER, ROOT, OUT, room_case, loss_retry, multiplayer
from playwright.sync_api import sync_playwright


@contextmanager
def disposable_origin():
    with subprocess.Popen(
        ['node', '--input-type=module', '-e', SERVER],
        cwd=ROOT,
        stdout=subprocess.PIPE,
        text=True,
    ) as server:
        try:
            origin = server.stdout.readline().strip()
            if not re.fullmatch(r'http://127\.0\.0\.1:\d+', origin):
                raise RuntimeError('Expected disposable loopback server')
            yield origin
        finally:
            server.terminate()


def run(mode):
    if mode == 'recovery':
        cases = [('lost-committed-response', loss_retry), ('two-player-reconnect', multiplayer)]
    else:
        mobile = mode == 'mobile'
        cases = [(game, lambda browser, origin, game=game: room_case(
            browser, origin, game, mobile)) for game in GAMES]
    results = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            for name, check in cases:
                try:
                    with disposable_origin() as origin:
                        evidence = check(browser, origin)
                    result = {'case': name, 'passed': True, 'evidence': evidence}
                except Exception as error:
                    result = {'case': name, 'passed': False, 'error': str(error)}
                print('ISOLATED_CASE', json.dumps(result), flush=True)
                results.append(result)
        finally:
            browser.close()
    report = {'mode': mode, 'passed': sum(row['passed'] for row in results), 'cases': results}
    (OUT / 'isolated-room-summary.json').write_text(json.dumps(report, indent=2))
    print('ISOLATED_SUMMARY', mode, report['passed'], len(cases), flush=True)
    return 0 if report['passed'] == len(cases) else 1


if __name__ == '__main__':
    if len(sys.argv) != 2 or sys.argv[1] not in ('desktop', 'mobile', 'recovery'):
        raise SystemExit('Expected desktop, mobile or recovery')
    raise SystemExit(run(sys.argv[1]))
