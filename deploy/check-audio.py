"""Exercise the built casino locally with a temporary demo database and real Web Audio."""
import os
import re
from pathlib import Path
import subprocess
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
import {localServer,openStore} from './local.mjs';
import {MachineCore} from './src/machine.ts';
const server=localServer(new MachineCore(openStore()),{assetsDir:'dist-casino'});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port));
"""
# Observe the final connection to the browser destination, including detached buses.
PROBE = """
window.peak = 0;
const connect = AudioNode.prototype.connect;
AudioNode.prototype.connect = function(target, ...args) {
  if (target !== this.context.destination) return connect.call(this, target, ...args);
  const meter = this.context.createAnalyser();
  connect.call(this, meter);
  connect.call(meter, target);
  const data = new Float32Array(meter.fftSize);
  setInterval(() => {
    meter.getFloatTimeDomainData(data);
    for (const value of data) window.peak = Math.max(window.peak, Math.abs(value));
  }, 12);
  return target;
};
"""


def check_result_replay(browser, origin):
    # Only use the temporary loopback demo. Alter the second response in this page.
    if not origin.startswith("http://127.0.0.1:"):
        raise RuntimeError("Local preview required")
    page = browser.new_page(has_touch=True, service_workers="block", reduced_motion="reduce")
    page.set_default_timeout(15000)
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
    outcomes = []
    clips = {origin + "/voice/" + name + ".mp3" for name in ("win", "push", "partial", "loss")}
    page.on("request", lambda request: outcomes.append(request.url) if request.url in clips else None)
    page.goto(origin + "/cabinet?mode=classic")
    spin = page.locator("#spin-button")
    with page.expect_request(lambda request: request.url in clips):
        spin.tap()
    expect(page.locator("#proof-status")).to_contain_text("Verified")
    outcomes.clear()

    def mismatch(route):
        response = route.fetch()
        data = response.json()
        data["proof"]["nonce"] = -1
        route.fulfill(response=response, json=data)

    page.route(origin + "/spin", mismatch, times=1)
    spin.tap()
    expect(page.locator("#proof-status")).to_contain_text("Proof mismatch")
    for selector in ("#voice", "#cab-host"):
        button = page.locator(selector)
        button.tap()
        expect(button).to_have_attribute("aria-pressed", "false")
        button.tap()
        expect(button).to_have_attribute("aria-pressed", "true")
    page.wait_for_timeout(400)
    if outcomes:
        raise RuntimeError(f"Result narration after rejected receipt: {outcomes}")
    page.close()
    print("Classic 777 · verified result, no stale replay after proof mismatch")


def check_machine_switch(browser, origin):
    if not origin.startswith("http://127.0.0.1:"):
        raise RuntimeError("Local preview required")
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, service_workers="block", reduced_motion="reduce")
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
    page.goto(origin + "/cabinet?mode=classic")
    expect(page.locator("#spin-status")).to_contain_text("Ready.")
    switch = page.get_by_label("Switch machine")
    for game, award, caption, payout, matches in [
        ("classic", "10×", "3 BONUS 7s · 250× + POOL", "250×", "3 of a kind"),
        ("single", "400×", "5 WILDS PER LINE", "35 / 120 / 400×", "3 / 4 / 5 matches"),
        ("five", "400×", "5 WILDS PER LINE", "35 / 120 / 400×", "3 / 4 / 5 matches"),
        ("royale", "500×", "3 WILDS PER LINE", "500×", "3 of a kind"),
        ("classic", "10×", "3 BONUS 7s · 250× + POOL", "250×", "3 of a kind"),
    ]:
        switch.select_option(game)
        expect(page.locator("#game-select")).to_have_value(game)
        expect(page.locator("#bonus-display")).to_have_text(award)
        expect(page.locator("#bonus-caption")).to_have_text(caption)
        expect(page.locator("#paytable-grid > div").first.locator("b")).to_have_text(payout)
        expect(page.locator("#paytable-grid > div").first.locator("small")).to_have_text(matches)
        expect(page.locator("#receipt-kind")).to_have_text("No spin recorded")
    page.close()
    print("Cabinet · all four machine selections show matching banner and paytable")


def check_floor_replay(browser, origin):
    """Use only the disposable browser floor and its real settlement gate."""
    if not origin.startswith("http://127.0.0.1:"):
        raise RuntimeError("Local preview required")
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, service_workers="block", reduced_motion="reduce")
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
    page.goto(origin + "/casino-floor/#/floor", wait_until="domcontentloaded")
    # This room embeds the clips. Observe requests to the actual local bank.
    page.evaluate("""() => {
        window.resultClips = [];
        window.BluebackClips = new Proxy(window.BluebackClips, {
            get(bank, key) {
                if (['win','push','partial','loss'].includes(key)) resultClips.push(key);
                return bank[key];
            }
        });
    }""")

    def settled():
        page.evaluate("window.resultClips = []")
        page.tap("#spinBtn")
        expect(page.locator("#proofSettle")).to_contain_text("paid")
        page.wait_for_function("resultClips.length === 1")
        page.evaluate("window.resultClips = []")

    def replay_check(label):
        for selector in ("#soundBtn", "#orioleVoice"):
            page.tap(selector)
            page.tap(selector)
            expect(page.locator(selector)).to_have_attribute("aria-pressed", "true")
        clips = page.evaluate("resultClips")
        if clips:
            raise RuntimeError(f"Stale floor result after {label}: {clips}")

    settled()
    page.tap("#leaveBtn")
    page.tap("#newSessionBtn")
    expect(page.locator("#receipt-kind")).to_have_text("No spin recorded")
    replay_check("session reset")
    settled()
    # Give the original verifier an impossible claim. Never override its decision.
    page.evaluate("""() => {
        const proto = Axiom0Floor.CasinoFloor.prototype;
        const settle = proto.revealAndSettle;
        proto.revealAndSettle = function(id) { return settle.call(this, id, {payout: -1}); };
    }""")
    page.tap("#spinBtn")
    expect(page.locator("#proofSettle")).to_contain_text("REFUSED")
    replay_check("refusal")
    page.close()
    print("Oriole Classic · settled narration, no stale replay after reset or refusal")


def check_welcome_signal(browser, origin):
    """The ready chime cannot establish that the welcome recording played."""
    if not origin.startswith("http://127.0.0.1:"):
        raise RuntimeError("Local preview required")
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, service_workers="block", reduced_motion="reduce")
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
    page.add_init_script("localStorage.setItem('blueback-sound-v1', 'off'); speechSynthesis.getVoices=()=>[];")
    page.goto(origin + "/verify-audio.html")
    page.wait_for_selector('#summary[data-ok="true"]')
    path = origin + "/voice/welcome.mp3"
    # The integrity check has already succeeded; simulate a later clip outage.
    page.route(path, lambda r: r.abort())
    page.locator("#master").tap()
    with page.expect_request(path):
        page.locator("#hear").tap()
    expect(page.locator("#signal")).to_contain_text("No recorded welcome signal detected", timeout=10000)
    page.unroute(path)
    page.locator("#hear").tap()
    expect(page.locator("#signal")).to_contain_text("Welcome signal detected", timeout=10000)
    page.close()
    print("Audio diagnostic · blocked clip rejects ready chime, restored recording detected")


def check_radio_master(browser, origin):
    """The station's independent mixer must obey the casino's saved master mute."""
    if not origin.startswith("http://127.0.0.1:"):
        raise RuntimeError("Local preview required")
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, service_workers="block", reduced_motion="reduce")
    page.route("**/*", lambda route: route.continue_()
               if route.request.url.startswith(origin + "/") else route.abort())
    page.add_init_script(PROBE)
    page.add_init_script("""
        if (!sessionStorage.getItem('test-radio-initialized')) {
            localStorage.setItem('blueback-sound-v1', 'off');
            localStorage.setItem('blueback-host-v1', 'off');
            localStorage.setItem('bb-sexchun8-v1', JSON.stringify({on:true}));
            sessionStorage.setItem('test-radio-initialized', '1');
        }
    """)
    try:
        page.goto(origin + "/casino-floor/#/studio", wait_until="domcontentloaded")
        station = page.locator("#sx8-boombox")
        music = page.get_by_role("button", name="Open music controls")
        switch = page.get_by_role("switch", name="Radio", exact=True)
        pad = page.locator("#pads button").first
        master = page.locator("#studioSoundBtn")
        expect(station).to_have_class(re.compile(r"\bsx8-fold\b"))
        expect(switch).to_be_hidden()
        expect(station.locator("iframe")).to_have_count(0)
        expect(music).to_be_visible()

        def assert_silent():
            expect(station).not_to_have_class(re.compile(r"\bon\b"))
            assert page.evaluate("!BBStation.live && !BBStation.wave.on && !BBStation.voice"), "Radio stayed active"
            # Clear the analyser window from before the mute gesture.
            page.wait_for_timeout(180)
            page.evaluate("window.peak=0")
            page.wait_for_timeout(450)
            assert page.evaluate("window.peak") < .0001, "Radio bypassed master mute"

        pad.tap()
        assert_silent()
        music.tap()
        expect(switch).to_have_attribute("aria-checked", "true")
        assert_silent()
        master.tap()
        expect(master).to_have_attribute("aria-pressed", "true")
        expect(station).to_have_class(re.compile(r"\bon\b"))
        assert page.evaluate("BBStation.live && BBStation.wave.on"), "Station did not resume"
        master.tap()
        expect(master).to_have_attribute("aria-pressed", "false")
        assert_silent()
        expect(switch).to_have_attribute("aria-checked", "true")
        page.reload(wait_until="domcontentloaded")
        expect(station).not_to_have_class(re.compile(r"\bsx8-fold\b"))
        expect(switch).to_have_attribute("aria-checked", "true")
        page.get_by_role("button", name="Close music controls").first.tap()
        expect(station).to_have_class(re.compile(r"\bsx8-fold\b"))
        expect(switch).to_be_hidden()
        pad.tap()
        assert_silent()
        music.tap()
        expect(switch).to_have_attribute("aria-checked", "true")
    finally:
        page.close()
    print("Studio radio · first tap respects saved mute; restore, re-mute and reload passed")


def check_table_radio_layout(browser, origin):
    # Block the third-party stream while exercising the real Music dock and
    # table hit targets, with the clock inside a song slot.
    if not origin.startswith("http://127.0.0.1:"):
        raise RuntimeError("Local preview required")
    for w, h, mobile in [(320, 640, True), (390, 844, True),
                         (568, 320, True), (1280, 800, False)]:
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=mobile,
                                is_mobile=mobile, service_workers="block",
                                reduced_motion="reduce")
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
        page.add_init_script("""const realNow = Date.now.bind(Date), started = realNow();
            const song = Math.floor(started / 240000) * 240000 + 60000;
            Date.now = () => song + realNow() - started;
            localStorage.setItem('bb-sexchun8-v1', JSON.stringify({on:true}));""")
        page.set_default_timeout(10000)

        def activate(control, trial=False):
            if mobile:
                control.tap(trial=trial)
            else:
                control.click(trial=trial)

        try:
            page.goto(origin + "/room?game=poker", wait_until="domcontentloaded")
            activate(page.locator("#solo-table"))
            expect(page.locator("#room-play")).to_be_visible()
            dock = page.locator("#sx8-boombox")
            music = page.locator(".sx8-anchor")
            expect(dock).to_have_class(re.compile(r"\bsx8-fold\b"))
            expect(page.get_by_role("switch", name="Radio", exact=True)).to_be_hidden()
            # The folded station keeps its current player. Network requests are blocked above.
            expect(dock.locator("iframe")).to_have_count(1)
            action = page.locator("#game-controls").get_by_role("button", name="Stand pat")
            expect(action).to_be_enabled()
            # Focus is automatic for an active table. Both layouts must be usable.
            activate(action, trial=True)
            activate(page.locator("#focus"))
            activate(action, trial=True)
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            # Confirm the actual action enters the normal disposable game pipeline.
            with page.expect_response(lambda r: "/action" in r.url and r.request.method == "POST") as response:
                activate(action)
            assert response.value.ok
            # Preserve the radio's power and volume controls in the dock.
            activate(music)
            expect(dock.locator("iframe")).to_be_visible()
            switch = page.get_by_role("switch", name="Radio", exact=True)
            activate(switch)
            expect(switch).to_have_attribute("aria-checked", "false")
            activate(switch)
            expect(switch).to_have_attribute("aria-checked", "true")
            expect(page.get_by_role("slider", name="Radio volume")).to_be_enabled()
            activate(music)
            expect(dock).to_have_class(re.compile(r"\bsx8-fold\b"))
            expect(dock.locator("iframe")).to_have_count(1)
        finally:
            page.close()
        print(f"{w}x{h} · radio on, table action reachable in focus and restore")


def check(browser, origin):
    check_radio_master(browser, origin)
    check_table_radio_layout(browser, origin)
    check_welcome_signal(browser, origin)
    check_machine_switch(browser, origin)
    check_result_replay(browser, origin)
    check_floor_replay(browser, origin)
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, service_workers="block")
    page.set_default_timeout(12000)
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
    page.add_init_script(PROBE)
    # The station has its own regression above. Measure only ELI and the master mixer here.
    page.add_init_script("localStorage.setItem('bb-sexchun8-v1', JSON.stringify({on:false}))")
    page.goto(origin + "/casino-floor/#/studio", wait_until="domcontentloaded")

    def measure(selector, delay=300, silence=False):
        page.evaluate("window.peak=0")
        page.locator(selector).tap()
        if silence:
            page.wait_for_timeout(160)
            page.evaluate("window.peak=0")
        page.wait_for_timeout(delay)
        peak = page.evaluate("window.peak")
        print(selector, round(peak, 5))
        if (silence and peak > 0.0001) or (not silence and peak < 0.001):
            raise RuntimeError(f"Unexpected peak {peak} for {selector}")

    if page.inner_text("#studioSoundBtn") != "Enable sound":
        raise RuntimeError("Sound reported active before the first tap")
    measure("#studioSoundBtn", 650)
    # Disable narration and allow prior audio to finish before isolating each pad.
    page.tap("#studioMenu")
    page.tap("#floorVoice")
    page.tap("#studioMenu")
    if page.is_visible("#roomMenu"):
        raise RuntimeError("Menu did not collapse")
    page.wait_for_timeout(500)
    for index in range(1, 17):
        measure(f"#pads button:nth-child({index})", 450)
    measure("#studioPlayBtn", 700)
    measure("#studioMenu", 700)
    measure("#studioMenu", 700)
    measure("#studioSoundBtn", 700, silence=True)
    page.goto(origin + "/verify-audio.html")
    page.wait_for_selector('#summary[data-ok="true"]')
    print(page.inner_text("#summary"))
    if page.get_attribute("#host", "aria-pressed") != "false":
        raise RuntimeError("Narration preference changed")
    measure("#master")
    if page.inner_text("#host") != "Voice off":
        raise RuntimeError("Voice preference was lost on navigation")
    page.tap("#host")
    measure("#hear", 900)
    page.get_by_text("Welcome signal detected", exact=False).wait_for()
    print(page.inner_text("#signal"))
    measure("#host", 500, silence=True)
    # Count requests as well as output. A second greeting cancels the first.
    page.tap("#host")
    page.goto(origin + "/casino-floor/#/dominoes", wait_until="domcontentloaded")
    page.evaluate("""() => {
        window.greetings = [];
        const speak = BBAudio.speak;
        BBAudio.speak = (line, id) => {
            window.greetings.push(id);
            return speak(line, id);
        };
        window.addEventListener('blueback-room', () => { window.routed = true }, {once: true});
    }""")
    page.tap('#roomMenu [data-room="studio"]')
    page.wait_for_function("window.routed && location.hash === '#/studio'")
    greetings = page.evaluate("window.greetings")
    if greetings != ["studio"]:
        raise RuntimeError(f"Expected a single Studio greeting, got {greetings}")
    print("Room tab · one Studio greeting")
    # Every hallway entrance must accept taps.
    page.goto(origin + "/casino-floor/#/hallway", wait_until="domcontentloaded")
    doors = page.locator(".fp-door")
    doors.first.wait_for()
    if doors.count() < 10:
        raise RuntimeError("Missing hallway entrances")
    for width, height in [(320, 640), (568, 320), (390, 844)]:
        page.set_viewport_size({"width": width, "height": height})
        for door in doors.all():
            door.tap(trial=True, timeout=4000)
        print(f"{width}x{height} · {doors.count()} hallway tap targets clear")
    # Keep running the independent TV and walk checks after a lobby failure.
    # Resize checks use CSS-coordinate hit testing. Actual taps run in fresh
    # device contexts so a previous viewport cannot retain a different zoom.
    lobby_errors = []

    def check_lobby_targets(lobby, width, height, label, *, touch):
        right = lobby.locator(".club-nav a, .club-nav button").evaluate_all(
            "els => Math.max(...els.map(el => el.getBoundingClientRect().right))"
        )
        if right > width + 1:
            lobby_errors.append(f"{label} {width}x{height} header reaches {right:.1f}px")
        selectors = ("#lobby-sound", "#lobby-host", "#signin",
                     '.club-nav nav a[href="/mandingo-wave-radio"]')
        for selector in selectors:
            box = lobby.locator(selector)
            try:
                if touch:
                    box.tap(trial=True, timeout=4000)
                assert box.evaluate("""(el, w) => {
                    const r = el.getBoundingClientRect();
                    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
                    return r.left >= 0 && r.right <= w + 1 && (hit === el || el.contains(hit));
                }""", width)
            except (AssertionError, PlaywrightTimeoutError):
                evidence = box.evaluate("""el => {
                    const r = el.getBoundingClientRect();
                    const point = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
                    return { rect: r.toJSON(), centerOwner: point?.closest('button,a')?.outerHTML.slice(0, 220),
                             innerWidth, clientWidth: document.documentElement.clientWidth,
                             scrollWidth: document.documentElement.scrollWidth, scrollX, scrollY,
                             visualViewport: { width: visualViewport.width, height: visualViewport.height,
                                               scale: visualViewport.scale },
                             tablet: matchMedia('(max-width: 1100px)').matches };
                }""")
                lobby_errors.append(f"{label} {width}x{height} {selector}: {evidence}")
        if not any(entry.startswith(f"{label} {width}x{height} ") for entry in lobby_errors):
            print(f"{label} {width}x{height} · lobby audio and sign-in controls fit", flush=True)

    lobby_sizes = [(320, 640), (821, 600), (844, 390), (960, 540), (1101, 768), (1180, 768), (1280, 800)]
    page.emulate_media(reduced_motion="reduce")
    page.goto(origin + "/")
    for width, height in lobby_sizes:
        page.set_viewport_size({"width": width, "height": height})
        check_lobby_targets(page, width, height, "resize-layout", touch=False)

    for width, height in lobby_sizes:
        touch_page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True,
                                      is_mobile=True, service_workers="block", reduced_motion="reduce")
        try:
            touch_page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/") else r.abort())
            touch_page.goto(origin + "/")
            check_lobby_targets(touch_page, width, height, "fresh-touch", touch=True)
        finally:
            touch_page.close()
    for entry in lobby_errors:
        print("Lobby hit target failure · " + entry, flush=True)
    # Exercise the rotation with a simulated end event. All provider requests are blocked.
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(origin + "/casino-floor/#/tv", wait_until="domcontentloaded")
    frame = page.locator("#tvFrame")
    page.tap("#tvSoundBtn")
    page.tap("#tvChDown")
    # Main can gain new verified YouTube items without changing the contract:
    # simulated endings must eventually reach a Granicus item in the rotation.
    clip = None
    for _ in range(10):
        page.evaluate("""() => window.dispatchEvent(new MessageEvent('message', {
            origin: 'https://www.youtube-nocookie.com',
            source: document.getElementById('tvFrame').contentWindow,
            data: {event: 'onStateChange', info: 0}
        }))""")
        clip = frame.get_attribute("src")
        if clip and "kansascity.granicus.com/player/clip/" in clip:
            break
    else:
        raise RuntimeError("Main rotation did not reach a Granicus clip")
    page.tap(".tv-exit")
    page.wait_for_selector('body[data-view="hallway"]')
    if frame.get_attribute("src") is not None:
        raise RuntimeError("Rotating TV clip still loaded after leaving the lounge")
    page.tap('.fp-door[href="#/tv"]')
    page.tap("#tvSoundBtn")
    if frame.get_attribute("src") != clip:
        raise RuntimeError("TV sound did not restore the selected clip")
    page.tap("#tvMuteBtn")
    if frame.get_attribute("src") is not None:
        raise RuntimeError("Rotating TV clip still loaded after TV mute")
    page.tap(".tv-exit")
    page.tap("#hallSound")
    page.tap('.fp-door[href="#/tv"]')
    page.tap("#tvGuideBtn")
    page.locator(".tv-chan").filter(has_text="14624").tap()
    if page.evaluate("BBAudio.enabled") or frame.get_attribute("src") is not None:
        raise RuntimeError("Tuning Granicus bypassed master mute")
    print("TV · rotation exit, sound restore, TV mute and muted channel selection")
    # The walk has a separate Three.js audio graph. Test without an external stream.
    page.set_default_timeout(45000)
    # Keep the hallway welcome clip out of the exit signal measurement.
    page.evaluate("localStorage.setItem('blueback-host-v1', 'off')")
    page.goto(origin + "/casino-floor/?quality=low#/walk", wait_until="domcontentloaded")
    page.wait_for_function("!!window.Axiom0Walk?.debug?.chess")

    def screen(label):
        page.tap("#ph-menu")
        page.locator("#ph-tabs").get_by_role("button", name=label, exact=True).tap()

    screen("MUSIC")
    expect(page.locator("#ph-sheet #sx8-boombox")).to_be_visible()
    page.locator("#ph-away").tap()
    screen("MENU")
    page.tap("#owSound")
    page.tap("#owHelp")
    page.get_by_role("button", name="Close help", exact=True).tap()
    expect(page.locator("#owHelp")).to_have_attribute("aria-expanded", "false")
    screen("DO")
    page.tap("#owDecks")
    # Stopping a deck leaves a vinyl loop, which must respect master mute.
    page.tap("#owDeckStop")
    page.get_by_role("button", name="Close decks", exact=True).tap()
    expect(page.locator("#owDecks")).to_have_attribute("aria-expanded", "false")
    screen("MENU")
    expect(page.locator("#owSound")).to_be_visible()
    page.evaluate("Axiom0Walk.debug.promo.toggleSound()")
    if page.evaluate("Axiom0Walk.debug.promo.video.muted") or page.get_attribute("#owSound", "aria-pressed") != "true":
        raise RuntimeError("3D audio controls did not activate")
    page.evaluate("BBAudio.set(false)")
    if page.get_attribute("#owSound", "aria-pressed") != "false":
        raise RuntimeError("3D world stayed on after master mute")
    if not page.evaluate("Axiom0Walk.debug.promo.video.muted"):
        raise RuntimeError("3D promo still unmuted after master mute")
    page.tap("#owSound")
    if not page.evaluate("BBAudio.enabled"):
        raise RuntimeError("Explicit 3D sound tap did not enable the mixer")
    page.evaluate("location.hash = '#/hallway'")
    page.wait_for_selector('body[data-view="hallway"]')
    expect(page.get_by_role("button", name="Open music controls")).to_be_visible()
    page.wait_for_timeout(1200)
    page.evaluate("window.peak = 0")
    page.wait_for_timeout(600)
    if page.get_attribute("#owSound", "aria-pressed") != "false" or page.evaluate("window.peak") > .0001:
        raise RuntimeError("3D audio still active after navigating back to the hallway")
    print("3D world · master mute, promo, sound restore and hallway exit")
    if lobby_errors:
        raise AssertionError(f"{len(lobby_errors)} lobby controls failed the touch hit test")
    print("PASS · Browser signal only. Check physical speakers separately.")


if __name__ == "__main__":
    if not (ROOT / "dist-casino/build.json").exists():
        raise SystemExit("Run npm run build:casino first")
    with subprocess.Popen(["node", "--input-type=module", "-e", SERVER], cwd=ROOT,
                          stdout=subprocess.PIPE, text=True) as server:
        try:
            url = server.stdout.readline().strip()
            if not url.startswith("http://127.0.0.1:"):
                raise RuntimeError("Local preview failed to start")
            with sync_playwright() as pw:
                check(pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH")), url)
        finally:
            server.terminate()
