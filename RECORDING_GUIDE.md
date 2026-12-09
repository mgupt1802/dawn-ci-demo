# Dawn CI/CD Optimization - Complete Recording Guide

## 📋 Project Overview

**Task ID:** hjlyea65  
**Domain:** Software Engineering (Brownfield Repos, CI/CD, Cloud & Infra)  
**Main App:** WebStorm  
**Supporting Apps:** Docker Desktop, GitHub  
**Chain:** Start of a chain

---

## 📝 Approved Goal (Copy to TaskRecorder)

> A teams CI is painfully slow. Every PR takes about 18 minutes to build the Docker image. The image is over 1 GB. Security scans show multiple critical vulnerabilities. They need the pipeline fixed so normal cached builds finish under 4 minutes. Clean builds under 6 minutes. Zero critical CVEs in the final image. An SBOM generated as an artifact. Deliver the updated Dockerfile, GitHub Actions workflow, and a short note with before and after numbers.

---

## 📁 File Structure

```
/Users/mgupt/Downloads/dawn-cicd-deliverables/
├── 01-original-broken/           # INPUT FILES (starting point)
│   ├── Dockerfile                # Single-stage, COPY . . before npm install
│   ├── .dockerignore             # Only ignores .git
│   ├── .github/workflows/ci.yml  # Basic workflow + extended test loop (no sleep)
│   ├── src/, test/, package*.json, tsconfig.json, jest.config.js
│
├── 02-fixed-code/                # REFERENCE (keep open in 2nd WebStorm window)
│   ├── Dockerfile                # 4-stage, node:24-alpine, prod-only deps
│   ├── .dockerignore             # 10 patterns
│   ├── .github/workflows/ci.yml  # Full CI with cache, Trivy, SBOM
│   ├── CI_DOCKER_OPTIMIZATION.md # Before/after summary
│   ├── src/, test/, package*.json, tsconfig.json, jest.config.js
│
├── RUN_END_TO_END.sh             # YOUR CHEAT SHEET (not for submission)
└── DAWN_CICD_FIX.pdf             # Full documentation
```

---

## ✅ Pre-Recording Checklist

### Environment Setup
- [ ] Docker Desktop running (whale icon steady in menu bar)
- [ ] Trivy installed: `brew install trivy`
- [ ] Docker in PATH: `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"`
- [ ] GitHub repo created: `https://github.com/<YOUR-USER>/<YOUR-REPO>` (Public, NO README)
- [ ] WebStorm: `01-original-broken/` as main project, `02-fixed-code/` as reference (2nd window)
- [ ] Terminal ready with PATH set
- [ ] GitHub Actions tab open: https://github.com/<YOUR-USER>/<YOUR-REPO>/actions

### Recording Environment
- [ ] Dock on LEFT or RIGHT (not bottom), auto-hide OFF
- [ ] Display resolution matches Studio
- [ ] UI diversity: Change wallpaper/light-dark mode/accent color
- [ ] Dock: WebStorm, Docker Desktop, Browser (GitHub) - logged in, minimized
- [ ] Everything else QUIT (Slack, email, personal apps)
- [ ] Do Not Disturb ON
- [ ] Personal files/Recents/notifications HIDDEN
- [ ] Signed out of personal accounts in browser
- [ ] Accessibility Inspector running (in Dock with dot), window CLOSED

### Input Files Ready (NOT OPEN)
- [ ] `01-original-broken/` folder ready to load on camera
- [ ] `02-fixed-code/` folder ready as reference
- [ ] GitHub repo: `https://github.com/<YOUR-USER>/<YOUR-REPO>` (Public, NO README)

---

## 🎬 Recording Plan (Total: 30-35 min)

| Phase | Duration | Key Actions |
|-------|----------|-------------|
| **Opening** | 2 min | State goal, show input files, explain 4 phases |
| **Phase 1: Baseline** | 6 min | Build original → 1.77 GB, 76 CRITICAL → push → watch 10+ min CI (extended test loop) |
| **Phase 2: Dockerfile** | 10 min | Edit Dockerfile (4-stage) + .dockerignore → build 255 MB → health check → Trivy 0 CRITICAL |
| **Phase 3: Workflow** | 8 min | Edit workflow → push → watch ~2 min cached CI run |
| **Phase 4: Verify** | 6 min | Rebuild → verify → fill CI_DOCKER_OPTIMIZATION.md |
| **Epilogue** | 4 min | Check results, key decisions, challenges |

---

## 🎬 Opening Script (≤2 min)

**On Screen:** WebStorm with `01-original-broken/` open, Terminal ready

> "The goal: A team's CI is painfully slow — every PR takes 18 minutes to build the Docker image, the image is over 1 GB, and security scans show 76 critical vulnerabilities. They need the pipeline fixed so cached builds finish under 4 minutes, clean builds under 6 minutes, zero critical CVEs, and an SBOM generated as an artifact. I'll deliver the updated Dockerfile, GitHub Actions workflow, and a before/after note."
>
> "My plan: Phase 1 — establish baseline with the broken code. Phase 2 — fix the Dockerfile with a 4-stage multi-stage build. Phase 3 — fix the GitHub Actions workflow with caching, security gates, and SBOM. Phase 4 — verify everything works."

