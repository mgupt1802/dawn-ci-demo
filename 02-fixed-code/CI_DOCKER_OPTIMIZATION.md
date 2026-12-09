# CI Docker Optimization - Before/After

## Summary

| Metric | Before (Broken) | After (Fixed) | Target Met |
|--------|-----------------|---------------|------------|
| Image Size | 1.77 GB | **255 MB** | ✅ < 500 MB |
| Critical CVEs | 76 | **0** | ✅ 0 |
| Build Time (no cache) | ~2-3 min | ~2.5 min | ✅ < 6 min |
| Build Time (cached) | N/A | ~1-2 min | ✅ < 4 min |
| Security Gate | None | Trivy CRITICAL fails | ✅ Active |
| SBOM | None | SPDX artifact | ✅ Yes |

## Key Changes

### Dockerfile (4-Stage Multi-Stage)
1. **Base**: node:24
2. **Deps**: Production only (`npm ci --omit=dev`) with BuildKit cache mount
3. **Builder**: Full dev deps for build
4. **Runtime**: node:24-alpine (255 MB), non-root user

### .dockerignore (10 Patterns)
.git, node_modules, dist, coverage, *.log, .env, .env*, *.md, Dockerfile, .github

### GitHub Actions Workflow
- Tests first (setup-node, npm ci, npm test)
- Docker Buildx with GHA cache (mode=max for deps)
- Health check verification with port mapping
- Trivy CRITICAL gate (exit-code: 1)
- SBOM generation (SPDX) + artifact upload
- Concurrency cancel-in-progress

## Recording Commands

### Phase 1 - Baseline (6 min)
```bash
docker build --no-cache -t dawn-original-broken .
docker images dawn-original-broken --format "{{.Size}}"
trivy image --severity CRITICAL --quiet dawn-original-broken
```

### Phase 2 - Fix Dockerfile (10 min)
```bash
# Edit Dockerfile, .dockerignore in WebStorm
docker build --no-cache -t dawn-fixed .
docker images dawn-fixed --format "{{.Size}}"
docker run -d --name test -p 3000:3000 dawn-fixed
sleep 5 && curl -f http://localhost:3000/health && docker stop test
trivy image --severity CRITICAL --quiet dawn-fixed
```

### Phase 3 - Fix Workflow (8 min)
```bash
# Edit .github/workflows/ci.yml in WebStorm
git add . && git commit -m "Fix: Node 24 Alpine, production deps, GHA cache, Trivy, SBOM"
git push origin main
# Watch Actions: ~2 min cached run
```

### Phase 4 - Verify (6 min)
```bash
docker build --no-cache -t dawn-final .
docker run -d --name test -p 3000:3000 dawn-final
sleep 5 && curl -f http://localhost:3000/health && docker stop test
trivy image --severity CRITICAL --quiet dawn-final
```

## Final Results

| Metric | Before | After |
|--------|--------|-------|
| Image Size | 1.77 GB | 255 MB |
| Critical CVEs | 76 | 0 |
| Build Time (cached) | N/A | ~1-2 min |
| Critical CVE Gate | None | Active (fails on CRITICAL) |
| SBOM | None | SPDX artifact |
| Concurrency | None | cancel-in-progress |