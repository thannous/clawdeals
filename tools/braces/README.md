# Local braces patch

This private fork retains the MIT license of `braces@3.0.3`. Replacing the glob
implementation previously changed monorepo, symlink and absolute path behavior.
Remove the fork once an upstream fix for [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)
passes the [regression suite](../../src/__tests__/tooling/braces-security.test.ts).
The depth guard leaves other forms of resource exhaustion outside its scope.
