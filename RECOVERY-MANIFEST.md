# GEV Recovery Integration Manifest

**Prepared:** 2026-12-10
**Repository:** `MSA-83/gods-eye-view`
**Integration branch:** `recovery/gev-complete-2026-12-10`
**Worktree:** `~/gods-eye-view-complete`

## Purpose

This branch is a reviewable reconstruction of the GEV work that diverged across the December 2026 recovery branches. It combines the current development line with the recovered GEV-IF/research work while retaining original branch refs and the pre-sync stash as separate recovery material.

## Integration inputs

| Ref                                        | Commit      | Role                                                                                                                 |
| ------------------------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------- |
| `origin/dev`                               | `35bc5ba68` | Development integration base; contains PR #49, the AWS/Cloudflare work, ecCodes support, and later upstream development history. |
| `origin/main`                              | `496bece95` | Latest main tip fetched and merged into this integration branch for a clean PR base. |
| `integration/gev-if-v1-2026-12-07`         | `7136f09a1` | Merged into this branch; contains `208aecef0`, `5f20d9be3`, and the Research Archive lineage commit `3d7ad8d42`.     |
| `recovery/gev-main-after-pr49-2026-12-08`  | `b9f3c9c2f` | Already an ancestor of `origin/dev`; preserved as a named recovery ref.                                              |
| `recovery/gev-head-2026-12-08`             | `208aecef0` | Recovered worktree tip; ancestor of `7136f09a1`.                                                                     |
| `recovery/gev-pre-rebase-2026-12-08`       | `5f20d9be3` | Earlier recovery point; ancestor of `208aecef0`.                                                                     |
| `recovery/gev-research-archive-2026-12-08` | `3d7ad8d42` | Original provenance-aware archive implementation; ancestor of `7136f09a1`.                                           |
| `recovery/gev-pre-sync-stash-2026-12-08`   | `8bed4949d` | Preserved separately as a stash snapshot; not flattened into this working tree.                                      |

Other local and remote refs, including `origin/deps`, `origin/ops/aws-cloudflare-deployment-2026-12-07`, and `origin/fix/termux-optional-eccodes`, remain in the shared Git object database and the verified recovery bundle. A single working tree cannot represent conflicting versions of the same path; those refs are retained rather than discarded.

## Reconciliation decisions

1. `docs/OSINT-SOURCE-ROADMAP.md`: resolved the backlog conflict using the recovered implementation-status version, retaining the non-conflicting text merged from the development line.
2. `scripts/package-boundaries.json`: after syncing the latest `origin/main`, unioned module and external-dependency declarations from both branch versions. All 227 merged package exports are represented exactly once across 165 groups and 10,146 module references; a static filesystem audit found zero missing module paths. The `external-media` group from main and the Copernicus/Landsat groups from the recovery branch are all retained.
3. `package.json` and `package-lock.json`: restored `@meri-imperiumi/eccodes-wasm` as an optional dependency for Android/Termux and removed the duplicate root `optionalDependencies` key from the lockfile. Root dependencies, devDependencies, optionalDependencies, and engines were compared.
4. `server/providers/local.js`: imported `swpcProxy` from the existing `space.js` export and removed duplicate direct OpenSky/CelesTrak registrations; their counted registrations remain.
5. `server/providers/local-receivers.test.mjs`: added an exactly-once composition assertion for OpenSky, CelesTrak, NOAA SWPC, and UCDP.
6. Research Archive lineage/integrity v2 changes were carried forward from the reviewed recovery worktree patch.
7. `.github/workflows/refresh-dependency-lock.yml` was removed from this integration tree because it granted `contents: write` and automatically committed and pushed a regenerated lockfile. The original branch refs remain available for historical inspection.
8. The latest `origin/main` (`496bece95`) was merged with a second merge commit. The two content conflicts were resolved by retaining the union of package-boundary groups and the reviewed provider registry, which keeps OpenSky/CelesTrak single-registration `withCount` composition and includes SWPC, UCDP, Copernicus, and Landsat adapters.

## Verification status

