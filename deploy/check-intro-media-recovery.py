"""Exercise the built HRM intros on loopback with the media response intercepted."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

DIST = Path(__file__).resolve().parents[1] / "dist-casino"
MEDIA = "/media/blueback-opening.mp4"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            # Skip and test teardown cancel the browser's in-flight media read.
            pass


def check(browser, origin, mobile, floor, missing):
    context = browser.new_context(
        viewport={"width": 390, "height": 844} if mobile else {"width": 1100, "height": 720},
        is_mobile=mobile, has_touch=mobile, service_workers="block",
    )
    page = context.new_page()
    errors, intercepted = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    context.route_web_socket("**/*", lambda socket: socket.close())

    def route(route):
        request = route.request
        if request.method != "GET" or not request.url.startswith(origin + "/"):
            route.abort()
        elif missing and urlsplit(request.url).path == MEDIA:
            intercepted.append(request.url)
            route.fulfill(status=404, body="Missing fixture media")
        else:
            route.continue_()

    context.route("**/*", route)
    try:
        page.goto(origin + ("/casino-floor/" if floor else "/"), wait_until="domcontentloaded")
        opening = page.locator("#opening")
        if missing:
            page.wait_for_function(
                "id => { const v = document.getElementById(id); return v?.error || v?.networkState === HTMLMediaElement.NETWORK_NO_SOURCE; }",
                arg="openingVideo" if floor else "opening-video", timeout=6000,
            )
            assert intercepted, "The expected media request was not intercepted"
        else:
            expect(opening).to_be_visible()
            skip = page.locator("#openingSkip" if floor else "#opening-skip")
            (skip.tap if mobile else skip.click)()
        expect(opening).to_be_hidden(timeout=2500)
        if floor:
            expect(page.locator("body")).to_have_attribute("data-view", "hallway")
        else:
            expect(page.locator("#hero h1")).to_contain_text("777")
            if missing:
                initial_requests = len(intercepted)
                replay = page.locator("#hrm-preview")
                (replay.tap if mobile else replay.click)()
                expect(opening).to_be_hidden(timeout=2500)
                expect(replay).to_be_focused()
                assert len(intercepted) > initial_requests, "Replay did not retry the failed source"
        assert not errors, errors
    finally:
        context.close()


def main():
    assert (DIST / "casino-floor/index.html").is_file(), "Build the casino first"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=DIST)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}"
        failures = []
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(
                    executable_path=os.environ.get("CHROMIUM_PATH"),
                    args=["--mute-audio", "--disable-dev-shm-usage"],
                )
                for mobile in (False, True):
                    for floor in (False, True):
                        for missing in (True, False):
                            label = f"{'touch' if mobile else 'desktop'} {'floor' if floor else 'lobby'} {'404' if missing else 'skip'}"
                            try:
                                check(browser, origin, mobile, floor, missing)
                                print(label, "PASS", flush=True)
                            except Exception as error:
                                failures.append(label)
                                print(label, "FAIL", str(error).splitlines()[0], flush=True)
                browser.close()
        finally:
            server.shutdown()
    if failures:
        raise SystemExit("Failed cases: " + ", ".join(failures))


if __name__ == "__main__":
    main()
