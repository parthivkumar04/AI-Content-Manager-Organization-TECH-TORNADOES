# CI/CD Pipeline Quick Reference

## 🚀 Quick Commands

### Run Locally Before Push

```bash
# Frontend
cd frontend
npm ci
npm run lint
npm test
npm run test:coverage
npm run build

# Backend
cd backend
npm ci
npm test
npm run test:coverage
```

## 📋 Pipeline Stages Checklist

- [ ] 1️⃣ **Build** - Compile applications
- [ ] 2️⃣ **Lint** - Check code quality
- [ ] 3️⃣ **Test** - Run unit tests
- [ ] 4️⃣ **Coverage** - Generate coverage reports
- [ ] 5️⃣ **Security** - Audit dependencies
- [ ] 6️⃣ **Deploy** - Deploy to environments (main only)
- [ ] 7️⃣ **Summary** - Show overall status

## ⏱️ Expected Durations

| Stage    | Timeout | Typical Duration |
|----------|---------|------------------|
| Build    | 15 min  | 3-5 min          |
| Lint     | 10 min  | 1-2 min          |
| Test     | 15 min  | 5-8 min          |
| Coverage | 15 min  | 6-10 min         |
| Security | 10 min  | 2-3 min          |
| Deploy   | 20 min  | 10-15 min        |
| Summary  | 5 min   | <1 min           |

## 🔧 Common Issues & Fixes

### Build Fails
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Tests Fail
```bash
# Run tests with verbose output
npm test -- --verbose

# Run specific test file
npm test -- path/to/test.test.js
```

### Lint Errors
```bash
# Auto-fix linting issues
npm run lint -- --fix
```

### Coverage Too Low
```bash
# Check coverage report
npm run test:coverage
open coverage/lcov-report/index.html
```

### Security Vulnerabilities
```bash
# Try automatic fix
npm audit fix

# Force fix (may break things)
npm audit fix --force

# Manual review
npm audit
```

## 📊 Current Test Stats

### Frontend
- **Test Suites:** 21
- **Total Tests:** 175
- **Coverage:** 67.17%

### Backend
- **Test Suites:** TBD
- **Total Tests:** TBD
- **Coverage:** TBD

## 🎯 Coverage Targets

| Metric     | Current | Target |
|------------|---------|--------|
| Statements | 66.44%  | 80%    |
| Branches   | 54.21%  | 70%    |
| Functions  | 66.28%  | 80%    |
| Lines      | 67.17%  | 80%    |

## 🔐 Environment Variables

### Backend Tests
```bash
MONGODB_URI=mongodb://localhost:27017/test-auth-db
JWT_SECRET=test-secret-key-for-ci
JWT_EXPIRES_IN=7d
NODE_ENV=test
```

## 📦 Artifacts

### Download Coverage Reports
1. Go to GitHub Actions
2. Click on workflow run
3. Scroll to "Artifacts" section
4. Download `coverage-report-frontend` or `coverage-report-backend`

### View Coverage Locally
```bash
# Frontend
cd frontend
npm run test:coverage
open coverage/lcov-report/index.html

# Backend
cd backend
npm run test:coverage
open coverage/lcov-report/index.html
```

## 🚨 Pipeline Status Badges

Add to your README.md:

```markdown
![CI/CD Pipeline](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/ci-cd.yml/badge.svg)
```

## 🔄 Workflow Triggers

### Automatic Triggers
- Push to `main` branch
- Push to `develop` branch
- Pull request to `main` branch

### Manual Trigger
1. Go to Actions tab
2. Select "CI/CD Pipeline"
3. Click "Run workflow"
4. Select branch
5. Click "Run workflow" button

## 💡 Pro Tips

1. **Run tests locally first** - Saves CI/CD time
2. **Use `npm ci` instead of `npm install`** - Faster and more reliable
3. **Check coverage before pushing** - Maintain quality
4. **Fix security issues promptly** - Don't let them accumulate
5. **Monitor pipeline duration** - Optimize slow stages
6. **Use meaningful commit messages** - Easier to track issues
7. **Keep dependencies updated** - Reduce security risks
8. **Review failed logs carefully** - Often shows exact issue

## 📞 Getting Help

### Pipeline Fails
1. Check the failed stage logs
2. Look for error messages (usually in red)
3. Try reproducing locally
4. Check this documentation
5. Ask team for help

### Where to Find Logs
```
GitHub → Actions → Select Run → Click Failed Job → Expand Failed Step
```

## 🎓 Learning Resources

- [GitHub Actions Docs](https://docs.github.com/en/actions)
- [Jest Testing](https://jestjs.io/docs/getting-started)
- [ESLint Rules](https://eslint.org/docs/rules/)
- [npm Audit](https://docs.npmjs.com/cli/v8/commands/npm-audit)

## 📈 Monitoring

### Key Metrics to Watch
- ✅ Pipeline success rate
- ⏱️ Average execution time
- 📊 Test coverage trend
- 🔒 Security vulnerabilities count
- 🐛 Failed test count

### Weekly Review Checklist
- [ ] Check pipeline success rate
- [ ] Review failed runs
- [ ] Update dependencies
- [ ] Fix security vulnerabilities
- [ ] Improve test coverage
- [ ] Optimize slow stages

## 🔗 Quick Links

- [Pipeline Configuration](.github/workflows/ci-cd.yml)
- [Full Documentation](.github/workflows/README.md)
- [Pipeline Flow Diagram](.github/workflows/PIPELINE_FLOW.md)
- [Frontend Tests](../../frontend/src/__tests__)
- [Backend Tests](../../backend/src/__tests__)
- [Coverage Analysis](../../frontend/COVERAGE_ANALYSIS.md)
