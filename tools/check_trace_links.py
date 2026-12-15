"""Check that every ASM trace in the repo's markdown is a working link. [ASM §8-D10, §Crit-DOC]

Rules (see AGENTS.md, section "Trace mọi việc về đề"):
  - A citation `[ASM §…]` must be a markdown link, not plain text or inline code.
  - Every relative link must point to an existing file.
  - A link with #fragment must hit an anchor in the target: an explicit <a id="…">
    or a GitHub-style heading slug.
  - A citation link must open the line that defines the code it shows:
    [ASM §6.2-Forecast](0.%20ASSIGNMENT.md:114). The app's file pane jumps by line number
    (file.md:LINE), so the number must be the line holding <a id="asm-6-2-forecast">
    (anchor = "asm-" + code without "§", lowercase, "." -> "-").
  - `python tools/check_trace_links.py --fix` rewrites those line numbers after the assignment moves.

Usage:  python tools/check_trace_links.py      (exit code 1 when any error is found)
"""
import os
import re
import sys
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Build output holds copies of the prompts (.vercel/output/functions/api.func/prompts) whose relative links
# point nowhere from there: only the sources are checked.
SKIP_DIRS = {".git", "node_modules", ".skills", "H4B S1_Round 2_Topic 1_dataset", "@raw",
             ".vercel", "dist", "test-results", "playwright-report", "_export"}

FENCE = re.compile(r"^\s*(```|~~~)")
CODE_SPAN = re.compile(r"(`+)(.+?)\1")
LINK = re.compile(r"\]\((<[^>]+>|[^)\s]+)(?:\s+\"[^\"]*\")?\)")
UNLINKED = re.compile(r"\[ASM [^\]]*\](?!\()")
PURE_CITATION = re.compile(r"^\[ASM [^\]]*\]$")
CITATION_LINK = re.compile(r"\[(?:ASM )?(§[^\]]+)\]\(([^)\s]*)\)")
LINE_SUFFIX = re.compile(r":(\d+)$")
ASSIGNMENT = os.path.join(ROOT, "docs", "0. ASSIGNMENT.md")
HTML_ID = re.compile(r"<a\s+(?:id|name)=\"([^\"]+)\"")


def asm_anchor(code):
    """§2-Q1…Q5 -> asm-2-q1 (a range points at its first code)."""
    first = re.split(r"\s*…\s*", code.strip().lstrip("§"))[0]
    return "asm-" + first.lower().replace(".", "-")
HEADING = re.compile(r"^#{1,6}\s+(.*?)\s*#*\s*$")


_lines = {}


def asm_line(anchor):
    """Line number (1-based) of <a id="anchor"> in the assignment."""
    if not _lines:
        for i, line in enumerate(open(ASSIGNMENT, encoding="utf-8").read().splitlines(), 1):
            for a in HTML_ID.findall(line):
                _lines[a] = i
    return _lines.get(anchor)


def fix_file(path):
    """Rewrite every citation link to `<assignment>:LINE`. Returns the number of links changed."""
    text = open(path, encoding="utf-8", newline="").read()
    rel_asg = os.path.relpath(ASSIGNMENT, os.path.dirname(path)).replace(os.sep, "/").replace(" ", "%20")
    n = 0

    def sub(m):
        nonlocal n
        line = asm_line(asm_anchor(m.group(1)))
        dest = m.group(2)
        if line is None or not ("ASSIGNMENT" in dest or (dest.startswith("#") and path == ASSIGNMENT)):
            return m.group(0)
        new = f"{rel_asg}:{line}"
        if new != dest:
            n += 1
        return m.group(0).replace(f"({dest})", f"({new})")

    out = CITATION_LINK.sub(sub, text)
    if out != text:
        open(path, "w", encoding="utf-8", newline="").write(out)
    return n


def md_files():
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        for f in files:
            if f.lower().endswith(".md"):
                yield os.path.join(d, f)


def prose_lines(text):
    """Yield (line_no, line) outside fenced code blocks."""
    fenced = False
    for i, line in enumerate(text.splitlines(), 1):
        if FENCE.match(line):
            fenced = not fenced
            continue
        if not fenced:
            yield i, line


def slug(heading):
    """GitHub heading slug: drop inline code ticks and HTML, lowercase, keep letters/digits/-/_/space."""
    h = re.sub(r"<[^>]+>", "", heading).replace("`", "")
    h = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", h).lower()
    h = "".join(ch for ch in h if ch.isalnum() or ch in "-_ ")
    return h.replace(" ", "-")


_anchor_cache = {}


def anchors_of(path):
    if path not in _anchor_cache:
        ids = set()
        if path.lower().endswith(".md"):
            text = open(path, encoding="utf-8").read()
            ids.update(HTML_ID.findall(text))
            for _, line in prose_lines(text):
                m = HEADING.match(line)
                if m:
                    ids.add(slug(m.group(1)))
        _anchor_cache[path] = ids
    return _anchor_cache[path]


def check(path):
    errors, n_links = [], 0
    rel = os.path.relpath(path, ROOT)
    text = open(path, encoding="utf-8").read()
    for no, line in prose_lines(text):
        # Inline code: a span holding only a citation is an unlinked trace; other spans are examples.
        for m in CODE_SPAN.finditer(line):
            if PURE_CITATION.match(m.group(2).strip()):
                errors.append(f"{rel}:{no}: trace in backticks, not a link: {m.group(0)}")
        prose = CODE_SPAN.sub("", line)
        for m in UNLINKED.finditer(prose):
            errors.append(f"{rel}:{no}: trace is not a link: {m.group(0)}")
        for m in CITATION_LINK.finditer(prose):
            want = asm_line(asm_anchor(m.group(1)))
            got = LINE_SUFFIX.search(m.group(2))
            if want is None:
                errors.append(f"{rel}:{no}: no anchor for {m.group(1)}")
            elif not got or int(got.group(1)) != want:
                errors.append(f"{rel}:{no}: {m.group(1)} should end with :{want}: {m.group(0)}")
        for m in LINK.finditer(prose):
            dest = m.group(1).strip("<>")
            if re.match(r"^[a-z]+:", dest):  # http:, https:, mailto:
                continue
            n_links += 1
            file_part, _, frag = dest.partition("#")
            file_part = LINE_SUFFIX.sub("", file_part)
            target = os.path.normpath(os.path.join(os.path.dirname(path), unquote(file_part))) if file_part else path
            if not os.path.exists(target):
                errors.append(f"{rel}:{no}: missing file: {dest}")
                continue
            if frag and os.path.isfile(target) and unquote(frag) not in anchors_of(target):
                errors.append(f"{rel}:{no}: missing anchor #{unquote(frag)} in {os.path.relpath(target, ROOT)}")
    return errors, n_links


def main():
    if "--fix" in sys.argv:
        changed = sum(fix_file(p) for p in sorted(md_files()))
        print(f"{changed} citation links rewritten")
    all_errors, total = [], 0
    for path in sorted(md_files()):
        errors, n = check(path)
        all_errors += errors
        total += n
    for e in all_errors:
        print(e)
    print(f"{total} links checked, {len(all_errors)} errors")
    return 1 if all_errors else 0


if __name__ == "__main__":
    sys.exit(main())
