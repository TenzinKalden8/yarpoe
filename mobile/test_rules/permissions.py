"""Exercise Firebase rules with two real Auth emulator sessions on localhost."""
import json
import os
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

AUTH = os.environ["FIREBASE_AUTH_EMULATOR_HOST"]
STORE = os.environ["FIRESTORE_EMULATOR_HOST"]
assert AUTH == "127.0.0.1:9099" and STORE == "127.0.0.1:8080"
BASE = f"http://{STORE}/v1/projects/demo-yarpoe/databases/(default)/documents"


def request(method, url, token=None, body=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body is not None else None
    req = Request(url, method=method, headers=headers, data=data)
    try:
        with urlopen(req, timeout=10) as response:
            return response.status, json.load(response)
    except HTTPError as error:
        return error.code, {}


def account():
    url = f"http://{AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo"
    status, result = request("POST", url, body={"returnSecureToken": True})
    assert status == 200
    return result["localId"], result["idToken"]


class Permissions(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.uid, cls.token = account()
        _, cls.other = account()
        cls.record = f"{BASE}/organisations/{cls.uid}"
        cls.data = {"fields": {"name": {"stringValue": "Demo organisation"}}}

    def test_self_approval_denied(self):
        uid, token = account()
        self.assertEqual(request("PATCH", f"{BASE}/organisations/{uid}", token, self.data)[0], 403)

    def test_approved_record(self):
        self.assertEqual(request("PATCH", self.record, "owner", self.data)[0], 200)
        self.assertEqual(request("GET", self.record, self.token)[0], 200)
        for token in [self.other, None]:
            self.assertEqual(request("GET", self.record, token)[0], 403)
        for token in [self.token, self.other]:
            self.assertEqual(request("PATCH", self.record, token, self.data)[0], 403)
            self.assertEqual(request("DELETE", self.record, token)[0], 403)
            self.assertEqual(request("GET", f"{BASE}/organisations", token)[0], 403)

    def test_missing_own_record_and_other_paths(self):
        uid, token = account()
        self.assertEqual(request("GET", f"{BASE}/organisations/{uid}", token)[0], 404)
        self.assertEqual(request("PATCH", f"{BASE}/opportunities/demo", token, self.data)[0], 403)


if __name__ == "__main__":
    unittest.main(verbosity=2)
