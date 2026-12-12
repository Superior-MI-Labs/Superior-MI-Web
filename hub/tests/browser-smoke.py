"""Real browser acceptance for the built Hub's public pages only.

No credentials, provider calls, storage export, sign-in actions or screenshots.
Use the already-running loopback fixture from runtime-smoke.mjs.
"""
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROUTES = ("/", "/applications", "/account-help", "/sign-in-error")
WIDTHS = (320, 390, 1280)
TOPICS = (
    "access-title", "verify-title", "linking-title",
    "social-title", "data-title", "support-title",
)

def check_layout(page, width, path):
    assert page.evaluate("document.documentElement.clientWidth") == width
    assert page.evaluate(
        "document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1"
    ), f"horizontal overflow: {path} at {width}px"
    expect(page.get_by_role("heading", level=1)).to_have_count(1)
    expect(page.get_by_role("main")).to_have_count(1)
    expect(page.get_by_role("navigation", name="Hub navigation")).to_be_visible()
    assert page.locator("input, form").count() == 0, "public credential control"

def check_skip(page):
    skip = page.get_by_role("link", name="Skip to content")
    page.keyboard.press("Tab")
    expect(skip).to_be_focused()
    expect(skip).to_be_in_viewport()
    page.keyboard.press("Enter")
    expect(page.locator("#main-content")).to_be_focused()

def check_library(page):
    # Grouping is a presentation of existing registry maturity, not access.
    products = page.get_by_role("region", name="Products and development projects (2)")
    research = page.get_by_role("region", name="Research prototypes (5)")
    expect(products.get_by_role("listitem")).to_have_count(2)
    expect(research.get_by_role("listitem")).to_have_count(5)
    for title in ("Superior MI Browser Extension", "Superior MI ChatGPT Integration"):
        expect(products.get_by_role("link", name="Open " + title, exact=True)).to_be_visible()
    for title in ("Visual Atlas", "Atlas Worlds", "Nexus", "Interactive Tabletop", "Superior MI Studio"):
        expect(research.get_by_role("link", name="Open " + title, exact=True)).to_be_visible()
    assert products.bounding_box()["y"] < research.bounding_box()["y"]
    expect(page.get_by_role("main").get_by_role("listitem")).to_have_count(7)

def check_help(page):
    topics = page.get_by_role("navigation", name="Help topics")
    for topic in TOPICS:
        link = topics.locator(f'a[href="#{topic}"]')
        target = page.locator(f"#{topic}")
        expect(link).to_have_count(1)
        expect(target).to_have_count(1)
        link.focus()
        expect(link).to_be_focused()
        page.keyboard.press("Enter")
        assert urlsplit(page.url).fragment == topic, "help topic navigation failed"
        expect(target).to_be_in_viewport()
    page.get_by_role("link", name="Return to Hub", exact=True).click()
    page.wait_for_url("**/", wait_until="load")
    assert urlsplit(page.url).path == "/", "help return navigation failed"
    expect(page.get_by_role("heading", level=1)).to_be_visible()

def check_recovery(page, width):
    # The preceding keyboard skip test adds a same-page fragment to history.
    # Back must restore that actual entry, not a fabricated bare route URL.
    recovery_url = page.url
    assert urlsplit(recovery_url).path == "/sign-in-error"
    assert urlsplit(recovery_url).fragment in ("", "main-content")
    expect(page.get_by_role("heading", name="Sign-in could not be completed")).to_be_visible()
    expect(page.get_by_role("link", name="Try again", exact=True)).to_have_attribute("href", "/sign-in")
    # Follow only local public help/return routes, never initiate provider sign-in.
    help_link = page.get_by_role("main").get_by_role("link", name="Account access help", exact=True)
    help_link.focus()
    expect(help_link).to_be_focused()
    page.keyboard.press("Enter")
    page.wait_for_url("**/account-help", wait_until="load")
    assert urlsplit(page.url).path == "/account-help"
    check_layout(page, width, "/account-help")
    expect(page.get_by_role("heading", name="Account access help")).to_be_visible()
    page.go_back(wait_until="load")
    page.wait_for_url(recovery_url, wait_until="load")
    assert page.url == recovery_url
    expect(page.get_by_role("heading", name="Sign-in could not be completed")).to_be_visible()
    check_layout(page, width, "/sign-in-error")
    link = page.get_by_role("link", name="Return to Hub", exact=True)
    link.focus()
    expect(link).to_be_focused()
    page.keyboard.press("Enter")
    page.wait_for_url("**/", wait_until="load")
    assert urlsplit(page.url).path == "/"
    check_layout(page, width, "/")

def run(base):
    parsed = urlsplit(base)
    assert parsed.scheme == "http" and parsed.hostname == "127.0.0.1"
    assert parsed.port and not parsed.username and not parsed.password
    assert not parsed.path and not parsed.query and not parsed.fragment
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            for width in WIDTHS:
                context = browser.new_context(
                    viewport={"width": width, "height": 800},
                    reduced_motion="reduce", service_workers="block",
                )
                # Do not follow external links or contact WorkOS. A clean
                # context per viewport has no saved authentication state.
                context.route(
                    "**/*",
                    lambda route: route.continue_()
                    if route.request.url.startswith(base + "/")
                    else route.abort(),
                )
                try:
                    for path in ROUTES:
                        page = context.new_page()
                        page.set_default_timeout(5000)
                        try:
                            response = page.goto(base + path, wait_until="load")
                            assert response and response.status == 200
                            check_layout(page, width, path)
                            check_skip(page)
                            if path == "/applications":
                                check_library(page)
                            elif path == "/account-help":
                                check_help(page)
                                check_layout(page, width, "/")
                            elif path == "/sign-in-error":
                                check_recovery(page, width)
                        finally:
                            page.close()
                finally:
                    context.close()
                print(f"PASS public Chromium layout and keyboard navigation at {width}px")
        finally:
            browser.close()

if __name__ == "__main__":
    assert len(sys.argv) == 2, "specify the running loopback Hub fixture origin"
    run(sys.argv[1])
