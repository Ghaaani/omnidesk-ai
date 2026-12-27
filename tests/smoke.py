"""Run against a local server on port 8080. Optional argument overrides the URL."""

import os
import sys
from playwright.sync_api import sync_playwright


def click(selector):
    page.locator(selector).first.click()


def text(selector):
    return page.locator(selector).first.inner_text()


def download(selector):
    with page.expect_download() as event:
        click(selector)
    assert event.value.path().stat().st_size > 0
    import json

    data = json.loads(event.value.path().read_text(encoding="utf-8"))
    assert len(data) == 1 and set(data[0]) == {"id", "channel", "language", "text"}
    assert data[0]["text"].startswith("Bonjour") and "_ONLY" not in str(data)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width": 1360, "height": 910})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080/")
    click("#suggest")
    assert "Bonjour" in page.input_value("#draft")
    page.fill("#note", "INTERNAL_ONLY")
    page.select_option("#owner", label="IT support")
    click("#approve")
    click("#resolve")
    assert text('[data-tab="open"] b') == "3"
    click('[data-row="104"]')
    click("#resolve")
    page.reload()
    assert page.input_value("#note") == "INTERNAL_ONLY"
    assert "Bonjour" in text("#history")
    page.fill("#draft", "DRAFT_ONLY")
    download("#export")
    click("#new")
    page.fill("#msg", "I need my invoice today.")
    click("#ticket [type=submit]")
    assert page.input_value("#topic") == "Fees"
    click("#suggest")
    assert "Hello" in page.input_value("#draft")
    click('[data-tab="urgent"]')
    assert page.locator("[data-row]").count() == 2
    page.fill("#search", "not found")
    assert "Nothing matches" in text("#queue")
    page.fill("#search", "")
    page.set_viewport_size({"width": 385, "height": 840})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
    print("Browser checks passed")
