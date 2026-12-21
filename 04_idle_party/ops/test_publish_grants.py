"""Exercise dispatch, optimistic writes and retries without contacting GitHub."""
import copy
import json
import tempfile
import unittest
from pathlib import Path

import publish_grants as grants


FIRST = 'SJ-0000000000000001'
SECOND = 'SJ-0000000000000002'


def order(batch='qa-batch', recipients=(FIRST, SECOND), amount=25):
    return grants.prepare({'batch': batch, 'uids': list(recipients), 'amount': amount})


class Mailbox:
    def __init__(self):
        self.index = grants.empty_index()
        self.version = 0
        self.other_write = None
        self.lost_acknowledgement = False
        self.forbidden = False

    def read(self):
        return copy.deepcopy(self.index), self.version

    def write(self, index, version):
        if self.forbidden:
            raise grants.ApiError(403)
        if self.other_write:
            grants.merge(self.index, *self.other_write)
            self.other_write = None
            self.version += 1
        if version != self.version:
            raise grants.ApiError(409)
        self.index = copy.deepcopy(index)
        self.version += 1
        if self.lost_acknowledgement:
            self.lost_acknowledgement = False
            raise grants.ApiError(0)


class GrantTests(unittest.TestCase):
    def publish(self, box, grant):
        return grants.publish(box, grant, wait=lambda _: None)

    def test_public_representation_and_idempotency(self):
        box = Mailbox()
        first_hash = grants.digest('star-journey:recipient:v1:' + FIRST)
        grant = order(recipients=(FIRST, SECOND, 'sha256:' + first_hash, FIRST))
        self.assertEqual(self.publish(box, grant)['total_amount'], 50)
        self.assertTrue(self.publish(box, order())['duplicate'])
        self.assertEqual(box.version, 1)
        self.assertEqual(box.index['recipients'][first_hash], [{'id': 'gh_' + grants.digest('qa-batch'), 'amount': 25}])
        for private_input in (FIRST, SECOND, 'qa-batch'):
            self.assertNotIn(private_input, json.dumps(box.index))
        for changed in (order(recipients=(SECOND,)), order(amount=26)):
            with self.assertRaisesRegex(grants.GrantError, '^batch_conflict$'):
                self.publish(box, changed)
        self.assertEqual(box.version, 1)

    def test_mailbox_separates_sixth_season_from_retired_grants(self):
        self.assertEqual(grants.FILE, '04_idle_party/ops/grants-r6.json')
        self.assertEqual(grants.empty_index()['season'], 'r6')
        retired = {'schema': 1, 'season': 'r5', 'recipients': {}}
        with self.assertRaisesRegex(grants.GrantError, '^invalid_index$'):
            grants.merge(retired, *order())
        self.assertEqual(retired['recipients'], {})

    def test_conflict_and_lost_response(self):
        box = Mailbox()
        box.other_write = order('other', (SECOND,), 10)
        box.lost_acknowledgement = True
        result = self.publish(box, order())
        self.assertTrue(result['duplicate'])
        self.assertEqual(box.version, 2)
        self.assertEqual(sorted(map(len, box.index['recipients'].values())), [1, 2])

    def test_denied_write_does_not_change_index(self):
        box = Mailbox()
        box.forbidden = True
        with self.assertRaisesRegex(grants.GrantError, '^access_denied$'):
            self.publish(box, order())
        self.assertEqual(box.index, grants.empty_index())

    def test_limits(self):
        ids = [f'SJ-{i:016X}' for i in range(200)]
        exact = grants.BATCH_LIMIT // len(ids)
        self.assertEqual(len(order(recipients=ids, amount=exact)[1]), 200)
        for recipients, value in [(ids, exact+1), (ids + ['SJ-FFFFFFFFFFFFFFFF'], 1),
                                  ([FIRST], 50001), ([FIRST], 0), ([FIRST], True), (['SJ-invalid'], 1)]:
            with self.subTest(value=value, count=len(recipients)), self.assertRaises(grants.GrantError):
                order(recipients=recipients, amount=value)

    def test_new_cap_and_historical_grants_remain_readable(self):
        box = Mailbox()
        self.publish(box,order('old-grant',[FIRST],10000))
        self.assertEqual(self.publish(box,order('new-grant',[FIRST],50000))['total_amount'],50000)
        self.assertTrue(self.publish(box,order('new-grant',[FIRST],50000))['duplicate'])
        self.publish(box,order('following',[SECOND],1))
        first = grants.digest('star-journey:recipient:v1:' + FIRST)
        self.assertEqual([value['amount'] for value in box.index['recipients'][first]],[10000,50000])

    def test_manual_event_only(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'event.json'
            path.write_text(json.dumps({'repository': {'full_name': grants.REPOSITORY},
                                        'inputs': {'uids': FIRST, 'amount': '25', 'batch': 'qa-batch'}}))
            env = {'GITHUB_EVENT_NAME': 'workflow_dispatch', 'GITHUB_REPOSITORY': grants.REPOSITORY,
                   'GITHUB_EVENT_PATH': str(path)}
            self.assertEqual(grants.prepare(grants.event_input(env)), order(recipients=[FIRST]))
            for changed in ({'GITHUB_REPOSITORY': 'other/repo'}, {'GITHUB_EVENT_NAME': 'pull_request'}):
                with self.subTest(changed=changed), self.assertRaises(grants.GrantError):
                    grants.event_input({**env, **changed})


if __name__ == '__main__':
    unittest.main()