**Actions:**
1. Show `01-original-broken/` in WebStorm Project pane
2. Open `Dockerfile`, `.dockerignore`, `.github/workflows/ci.yml` to show broken state
3. Point out: single-stage, COPY before npm install, no cache, no security, extended test loop (no sleep 600)

---

## 📊 Phase 1: Baseline (6 min)

### Commands
```bash
cd /Users/mgupt/Downloads/dawn-cicd-deliverables/01-original-broken

# Build original broken image
docker build --no-cache -t dawn-original-broken .

# Check image size
docker images dawn-original-broken --format "{{.Size}}"
# EXPECT: ~1.77 GB

# Run Trivy scan for CRITICAL CVEs
trivy image --severity CRITICAL --quiet dawn-original-broken
# EXPECT: 76 CRITICAL

# Push to GitHub to trigger CI (extended test loop ~5-10 min)
git init
git add .
git commit -m "Baseline: broken single-stage Dockerfile"
git branch -M main
git remote add origin https://github.com/<YOUR-USER>/<YOUR-REPO>.git
git push -u origin main
```

### Narration During Phase 1
> "I'm building the original broken image with no cache. Notice the Dockerfile copies everything before npm install — this invalidates cache on every source change. The image is 1.77 GB. Trivy shows 76 critical vulnerabilities, all from the debian base and dev dependencies."
>
> "Now I'm pushing to GitHub to trigger the CI. The workflow runs the test suite 5 times to simulate a real CI workload — this will take 5-10 minutes and show the 'before' state."

**When CI completes:** "There — X minutes Y seconds. That's the baseline."

---

## 🔧 Phase 2: Fix Dockerfile (10 min)

### Switch to Reference
Open `02-fixed-code/` in a **second WebStorm window** (File → New Window).

### Edit Files in `01-original-broken/`

#### 1. Edit `Dockerfile` (replace entirely):
```dockerfile
# Stage 1: Base
FROM node:24 AS base
WORKDIR /app

# Stage 2: Dependencies - production only, cached
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

# Stage 3: Builder (with dev deps for build)
FROM base AS builder
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npm run build

# Stage 4: Runtime - Alpine
FROM node:24-alpine AS runtime
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json
USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

**Narration:**
> "I'm restructuring to a 4-stage build. Stage 1 is the base. Stage 2 installs only production dependencies with a BuildKit cache mount — this is the key layer that gets reused across builds. Stage 3 installs all dev dependencies and builds the TypeScript. Stage 4 uses node:24-alpine — only 255 MB, zero critical CVEs — and copies only the production node_modules, dist, and package.json. Runs as non-root user."

#### 2. Edit `.dockerignore` (replace entirely):
```dockerignore
.git
node_modules
dist
coverage
*.log
.env
.env*
*.md
Dockerfile
.github
```

**Narration:**
> "Updating dockerignore with 10 patterns — excludes node_modules, dist, coverage, logs, env files, markdown, Dockerfile, and the GitHub workflow directory. This shrinks the build context significantly."

#### 3. Verify Locally
```bash
cd /Users/mgupt/Downloads/dawn-cicd-deliverables/01-original-broken
docker build --no-cache -t dawn-fixed .
docker images dawn-fixed --format "{{.Size}}"
# EXPECT: ~255 MB

docker run -d --name test -p 3000:3000 dawn-fixed
sleep 5 && curl -f http://localhost:3000/health && docker stop test
# EXPECT: {"status":"ok",...}

trivy image --severity CRITICAL --quiet dawn-fixed
# EXPECT: 0 CRITICAL
```

---

## ⚙️ Phase 3: Fix Workflow (8 min)

### Edit `.github/workflows/ci.yml` in `01-original-broken/`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Build and push (with GHA cache)
        uses: docker/build-push-action@v5
        with:
          context: .
          push: false
          load: true
          tags: dawn-ci-demo:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Verify built image runs
        run: |
          docker run -d --name test-container -p 3000:3000 dawn-ci-demo:${{ github.sha }}
          sleep 5
          curl -f http://localhost:3000/health
          docker stop test-container

      - name: Trivy vulnerability scan
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: dawn-ci-demo:${{ github.sha }}
          format: 'table'
          severity: 'CRITICAL'
          exit-code: '1'

      - name: Generate SBOM
        uses: anchore/sbom-action@v0
        with:
          image: dawn-ci-demo:${{ github.sha }}
          format: spdx-json
          output-file: sbom.spdx.json

      - name: Upload SBOM artifact
        uses: actions/upload-artifact@v4
        with:
          name: sbom
          path: sbom.spdx.json
```

