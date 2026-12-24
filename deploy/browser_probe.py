"""Wait for a local browser probe without injecting eval-based page polling."""

import time


def wait_for_probe(page, expression, *, arg=None, timeout=30_000):
    deadline = time.monotonic() + timeout / 1000
    while time.monotonic() < deadline:
        if page.evaluate(expression, arg):
            return
        page.wait_for_timeout(100)
    raise TimeoutError(f"Browser probe did not become ready: {expression}")


def enter_truth_preview(page, button, touch):
    """Use a real gesture and retry a touch whose synthesized click was lost."""
    running = "window.TruthAve?.state.phase==='running'"
    if not touch:
        button.click()
        wait_for_probe(page, running, timeout=90_000)
        return
    button.tap()
    try:
        wait_for_probe(page, running, timeout=5_000)
    except TimeoutError:
        if page.evaluate("window.TruthAve?.state.phase") != "intro":
            raise
        print("Touch preview needed a second launch tap", flush=True)
        button.tap()
        wait_for_probe(page, running, timeout=90_000)
