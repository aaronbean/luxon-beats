const assert = require('node:assert/strict');
const test = require('node:test');
const verifyRelease = require('./verify-release');

test('accepts release tags with matching versions and prerelease status', () => {
    assert.doesNotThrow(() => verifyRelease('v1.2.3', '1.2.3', false));
    assert.doesNotThrow(() => verifyRelease('v1.2.3-rc.1', '1.2.3-rc.1', true));
});

test('rejects mismatched tags, versions, and GitHub prerelease status', () => {
    assert.throws(() => verifyRelease('v1.2.4', '1.2.3', false));
    assert.throws(() => verifyRelease('vinvalid', 'invalid', false));
    assert.throws(() => verifyRelease('v1.2.3-rc.1', '1.2.3-rc.1', false));
    assert.throws(() => verifyRelease('v1.2.3', '1.2.3', true));
    assert.throws(() => verifyRelease('v1.2.3', '1.2.3', 'false'));
});
