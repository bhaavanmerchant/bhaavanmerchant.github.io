"""Check public files without copying personal contact details into tests."""

import re
import unittest
from html import unescape
from pathlib import Path
from urllib.parse import unquote

SITE = Path(__file__).resolve().parents[1] / "docs"
CONTACT = re.compile(
    r"\b(?:mailto|tel|sms)\s*:"
    r"|[\w.+-]+@[\w-]+(?:\.[\w-]+)+"
    r"|(?<!\w)\+?\d(?:[\s().-]*\d){9,14}(?!\w)",
    re.IGNORECASE,
)


def has_contact(source):
    decoded = unescape(unquote(source))
    # SVG path coordinates can look like groups of phone digits.
    decoded = re.sub(r"""(<path\b[^<>]*?\s)d=(["']).*?\2""", r"\1", decoded, flags=re.S)
    # Check attributes, scripts and comments as well as text split across tags.
    text = re.sub(r"<[^<>]+>", "", decoded)
    return any(CONTACT.search(value) for value in (decoded, text))


class SitePrivacyTest(unittest.TestCase):
    def test_public_files(self):
        self.assertTrue((SITE / "index.html").is_file())
        for path in SITE.rglob("*"):
            if path.is_file():
                with self.subTest(file=path.relative_to(SITE)):
                    self.assertFalse(
                        has_contact(path.read_text(encoding="utf-8", errors="replace")),
                        "Possible email address, phone number or contact link",
                    )

    def test_detection(self):
        for sample in (
            "person+work@example.org",
            "person&#64;<span>example.org</span>",
            '<a href="mailto%3Aperson">Email</a>',
            '<a href="tel:12345">Call</a>',
            "(+44) 7700 900 123",
            "07700-900123",
            "447700900123",
        ):
            with self.subTest(sample=sample):
                self.assertTrue(has_contact(sample))
        self.assertFalse(has_contact("US20160125495A1 · Sep 2020 — Present"))
