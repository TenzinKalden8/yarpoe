"""Run with the Auth and Firestore emulators and the permissions test suite."""
from permissions import BASE, account, request
import secrets
import unittest


class ListingPermissions(unittest.TestCase):
    def setUp(self):
        self.a, self.ta = account()
        self.b, self.tb = account()
        _, self.seeker = account()
        for uid, name in [(self.a, "A"), (self.b, "B")]:
            self.assertEqual(request("PATCH", f"{BASE}/organisations/{uid}", "owner",
                                     {"fields": {"name": {"stringValue": name}}})[0], 200)
        self.url = f"{BASE}/opportunities/{secrets.token_hex(8)}"
        self.fields = {key: {"stringValue": value} for key, value in {
            "title": "Summer internship", "description": "Paid internship",
            "ownerUid": self.a, "organisationName": "A", "type": "internship",
        }.items()}
        self.fields.update(deadline={"timestampValue": "2028-06-01T00:00:00Z"},
                           published={"booleanValue": False})

    def write(self, token, **overrides):
        return request("PATCH", self.url, token, {"fields": {**self.fields, **overrides}})[0]

    def query(self, token, field, value):
        query = {"from": [{"collectionId": "opportunities"}],
                 "where": {"fieldFilter": {"field": {"fieldPath": field},
                           "op": "EQUAL", "value": value}}}
        code, rows = request("POST", BASE + ":runQuery", token, {"structuredQuery": query})
        ids = [row["document"]["name"].split("/")[-1] for row in rows if "document" in row]
        return code, ids

    def test_publish_discover_unpublish(self):
        listing = self.url.split("/")[-1]
        self.assertEqual(self.write(self.ta), 200)
        self.assertIn(listing, self.query(self.ta, "ownerUid", {"stringValue": self.a})[1])
        self.assertEqual(self.query(self.tb, "ownerUid", {"stringValue": self.a})[0], 403)
        for token in [self.seeker, self.tb, None]:
            self.assertEqual(request("GET", self.url, token)[0], 403)
        self.assertEqual(self.write(self.ta, published={"booleanValue": True}), 200)
        self.assertIn(listing, self.query(self.seeker, "published", {"booleanValue": True})[1])
        self.assertEqual(request("GET", self.url, self.seeker)[0], 200)
        self.assertEqual(request("GET", self.url, None)[0], 403)
        self.assertEqual(self.write(self.tb, ownerUid={"stringValue": self.b},
                                    organisationName={"stringValue": "B"}), 403)
        self.assertEqual(self.write(self.seeker), 403)
        self.assertEqual(self.write(self.ta, title={"stringValue": "Updated draft"}), 200)
        self.assertNotIn(listing, self.query(self.seeker, "published", {"booleanValue": True})[1])
        self.assertEqual(request("GET", self.url, self.seeker)[0], 403)

    def test_validation_and_ownership(self):
        self.assertEqual(self.write(self.seeker), 403)
        self.assertEqual(self.write(None), 403)
        self.assertEqual(self.write(self.ta, applicationUrl={"stringValue": "https://example.org/apply?q=1"}), 200)
        invalid = [("title", {"stringValue": "   "}), ("title", {"stringValue": "x"*121}),
                   ("description", {"stringValue": "x"*4001}), ("type", {"stringValue": "other"}),
                   ("ownerUid", {"stringValue": self.b}), ("organisationName", {"stringValue": "B"}),
                   ("published", {"stringValue": "true"}), ("deadline", {"integerValue": "42"}),
                   ("extra", {"booleanValue": True})]
        for url in ["http://example.org", "javascript:alert(1)", "https://user@example.org",
                    "https://example.org/invalid\x00path"]:
            invalid.append(("applicationUrl", {"stringValue": url}))
        for key, value in invalid:
            with self.subTest(field=key):
                self.assertEqual(self.write(self.ta, **{key: value}), 403)
        del self.fields["description"]
        self.assertEqual(self.write(self.ta), 403)
        self.assertEqual(request("DELETE", self.url, self.ta)[0], 403)

    def test_all_types_and_query_boundaries(self):
        for kind in ["internship", "full-time job", "scholarship", "fellowship"]:
            with self.subTest(kind=kind):
                self.assertEqual(self.write(self.ta, type={"stringValue": kind}), 200)
        b_url = self.url + "-b"
        b_fields = {**self.fields, "ownerUid": {"stringValue": self.b},
                    "organisationName": {"stringValue": "B"}}
        self.assertEqual(request("PATCH", b_url, self.tb, {"fields": b_fields})[0], 200)
        status, owned = self.query(self.tb, "ownerUid", {"stringValue": self.b})
        self.assertEqual(status, 200)
        self.assertEqual(owned, [b_url.split("/")[-1]])
        self.assertEqual(request("GET", f"{BASE}/opportunities", self.seeker)[0], 403)
        self.assertEqual(self.query(self.seeker, "published", {"booleanValue": False})[0], 403)

    def test_incomplete_approval_denies_private_access(self):
        self.assertEqual(self.write(self.ta), 200)
        approval = f"{BASE}/organisations/{self.a}"
        for fields in [{}, {"name": {"stringValue": "   "}}, {"name": {"booleanValue": True}}]:
            self.assertEqual(request("PATCH", approval, "owner", {"fields": fields})[0], 200)
            self.assertEqual(request("GET", self.url, self.ta)[0], 403)
            self.assertEqual(self.query(self.ta, "ownerUid", {"stringValue": self.a})[0], 403)
            self.assertEqual(self.write(self.ta, published={"booleanValue": True}), 403)

    def test_revocation(self):
        self.assertEqual(self.write(self.ta), 200)
        self.assertEqual(request("DELETE", f"{BASE}/organisations/{self.a}", "owner")[0], 200)
        self.assertEqual(self.write(self.ta, published={"booleanValue": True}), 403)
        self.assertEqual(request("GET", self.url, self.ta)[0], 403)
        self.url += "-new"
        self.assertEqual(self.write(self.ta), 403)
