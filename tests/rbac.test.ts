import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { User } from '@supabase/supabase-js';
import { resolveEffectiveRole } from '../src/lib/rbac';

describe('effective role resolution', () => {
  const signedInUser = { id: 'user-1', app_metadata: { role: 'owner' } } as unknown as User;

  it('uses the database staff role for live authenticated users', () => {
    assert.equal(resolveEffectiveRole(signedInUser, 'viewer', true, 'owner'), 'owner');
    assert.equal(resolveEffectiveRole(signedInUser, 'viewer', true, 'moderator'), 'moderator');
  });

  it('does not trust app metadata or UI preview roles in live mode', () => {
    assert.equal(resolveEffectiveRole(signedInUser, 'owner', true, null), 'user');
    assert.equal(resolveEffectiveRole(null, 'owner', true, 'owner'), 'guest');
  });

  it('keeps role previews available only in standalone prototype mode', () => {
    assert.equal(resolveEffectiveRole(signedInUser, 'owner', false), 'owner');
    assert.equal(resolveEffectiveRole(null, 'viewer', false), 'guest');
  });
});
