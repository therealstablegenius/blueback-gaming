"""Lost response after a committed practice table: retry must recover that room."""
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
import {localServer,openStore} from './local.mjs';
import {MachineCore} from './src/machine.ts';
const offline=async()=>new Response(null,{status:503});
const server=localServer(new MachineCore(openStore()),{
 assetsDir:'dist-casino',todayFetch:offline,kcFetch:offline});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
"""


def run(browser, width, mode):
    with subprocess.Popen(['node', '--input-type=module', '-e', SERVER],
                          cwd=ROOT, stdout=subprocess.PIPE, text=True) as srv:
        try:
            origin = srv.stdout.readline().strip()
            assert origin.startswith('http://127.0.0.1:')
            page = browser.new_page(viewport={'width': width, 'height': 844},
                                    has_touch=width == 390, is_mobile=width == 390,
                                    service_workers='block', reduced_motion='reduce')
            try:
                page.set_default_timeout(12000)
                page.on('dialog', lambda d: d.accept())
                posted, committed = [], []
                drop = False

                def route_request(route):
                    req = route.request
                    if not req.url.startswith(origin + '/'):
                        route.abort()
                    elif req.url == origin + '/casino/rooms' and req.method == 'POST':
                        posted.append(req.post_data_json)
                        if drop and not committed:
                            # Execute the actual local create transaction, then lose its
                            # response to the browser. No production calls are possible.
                            response = route.fetch()
                            assert response.status == 201, response.status
                            committed.append(response.json()['id'])
                            route.abort('failed')
                        else:
                            route.continue_()
                    else:
                        route.continue_()

                page.route('**/*', route_request)
                page.goto(origin + '/room?game=roulette', wait_until='domcontentloaded')

                def press(selector):
                    button = page.locator(selector)
                    (button.tap if width == 390 else button.click)()

                def created(response):
                    return (response.url == origin + '/casino/rooms'
                            and response.request.method == 'POST')

                def mine():
                    response = page.request.get(origin + '/casino/rooms')
                    assert response.ok
                    return {r['id'] for r in response.json()['rooms'] if r['mine']}

                restart = mode.startswith('restart')
                old = None
                if restart:
                    with page.expect_response(created) as first:
                        press('#solo-table')
                    old = first.value.json()['id']
                    expect(page.locator('#table-name')).to_contain_text(old[:8])
                    if mode == 'restart-completed':
                        page.get_by_role('button', name='RED', exact=True).click()
                        expect(page.locator('#table-status')).to_have_text('SESSION COMPLETE')
                    control, status = '#restart-game', '#game-status'
                else:
                    control = '#solo-table' if mode == 'solo' else '#create-table'
                    status = '#setup-message'

                drop = True
                press(control)
                expect(page.locator(control)).to_be_enabled()
                assert len(committed) == 1, 'The fault must occur after a committed create'
                expected = {committed[0]} | ({old} if old else set())
                assert mine() == expected
                # The error is visible and the previous screen remains usable.
                expect(page.locator(status)).to_be_visible()
                assert page.locator(status).inner_text()
                if restart:
                    expect(page.locator('#table-name')).to_contain_text(old[:8])
                else:
                    expect(page.locator('#room-setup')).to_be_visible()
                with page.expect_response(created) as retried:
                    press(control)
                assert retried.value.status == 201
                fresh = retried.value.json()
                expect(page.locator('#table-name')).to_contain_text(fresh['id'][:8])
                actual = mine()
                assert fresh['id'] == committed[0] and actual == expected, (
                    f'{mode}: committed {committed[0]}, retry returned {fresh["id"]}; '
                    f'expected {len(expected)} table(s), found {len(actual)}')
                assert posted[-2] == posted[-1], 'Retry must reuse the original request envelope'
                assert fresh['solo'] == (mode != 'friend')
                if restart:
                    # A deliberate later restart is a new intent, not the earlier retry.
                    with page.expect_response(created) as next_table:
                        press('#restart-game')
                    newer = next_table.value.json()['id']
                    assert newer not in expected and posted[-1]['key'] != posted[-2]['key']
                    expect(page.locator('#table-name')).to_contain_text(newer[:8])
                    assert mine() == expected | {newer}
                    fresh = next_table.value.json()
                page.reload(wait_until='domcontentloaded')
                expect(page.locator('#table-name')).to_contain_text(fresh['id'][:8])
                print(width, mode, 'lost response recovered exact table; reload retained seat', flush=True)
            finally:
                page.close()
        finally:
            srv.terminate()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        try:
            for width in (390, 1100):
                for mode in ('solo', 'friend', 'restart-active', 'restart-completed'):
                    run(browser, width, mode)
        finally:
            browser.close()
