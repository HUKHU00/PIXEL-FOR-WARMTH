import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Verifies the Dirty Dozen security invariants & blueprint synchronicity against firestore.rules
const rulesText = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8')
);

test('firestore.rules enforces global deny-by-default and rules_version 2', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('firestore.rules enforces email verification, strict keys, and exact tier pricing', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rulesText, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /data\.tier\s*==\s*'standard'\s*&&\s*data\.amountCents\s*==\s*200/);
  assert.match(rulesText, /data\.tier\s*==\s*'vip'\s*&&\s*data\.amountCents\s*==\s*900/);
  assert.match(rulesText, /incoming\(\)\.createdAt\s*==\s*request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(\['sponsorName', 'message', 'link', 'updatedAt'\]\)/);
});

test('firebase-blueprint.json lengths stay synchronized with firestore.rules', () => {
  const props = blueprint.entities.PixelSponsorship.properties;
  assert.equal(props.sponsorName.maxLength, 40);
  assert.equal(props.message.maxLength, 80);
  assert.equal(props.link.maxLength, 200);
  assert.match(rulesText, /data\.sponsorName\.size\(\)\s*<=\s*40/);
  assert.match(rulesText, /data\.message\.size\(\)\s*<=\s*80/);
  assert.match(rulesText, /data\.link\.size\(\)\s*<=\s*200/);
});