- Combined targeted provider/archive/bundled-JSON regression suite: **57 passed, 0 failed**. The bundled-JSON test uses a POSIX-compatible `git grep -E` expression.
- Prettier check on changed source, test, JSON, and documentation files: passed.
- `check-import-directions.mjs`: 1,731 modules and 101 portable entries checked; passed.
- `npm ci --dry-run --ignore-scripts --offline --no-audit`: passed without network access.
- Vite production build after syncing main: passed on Termux (`vite v6.4.6`, 1,847 modules transformed, 47.36 s). The build used isolated Android-native Rollup/esbuild optional binaries under `~/tmp/gev-build-deps`; the shared dependency tree itself remains untouched.
- `package.json`, `package-lock.json`, and `scripts/package-boundaries.json`: JSON parsing passed.
- Package export inventory after syncing main: 227 declared exports, 227 boundary exports, no missing or duplicate exports.
- Root package/lock dependency and engine comparison: passed.
- `git diff --check` and `git diff --cached --check`: passed before the final staging/commit; rerun after staging.
- `node --check` on the changed provider registry and composition test: passed.
- Changed-test validation: 51 test files were exercised with the repository Vue/catalog loaders. 50 files completed successfully. `src/ui/contextPanel.test.mjs` exhausted the Termux V8 heap: 422 tests passed and 4 were skipped before process-level OOM, including on an isolated run with a 3 GB heap. This is a device memory ceiling; GitHub CI must provide the final full validation.
- `git fsck --unreachable --no-reflogs --no-progress --no-dangling`: zero unreachable commits found.
- Full package-boundary build: **inconclusive**; stopped at the 180-second resource limit without producing a result.
- Full test run: stopped at 180 seconds after 7,001 tests were discovered: 5,653 passed, 6 failed, 1,339 cancelled, 3 skipped. One failure (`bundledJson.test.mjs`) was subsequently fixed and its file now passes 6/6. The four wind-worker tests still fail in this Android runtime; `aircraftIcons.test.mjs` fails because the installed `sharp` package cannot load Android ARM64 `libvips`. The full suite was not rerun after the bundled-JSON test correction.

## Deployment readiness check (2026-12-10)

- AWS identity is authenticated in account `246103328955`. In `eu-north-1`, read-only inventory found no Amplify apps, EC2 instances, API Gateway APIs, ECS clusters, ECR repositories, CloudFormation stacks, CloudFront distributions, or Route 53 zones. One unrelated/general Lambda (`lambdaf1`) and five S3 buckets exist, including the GEV-IF artifact/evidence/ML and Terraform-state buckets.
- EC2 `DescribeInstances` succeeded in `eu-north-1` and returned no instances; the same read was explicitly denied by an AWS Organizations SCP in the other 16 enabled regions. No EC2 create operation was attempted.
- Cloudflare account inventory found no active zones and no Tunnels. The existing Pages project and seven Access applications are Sentinel-X resources and were not changed. The `gev-research-api` Worker exists with a `staging` tag, but it is not the complete GEV Node/Vite app.
- A full GEV deployment remains blocked: the app requires its Node/Vite middleware runtime; there is no authorized/visible EC2 host, no Cloudflare zone for an Access-protected hostname, and no GEV Tunnel. A static Pages upload would omit the API middleware and is intentionally not treated as a successful deployment. No AWS or Cloudflare resources were mutated.

## Explicitly not done

- No commit or push was created.
- No GitHub PR was opened and no branch protection was changed.
- No AWS or Cloudflare resources, credentials, DNS, Workers, or deployments were changed.
- The pre-sync stash was not applied to the integration tree; it remains preserved as a separate ref and in the recovery bundle.
- `origin/main` was merged after fetching its current tip. The merged `package.json` retains ecCodes as an optional dependency; the lockfile dependency, devDependency, optionalDependency and engine inventories now match.

## Preservation bundle

A verified bundle and state patches are stored outside this worktree at:

`~/gev-recovery-preservation-2026-12-10/`

The updated bundle contains 31 refs, including this integration branch ref and all original local/remote refs. It was verified with `git bundle verify`; the current staged merge, unstaged edits, untracked manifest, and `MERGE_HEAD` were separately captured as integration patches and metadata. The earlier pre-integration bundle is also retained.
