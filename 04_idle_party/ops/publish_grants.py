#!/usr/bin/env python3
"""Publish one operator-authorized R5 grant to the dedicated GitHub mailbox branch."""
import argparse
import base64
import binascii
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from http.client import HTTPException

PER_RECIPIENT_LIMIT = 50000
BATCH_LIMIT = 50000
# Do not lower historical validation if an issuance limit is subsequently lowered.
MAX_INDEX_ENTRY_AMOUNT = 50000
REPOSITORY = 'littlebow11549/games'
BRANCH = 'star-journey-gm'
FILE = '04_idle_party/ops/grants-r5.json'
BASE = 'https://api.github.com/repos/' + REPOSITORY
UID = re.compile(r'SJ-[0-9A-F]{16}')
HASH = re.compile(r'[a-f0-9]{64}')
GRANT = re.compile(r'gh_[a-f0-9]{64}')
BLOB_SHA = re.compile(r'[a-f0-9]{40}')


class GrantError(Exception):
    """The code is safe to display. Never include identifiers or API responses."""


class ApiError(Exception):
    def __init__(self, status):
        self.status = status


def digest(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def prepare(request):
    if not isinstance(request, dict) or set(request) != {'uids','amount','batch'}:
        raise GrantError('invalid_request')
    batch, amount, uids = request['batch'], request['amount'], request['uids']
    if (not isinstance(batch, str) or not 1 <= len(batch) <= 120 or not batch.strip() or
            any(unicodedata.category(ch) in ('Cc','Cf','Cs','Zl','Zp') for ch in batch)):
        raise GrantError('invalid_batch')
    if type(amount) is not int or not 1 <= amount <= PER_RECIPIENT_LIMIT:
        raise GrantError('invalid_amount')
    if not isinstance(uids, list):
        raise GrantError('invalid_uids')
    recipients = set()
    for entry in uids:
        if isinstance(entry,str) and UID.fullmatch(entry):
            recipients.add(digest('star-journey:recipient:v1:' + entry))
        elif isinstance(entry,str) and entry.startswith('sha256:') and HASH.fullmatch(entry[7:]):
            recipients.add(entry[7:])
        else:
            raise GrantError('invalid_uids')
    if not 1 <= len(recipients) <= 200:
        raise GrantError('invalid_recipient_count')
    if len(recipients) * amount > BATCH_LIMIT:
        raise GrantError('batch_total_exceeded')
    try:
        grant_id = 'gh_' + digest(batch)
    except UnicodeError:
        raise GrantError('invalid_batch') from None
    return grant_id, recipients, amount


def empty_index():
    return {'schema':1, 'season':'r5', 'recipients':{}}


def merge(index, grant_id, recipients, amount):
    if (not isinstance(index,dict) or set(index) != {'schema','season','recipients'} or
            type(index.get('schema')) is not int or index['schema'] != 1 or index.get('season') != 'r5'):
        raise GrantError('invalid_index')
    rows = index.get('recipients')
    if not isinstance(rows, dict):
        raise GrantError('invalid_index')
    existing = {}
    for recipient, entries in rows.items():
        if not isinstance(recipient, str) or not HASH.fullmatch(recipient) or not isinstance(entries, list):
            raise GrantError('invalid_index')
        seen = set()
        for entry in entries:
            if not isinstance(entry, dict) or set(entry) != {'id','amount'}:
                raise GrantError('invalid_index')
            identifier, value = entry['id'], entry['amount']
            if (not isinstance(identifier, str) or not GRANT.fullmatch(identifier) or identifier in seen or
                    type(value) is not int or not 1 <= value <= MAX_INDEX_ENTRY_AMOUNT):
                raise GrantError('invalid_index')
            seen.add(identifier)
            if identifier == grant_id:
                existing[recipient] = value
    if existing:
        if existing.keys() != recipients or any(value != amount for value in existing.values()):
            raise GrantError('batch_conflict')
        return False
    for recipient in sorted(recipients):
        rows.setdefault(recipient, []).append({'id':grant_id, 'amount':amount})
    return True


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def operator_token():
    token = os.environ.get('GH_TOKEN','').strip()
    if token:
        return token
    try:
        result = subprocess.run(['gh','auth','token','--hostname','github.com'], capture_output=True,
                                text=True, timeout=15, check=False)
    except (OSError, subprocess.TimeoutExpired):
        raise GrantError('credentials_unavailable') from None
    if result.returncode or not result.stdout.strip():
        raise GrantError('credentials_unavailable')
    return result.stdout.strip()


class Contents:
    def __init__(self, token):
        self.token = token
        self.opener = urllib.request.build_opener(NoRedirect())

    def api(self, path, data=None):
        headers = {'Accept':'application/vnd.github+json', 'User-Agent':'star-journey-grant-publisher',
                   'Authorization':'Bearer ' + self.token, 'X-GitHub-Api-Version':'2022-11-28'}
        encoded = None
        if data is not None:
            headers['Content-Type'] = 'application/json'
            encoded = json.dumps(data,separators=(',',':')).encode()
        request = urllib.request.Request(BASE + path, data=encoded, headers=headers,
                                         method='GET' if data is None else 'PUT')
        try:
            with self.opener.open(request,timeout=25) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            error.close()
            raise ApiError(error.code) from None
        except (OSError, HTTPException, ValueError):
            raise ApiError(0) from None

    def read(self):
        try:
            file = self.api('/contents/' + FILE + '?ref=' + BRANCH)
        except ApiError as error:
            if error.status != 404:
                raise
            try:
                branch = self.api('/branches/' + BRANCH)
            except ApiError as branch_error:
                if branch_error.status == 404:
                    raise GrantError('dedicated_branch_unavailable') from None
                raise
            if branch.get('name') != BRANCH:
                raise GrantError('dedicated_branch_unavailable')
            return empty_index(), None
        sha = file.get('sha')
        if (file.get('type') != 'file' or file.get('path') != FILE or not isinstance(sha,str) or not BLOB_SHA.fullmatch(sha)):
            raise GrantError('invalid_remote_file')
        # The Contents API omits inline content above 1 MiB. Fetch exactly the blob
        # pinned by its SHA so the subsequent compare-and-swap remains valid.
        if file.get('encoding') == 'none':
            file = self.api('/git/blobs/' + sha)
        try:
            if file.get('encoding') != 'base64':
                raise ValueError
            data = base64.b64decode(''.join(file['content'].split()),validate=True)
            return json.loads(data), sha
        except (KeyError, TypeError, AttributeError, ValueError, binascii.Error):
            raise GrantError('invalid_remote_file') from None

    def write(self, index, sha):
        content = (json.dumps(index,sort_keys=True,separators=(',',':'))+'\n').encode()
        payload = {'branch':BRANCH, 'message':'Update R5 grant mailbox',
                   'content':base64.b64encode(content).decode('ascii')}
        if sha:
            payload['sha'] = sha
        result = self.api('/contents/' + FILE, payload)
        updated = result.get('content') or {}
        if updated.get('path') != FILE or not BLOB_SHA.fullmatch(updated.get('sha') or ''):
            raise GrantError('unconfirmed_write')


def publish(store, grant, wait=time.sleep):
    grant_id, recipients, amount = grant
    error_code = 'update_conflict'
    for attempt in range(5):
        try:
            index, sha = store.read()
            changed = merge(index,grant_id,recipients,amount)
            if changed:
                store.write(index,sha)
            return {'ok':True,'duplicate':not changed,'recipient_count':len(recipients),'total_amount':amount*len(recipients)}
        except ApiError as error:
            if error.status in (401,403):
                raise GrantError('access_denied') from None
            if error.status in (409,422):
                error_code = 'update_conflict'
            elif error.status in (0,429,500,502,503,504):
                error_code = 'network_or_service_unavailable'
            elif error.status == 404:
                raise GrantError('dedicated_branch_unavailable') from None
            else:
                raise GrantError('api_request_failed') from None
            if attempt < 4:
                wait(0.25 * 2**attempt)
    raise GrantError(error_code)


class CLI(argparse.ArgumentParser):
    def error(self, message):
        raise GrantError('invalid_arguments')


def strict_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise GrantError('duplicate_json_key')
        result[key] = value
    return result


def read_json(stream, limit):
    try:
        data = stream.read(limit + 1)
        if len(data) > limit:
            raise GrantError('input_too_large')
        return json.loads(data,object_pairs_hook=strict_object)
    except (UnicodeError, ValueError, RecursionError):
        raise GrantError('invalid_json') from None


def event_input(environ):
    if environ.get('GITHUB_EVENT_NAME') != 'workflow_dispatch' or environ.get('GITHUB_REPOSITORY', REPOSITORY) != REPOSITORY:
        raise GrantError('invalid_event_context')
    path = environ.get('GITHUB_EVENT_PATH')
    if not path:
        raise GrantError('invalid_event_context')
    try:
        with open(path,'rb') as event_file:
            event = read_json(event_file, 1024 * 1024)
    except OSError:
        raise GrantError('invalid_event_context') from None
    if not isinstance(event,dict) or not isinstance(event.get('repository'),dict) or event['repository'].get('full_name') != REPOSITORY:
        raise GrantError('invalid_event_context')
    inputs = event.get('inputs')
    if not isinstance(inputs,dict) or set(inputs) != {'batch','amount','uids'} or not all(isinstance(v,str) for v in inputs.values()):
        raise GrantError('invalid_request')
    if not re.fullmatch(r'[1-9][0-9]{0,4}', inputs['amount']):
        raise GrantError('invalid_amount')
    if len(inputs['uids']) > 65536:
        raise GrantError('input_too_large')
    ids = [entry for entry in re.split(r'[, \t\n\r]+',inputs['uids']) if entry]
    return {'batch':inputs['batch'], 'amount':int(inputs['amount']), 'uids':ids}


def main():
    parser = CLI(description=__doc__)
    parser.add_argument('--stdin', action='store_true', help='Read a single JSON object with batch, amount and uids.')
    parser.add_argument('--event', action='store_true', help='Read and verify the GitHub workflow_dispatch event.')
    parser.add_argument('--batch')
    parser.add_argument('--amount', type=int)
    parser.add_argument('--uid', action='append', dest='uids', help='Repeat for each public UID or sha256: recipient code.')
    args = parser.parse_args()
    if args.stdin or args.event:
        if (args.stdin and args.event) or any(value is not None for value in (args.batch,args.amount,args.uids)):
            raise GrantError('invalid_arguments')
        request = event_input(os.environ) if args.event else read_json(sys.stdin.buffer, 65536)
    else:
        request = {'batch':args.batch,'amount':args.amount,'uids':args.uids}
    grant = prepare(request)
    print(json.dumps(publish(Contents(operator_token()),grant),separators=(',',':')))


if __name__ == '__main__':
    try:
        main()
    except GrantError as error:
        print(json.dumps({'ok':False,'error':str(error)},separators=(',',':')),file=sys.stderr)
        sys.exit(1)
