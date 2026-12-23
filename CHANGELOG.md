# Changelog

## 1.0.0 (2024-06-21)

- Port the extension to Luxon with explicit helpers and generate CommonJS/UMD and ESM entries from one source.
- Raise the minimum supported Node.js version from 20 to 22.
- Check TypeScript 5 and 7 and test historical Chromium, Firefox, and WebKit builds.
- Document millisecond rounding of reverse conversions, including rollover to the following day.
- Add packed-consumer and real-browser smoke tests and document targeted browser versions.
- Reject releases whose GitHub prerelease flag does not match the package version.
- Preserve backslash-escaped format literals and round exact half-centibeats up.
- Expose the CommonJS library export in the TypeScript declarations.
- Clarify how reference dates without an explicit offset are interpreted.
- Reject malformed, non-finite, and unsupported beat inputs instead of accepting partial numbers or coercing unrelated types.
- Wrap centibeat rounding at Biel midnight to `@000.00`.
- Respect explicitly supplied reference dates such as the Unix epoch.
- Add compatibility, browser-loading, and timestamp-boundary tests.
- Add CI, dependency updates, and trusted npm publishing with provenance.
