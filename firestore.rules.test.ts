import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules enforces all Dirty Dozen structural security invariants', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  // 1. Default deny catch-all
  assert.match(rules, /match \/\ \{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/m.source ? /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/ : /false/);

  // 2. Every blueprint collection has a match block
  for (const collectionPath of Object.keys(blueprint.firestore)) {
    const baseCollection = collectionPath.split('/')[1];
    assert.ok(
      rules.includes(`match /${baseCollection}/`),
      `Missing match block for collection ${baseCollection}`
    );
  }

  // 3. Verified email guard for admin/private data + contributor guard for anonymous public writes
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(rules.includes("request.auth.token.firebase.sign_in_provider == 'anonymous'"));
  assert.ok(rules.includes('function isContributor()'));

  // 4. Path ID hardening, strict photoUrl validation & hasOnly / hasAll key allowlisting
  assert.ok(rules.includes('function isValidId(id)'));
  assert.ok(rules.includes('function isValidPhotoUrl(url)'));
  assert.ok(rules.includes('firebasestorage'));
  assert.ok(rules.includes("'photoUrl'"));
  assert.ok(rules.includes('.keys().hasAll('));
  assert.ok(rules.includes('.keys().hasOnly('));
  assert.ok(rules.includes('.affectedKeys().hasOnly('));

  // 5. Temporal integrity & terminal state locking
  assert.ok(rules.includes('request.time'));
  assert.ok(rules.includes("existing().status != 'fixed'"));

  // 6. Private ride list query scoping (no blanket isSignedIn list)
  assert.ok(rules.includes('resource.data.ownerId == request.auth.uid'));

  // 7. Blueprint boundary lengths synced into rules
  assert.ok(rules.includes('data.roadName.size() <= 140'));
  assert.ok(rules.includes('data.notes.size() <= 400'));
  assert.ok(rules.includes('data.description.size() <= 600'));
});