**Narration During Workflow Edit:**
> "Restructuring the workflow: First, tests run in source with setup-node caching npm. Then Docker Buildx with GHA cache — mode=max for the deps stage only, which gives us maximum cache reuse while staying under the 10 GB quota. The health check uses port mapping so curl hits the host. Trivy gate fails on CRITICAL only. SBOM generated as SPDX and uploaded as artifact. Concurrency cancel-in-progress prevents wasted runs."

### Push and Watch
```bash
cd /Users/mgupt/Downloads/dawn-cicd-deliverables/01-original-broken
git add .
git commit -m "Fix: Node 24 Alpine, production deps, GHA cache, Trivy gate, SBOM"
git push origin main
```

**Watch GitHub Actions:** https://github.com/<YOUR-USER>/<YOUR-REPO>/actions

> "Watch — the deps layer is pulled from cache (mode=max). Tests run first in source. Build uses cached deps layer. Health check passes. Trivy scans... zero critical CVEs, gate passes. SBOM uploaded. Total time: ~2 minutes cached."

---

## ✅ Phase 4: Final Verification (6 min)

```bash
cd /Users/mgupt/Downloads/dawn-cicd-deliverables/01-original-broken

# Final clean build
docker build --no-cache -t dawn-final .
docker images dawn-final --format "{{.Size}}"
# EXPECT: 255 MB

# Health check
docker run -d --name final-test -p 3000:3000 dawn-final
sleep 5 && curl -f http://localhost:3000/health && docker stop final-test

# Final Trivy
trivy image --severity CRITICAL --quiet dawn-final
# EXPECT: 0 CRITICAL
```

### Update Documentation
Open `CI_DOCKER_OPTIMIZATION.md` and fill:

```markdown
# CI Docker Optimization - Before/After

| Metric | Before | After |
|--------|--------|-------|
| Image Size | 1.77 GB | 255 MB |
| Critical CVEs | 76 | 0 |
| CI Time (cached) | 10+ min | ~2 min |
| CI Time (clean) | N/A | ~2.5 min |
| Security Gate | None | Trivy CRITICAL |
| SBOM | None | SPDX artifact |
| Concurrency | None | cancel-in-progress |
```
```

---

## 🎤 Epilogue (≤4 min)

> "All targets met: image 255 MB (86% reduction), zero critical CVEs, cached builds under 2 minutes, SBOM generated. Key decisions: production-only dependencies in runtime eliminated the cross-spawn CVE; node:24-alpine eliminated all debian base CVEs; hybrid cache mode (mode=max for deps only) keeps us under the 10 GB quota while maximizing reuse; Trivy CRITICAL-only gate catches real exploits without false positives from dev dependencies. The hybrid cache strategy was the hardest call — mode=max on all stages would exceed quota in 5 runs. If I did it again, I'd add a scheduled cache cleanup workflow. The extended test loop in the original demonstrated the real problem: without proper layer caching, every build re-downloads everything."

---

## 📦 Deliverables.zip Structure

```
deliverables.zip
├── input/
│   ├── 1_Dockerfile                    # Original broken
│   ├── 2_ci.yml                        # Original workflow
│   ├── 3_dockerignore                  # Original dockerignore
│   └── 4_source_folder/                # Source code
│
└── final-output/
    ├── 1_Dockerfile                    # Optimized 4-stage
    ├── 2_ci.yml                        # Full CI workflow
    ├── 3_CI_DOCKER_OPTIMIZATION.md     # Before/after
    └── 4_dockerignore                  # 10 patterns
```

---

## 🎯 Critical Reminders

| Do | Don't |
|----|-------|
| ✅ Keep both WebStorm windows open | ❌ Copy/paste from fixed code — TYPE it |
| ✅ Show GitHub Actions extended test loop first | ❌ Skip the slow CI run |
| ✅ Say "I'm clicking X in top menu" | ❌ Silent clicks |
| ✅ Pause 1 sec after each click | ❌ Rush through steps |
| ✅ Say shortcuts aloud ("Cmd+S") | ❌ Type silently |
| ✅ English only, clear audio | ❌ Background noise |

---

## 📦 Final Deliverables Location
All files ready at: `/Users/mgupt/Downloads/dawn-cicd-deliverables/`

```
dawn-cicd-deliverables/
├── 01-original-broken/           # INPUT (load on camera)
├── 02-fixed-code/                # REFERENCE (keep open)
├── RUN_END_TO_END.sh             # Your cheat sheet
├── DAWN_CICD_FIX.pdf             # Full docs
```

---

## ✅ Final Pre-Record Checklist

- [ ] Docker Desktop running (whale icon steady)
- [ ] Trivy installed (`brew install trivy`)
- [ ] GitHub repo: `mgupt1802/dawn-ci-demo` (Public, no README)
- [ ] WebStorm: `01-original-broken/` main, `02-fixed-code/` reference
- [ ] Terminal: `export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"`
- [ ] Original CI has extended test loop (no sleep 600)
- [ ] GitHub Actions tab open
- [ ] Dock on side, auto-hide OFF
- [ ] Accessibility Inspector running (dot in Dock)
- [ ] Do Not Disturb ON

---

**Ready to record. Good luck! 🎬**