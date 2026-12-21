import copy
import datetime as dt
from pathlib import Path
import unittest

from materials_gate import (
    ARTICLE, PRODUCT_IDS, MaterialsGateError, app_products, blocked_paths,
    run, validate_products,
)


class MaterialsGateTests(unittest.TestCase):
    def setUp(self):
        self.products = [
            {"id": pid, "art": "assets/art/example.webp", "noteUrl": None, "price": None}
            for pid in PRODUCT_IDS
        ]
        self.approvals = dict.fromkeys(PRODUCT_IDS)
        self.public = {"assets/art/example.webp"}

    def validate(self):
        return validate_products(self.products, self.approvals, self.public)

    def activate(self, index=0, url="https://note.com/example/n/n0123456789ab"):
        self.products[index].update(noteUrl=url, price=780)
        self.approvals[PRODUCT_IDS[index]] = {
            "noteUrl": url, "price": 780, "checkedOn": dt.date.today().isoformat(),
            "articleChecked": True, "priceChecked": True,
            "downloadChecked": True, "rightsChecked": True,
        }

    def test_pending(self):
        self.assertEqual(self.validate(), {"pending": 5, "active": 0})

    def test_confirmed(self):
        self.activate()
        self.assertEqual(self.validate(), {"pending": 4, "active": 1})

    def test_unconfirmed(self):
        self.activate()
        self.approvals["atlas"] = None
        with self.assertRaises(MaterialsGateError):
            self.validate()

    def test_partial_and_boolean_price(self):
        self.products[0]["price"] = 780
        with self.assertRaises(MaterialsGateError):
            self.validate()
        self.activate()
        self.products[0]["price"] = True
        with self.assertRaises(MaterialsGateError):
            self.validate()

    def test_mismatch_and_unchecked_download(self):
        self.activate()
        self.approvals["atlas"]["price"] = 980
        with self.assertRaises(MaterialsGateError):
            self.validate()
        self.activate()
        self.approvals["atlas"]["downloadChecked"] = False
        with self.assertRaises(MaterialsGateError):
            self.validate()

    def test_duplicate_article(self):
        self.activate(0)
        self.activate(1)
        with self.assertRaises(MaterialsGateError):
            self.validate()

    def test_stale_approval_and_future_date(self):
        self.activate()
        self.approvals["atlas"]["checkedOn"] = "9999-12-31"
        with self.assertRaises(MaterialsGateError):
            self.validate()
        self.products[0].update(noteUrl=None, price=None)
        with self.assertRaises(MaterialsGateError):
            self.validate()

    def test_invalid_article_urls(self):
        for url in (
            "http://note.com/example/n/nabc",
            "https://note.com.evil.invalid/example/n/nabc",
            "https://note.com/example/n/nabc?redirect=1",
            "https://note.com/example/n/nabc#fragment",
            "https://user@note.com/example/n/nabc",
            "https://note.com/example",
        ):
            with self.subTest(url=url):
                self.activate(url=url)
                with self.assertRaises(MaterialsGateError):
                    self.validate()

    def test_bad_catalogue(self):
        self.products[0]["art"] = "assets/art/missing.webp"
        with self.assertRaises(MaterialsGateError):
            self.validate()
        self.products[0]["art"] = "assets/art/example.webp"
        self.products[1]["id"] = "atlas"
        with self.assertRaises(MaterialsGateError):
            self.validate()

    def test_archive_and_document_paths(self):
        self.assertEqual(
            blocked_paths(["docs/Buyer.PDF", "assets/pack.tar.gz", "private/lesson.pptx",
                           "docs/sample.zip", "assets/example.webp", "src/app.js"]),
            ["assets/pack.tar.gz", "docs/Buyer.PDF", "docs/sample.zip", "private/lesson.pptx"],
        )

    def test_json_only(self):
        self.assertEqual(app_products("const paperProducts=[];\n"), [])
        for text in ("const paperProducts=makeProducts();", "const paperProducts=[]",
                     "const paperProducts=[]; const paperProducts=[];"):
            with self.subTest(text=text):
                with self.assertRaises(MaterialsGateError):
                    app_products(text)

    def test_actual_checkout(self):
        root = Path(__file__).resolve().parents[1]
        if not (root / ".git").exists():
            self.skipTest("Actual tracked file check requires Git checkout")
        result = run(root)
        self.assertTrue(result["verified"])
        self.assertEqual(result["active"] + result["pending"], 5)
