# CI/CD Pipeline Flow Diagram

## 🔄 Complete Pipeline Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                         TRIGGER EVENT                            │
│  • Push to main/develop  • Pull Request to main                 │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    1️⃣ BUILD STAGE (15 min)                      │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐              ┌──────────────────┐        │
│  │   FRONTEND       │              │    BACKEND       │        │
│  ├──────────────────┤              ├──────────────────┤        │
│  │ • Checkout code  │              │ • Checkout code  │        │
│  │ • Setup Node 20  │              │ • Setup Node 20  │        │
│  │ • npm ci         │              │ • npm ci         │        │
│  │ • npm run build  │              │ • npm run build  │        │
│  │ • Upload dist/   │              │                  │        │
│  └──────────────────┘              └──────────────────┘        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    2️⃣ LINT STAGE (10 min)                       │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐              ┌──────────────────┐        │
│  │   FRONTEND       │              │    BACKEND       │        │
│  ├──────────────────┤              ├──────────────────┤        │
│  │ • npm ci         │              │ • npm ci         │        │
│  │ • npm run lint   │              │ • npm run lint   │        │
│  │ • Check errors   │              │ • Check errors   │        │
│  └──────────────────┘              └──────────────────┘        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    3️⃣ TEST STAGE (15 min)                       │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐              ┌──────────────────┐        │
│  │   FRONTEND       │              │    BACKEND       │        │
│  ├──────────────────┤              ├──────────────────┤        │
│  │ • npm ci         │              │ • Start MongoDB  │        │
│  │ • npm test       │              │ • npm ci         │        │
│  │ • 175 tests      │              │ • npm test       │        │
│  │ • Jest + RTL     │              │ • Jest + Super   │        │
│  └──────────────────┘              └──────────────────┘        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  4️⃣ COVERAGE STAGE (15 min)                     │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐              ┌──────────────────┐        │
│  │   FRONTEND       │              │    BACKEND       │        │
│  ├──────────────────┤              ├──────────────────┤        │
│  │ • npm ci         │              │ • Start MongoDB  │        │
│  │ • test:coverage  │              │ • npm ci         │        │
│  │ • Generate lcov  │              │ • test:coverage  │        │
│  │ • Upload report  │              │ • Upload report  │        │
│  │ • 67.17% lines   │              │                  │        │
│  └──────────────────┘              └──────────────────┘        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  5️⃣ SECURITY STAGE (10 min)                     │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐              ┌──────────────────┐        │
│  │   FRONTEND       │              │    BACKEND       │        │
│  ├──────────────────┤              ├──────────────────┤        │
│  │ • npm ci         │              │ • npm ci         │        │
│  │ • npm audit      │              │ • npm audit      │        │
│  │ • Check vulns    │              │ • Check vulns    │        │
│  │ • Save report    │              │ • Save report    │        │
│  └──────────────────┘              └──────────────────┘        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
                    ┌────┴────┐
                    │ main?   │
                    └────┬────┘
                         │ Yes
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  6️⃣ DEPLOYMENT STAGE (20 min)                   │
│                      (main branch only)                          │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 1. Download Build Artifacts                              │  │
│  └──────────────────────────────────────────────────────────┘  │
│                           ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 2. Deploy Backend to Staging                             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                           ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 3. Deploy Frontend to Staging                            │  │
│  └──────────────────────────────────────────────────────────┘  │
│                           ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 4. Run Integration Tests on Staging                      │  │
│  └──────────────────────────────────────────────────────────┘  │
│                           ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 5. Deploy Backend to Production                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                           ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 6. Deploy Frontend to Production                         │  │
│  └──────────────────────────────────────────────────────────┘  │
│                           ▼                                      │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ 7. Send Notifications (Success/Failure)                  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  7️⃣ SUMMARY STAGE (Always)                      │
├─────────────────────────────────────────────────────────────────┤
│  • Display all stage results                                    │
│  • Build: ✅  Lint: ✅  Test: ✅                                │
│  • Coverage: ✅  Security: ✅                                   │
│  • Overall Status: SUCCESS / FAILURE                            │
└─────────────────────────────────────────────────────────────────┘
```

## 📊 Stage Dependencies

```
Build
  ↓
Lint (depends on Build)
  ↓
Test (depends on Lint)
  ↓
Coverage (depends on Test)
  ↓
Security (depends on Coverage)
  ↓
Deploy (depends on Security, main branch only)
  ↓
Summary (always runs, depends on all)
```

## ⚡ Parallel Execution

Each stage (except Deploy and Summary) uses **matrix strategy** to run frontend and backend jobs in parallel:

```
┌─────────────┐     ┌─────────────┐
│  Frontend   │     │   Backend   │
│    Job      │ ║   │    Job      │
└─────────────┘     └─────────────┘
     Parallel Execution
```

## 🎯 Success Criteria

For the pipeline to succeed:

1. ✅ **Build:** Both frontend and backend build successfully
2. ✅ **Lint:** No linting errors in either component
3. ✅ **Test:** All 175+ tests pass
4. ✅ **Coverage:** Coverage reports generated successfully
5. ✅ **Security:** No high-severity vulnerabilities
6. ✅ **Deploy:** (main only) Successful deployment to staging and production

## ⏱️ Total Pipeline Duration

**Typical execution time:**
- **Parallel stages:** ~15 minutes (longest stage)
- **Deploy stage:** ~20 minutes (main branch only)
- **Total (develop):** ~15-20 minutes
- **Total (main):** ~35-40 minutes

## 🔄 Branch-Specific Behavior

### Develop Branch
```
Build → Lint → Test → Coverage → Security → Summary
```

### Main Branch
```
Build → Lint → Test → Coverage → Security → Deploy → Summary
```

### Pull Requests
```
Build → Lint → Test → Coverage → Security → Summary
(Same as develop, no deployment)
```

## 📦 Artifacts Generated

| Stage    | Artifact                  | Retention | Size (approx) |
|----------|---------------------------|-----------|---------------|
| Build    | frontend-build            | 1 day     | ~2-5 MB       |
| Coverage | coverage-report-frontend  | 7 days    | ~1-2 MB       |
| Coverage | coverage-report-backend   | 7 days    | ~1-2 MB       |

## 🚨 Failure Handling

```
Stage Fails
    ↓
Pipeline Stops
    ↓
Summary Stage Runs (shows failure)
    ↓
Notification Sent
    ↓
Developer Fixes Issue
    ↓
Push/PR Updated
    ↓
Pipeline Restarts
```

## 💡 Key Features

1. **Matrix Strategy:** Parallel execution for frontend/backend
2. **Caching:** npm dependencies cached for faster builds
3. **Artifacts:** Build outputs and coverage reports preserved
4. **Services:** MongoDB for backend testing
5. **Conditional Deploy:** Only on main branch
6. **Always Summary:** Status report even on failure
7. **Timeouts:** Prevent hanging jobs
8. **Security:** Automated vulnerability scanning
