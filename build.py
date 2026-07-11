#!/usr/bin/env python3
"""Sync shared partials into all site pages, in place.

Pages opt in with marker comments:

    <!-- partial:navbar -->
    ...replaced by partials/navbar.html...
    <!-- /partial:navbar -->

Placeholders inside a partial:
    {{root}}           -> "" for root pages, "../" for pages in projects/
    {{active_home}}    -> ' class="active"' on index.html, else ""
    {{active_contact}} -> ' class="active"' on contact.html, else ""

Idempotent: run it any number of times; pages without markers are untouched.
Usage: python3 build.py
"""
import re
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent
PARTIALS = SITE / "partials"
PAGE_DIRS = [SITE, SITE / "projects"]

def render(partial: str, page: Path) -> str:
    in_subdir = page.parent != SITE
    text = partial.rstrip("\n")
    text = text.replace("{{root}}", "../" if in_subdir else "")
    text = text.replace("{{active_home}}", ' class="active"' if page.name == "index.html" else "")
    text = text.replace("{{active_contact}}", ' class="active"' if page.name == "contact.html" else "")
    return text

def main() -> int:
    partials = {p.stem: p.read_text() for p in PARTIALS.glob("*.html")}
    if not partials:
        print("error: no partials found in partials/", file=sys.stderr)
        return 1

    changed = 0
    for page_dir in PAGE_DIRS:
        for page in sorted(page_dir.glob("*.html")):
            original = page.read_text()
            updated = original
            for name, partial in partials.items():
                pattern = re.compile(
                    rf"(<!-- partial:{name} -->).*?(<!-- /partial:{name} -->)",
                    re.DOTALL,
                )
                replacement = rf"\g<1>\n  {render(partial, page)}\n  \g<2>"
                updated = pattern.sub(replacement, updated)
            if updated != original:
                page.write_text(updated)
                changed += 1
                print(f"updated {page.relative_to(SITE)}")
    print(f"done: {changed} file(s) updated")
    return 0

if __name__ == "__main__":
    sys.exit(main())
