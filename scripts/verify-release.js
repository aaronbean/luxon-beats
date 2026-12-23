const semver = require('semver');

function verifyRelease(tag, version, prerelease) {
    if (!semver.valid(version) || tag !== `v${version}`) {
        throw new Error('Release tag must match a valid package version');
    }
    if (typeof prerelease !== 'boolean' || prerelease !== (semver.prerelease(version) !== null)) {
        throw new Error('GitHub prerelease status must match the package version');
    }
}

if (require.main === module) {
    const flag = process.env.RELEASE_PRERELEASE;
    if (flag !== 'true' && flag !== 'false') {
        throw new Error('RELEASE_PRERELEASE must be true or false');
    }
    verifyRelease(process.env.RELEASE_TAG, require('../package.json').version, flag === 'true');
}

module.exports = verifyRelease;
