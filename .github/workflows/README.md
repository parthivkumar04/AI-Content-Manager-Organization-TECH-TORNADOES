# CI/CD Pipeline Documentation

## 🚀 Overview

This CI/CD pipeline automates the build, test, and deployment process for both frontend and backend components of the application.

## 📋 Pipeline Stages

### 1️⃣ Build Stage
**Purpose:** Compile and build both frontend and backend applications

**Actions:**
- Checkout code from repository
- Setup Node.js environment (v20)
- Install dependencies using `npm ci`
- Build applications
- Upload frontend build artifacts

**Matrix Strategy:** Runs in parallel for `frontend` and `backend`

**Timeout:** 15 minutes

---

### 2️⃣ Lint Stage
**Purpose:** Ensure code quality and consistency

**Actions:**
- Run ESLint on both frontend and backend
- Check for code style violations
- Enforce coding standards

**Dependencies:** Requires Build stage to complete

**Matrix Strategy:** Runs in parallel for `frontend` and `backend`

**Timeout:** 10 minutes

---

### 3️⃣ Test Stage
**Purpose:** Run unit and integration tests

**Actions:**
- **Frontend:** Run Jest tests with React Testing Library
- **Backend:** Run Jest tests with MongoDB in-memory server

**Services:**
- MongoDB 7 (for backend tests)

**Environment Variables (Backend):**
```
MONGODB_URI: mongodb://localhost:27017/test-auth-db
JWT_SECRET: test-secret-key-for-ci
JWT_EXPIRES_IN: 7d
NODE_ENV: test
```

**Dependencies:** Requires Lint stage to complete

**Matrix Strategy:** Runs in parallel for `frontend` and `backend`

**Timeout:** 15 minutes

---

### 4️⃣ Coverage Stage
**Purpose:** Generate and analyze test coverage reports

**Actions:**
- Run tests with coverage enabled
- Generate coverage reports (lcov, html)
- Upload coverage artifacts
- Display coverage summary

**Coverage Reports Location:**
- Frontend: `frontend/coverage/`
- Backend: `backend/coverage/`

**Artifacts Retention:** 7 days

**Dependencies:** Requires Test stage to complete

**Matrix Strategy:** Runs in parallel for `frontend` and `backend`

**Timeout:** 15 minutes

---

### 5️⃣ Security Audit Stage
**Purpose:** Identify security vulnerabilities in dependencies

**Actions:**
- Run `npm audit` with high severity threshold
- Check for known vulnerabilities
- Generate audit reports

**Dependencies:** Requires Coverage stage to complete

**Matrix Strategy:** Runs in parallel for `frontend` and `backend`

**Timeout:** 10 minutes

---

### 6️⃣ Deployment Stage
**Purpose:** Deploy applications to staging and production

**Conditions:**
- Only runs on `main` branch
- Requires all previous stages to pass

**Actions:**
1. Download build artifacts
2. Deploy backend to staging
3. Deploy frontend to staging
4. Run integration tests on staging
5. Deploy backend to production
6. Deploy frontend to production
7. Send deployment notifications

**Timeout:** 20 minutes

---

### 7️⃣ Summary Stage
**Purpose:** Provide overall pipeline status

**Actions:**
- Display status of all stages
- Determine overall success/failure
- Provide quick overview

**Condition:** Always runs (even if previous stages fail)

---

## 🔧 Configuration

### Triggers

**Push Events:**
```yaml
branches: [main, develop]
```

**Pull Request Events:**
```yaml
branches: [main]
```

### Node.js Version
- **Version:** 20.x
- **Cache:** npm dependencies

### Timeouts
- Build: 15 minutes
- Lint: 10 minutes
- Test: 15 minutes
- Coverage: 15 minutes
- Security: 10 minutes
- Deploy: 20 minutes

---

## 📊 Test Coverage

### Current Coverage (Frontend)
- **Statements:** 66.44%
- **Branches:** 54.21%
- **Functions:** 66.28%
- **Lines:** 67.17%

### Viewing Coverage Reports

After pipeline completion, download coverage artifacts:
1. Go to Actions tab
2. Select the workflow run
3. Download `coverage-report-frontend` or `coverage-report-backend`
4. Open `lcov-report/index.html` in a browser

---

## 🔐 Required Secrets

Add these secrets in GitHub repository settings:

### For Deployment (Optional)
```
# Add deployment-specific secrets here
# Examples:
# - AWS_ACCESS_KEY_ID
# - AWS_SECRET_ACCESS_KEY
# - NETLIFY_AUTH_TOKEN
# - VERCEL_TOKEN
# - SSH_PRIVATE_KEY
```

---

## 🚨 Troubleshooting

### Build Failures

**Issue:** Dependencies installation fails
```bash
# Solution: Clear npm cache
npm cache clean --force
```

**Issue:** Build artifacts not found
```bash
# Solution: Check if build script exists in package.json
npm run build --if-present
```

### Test Failures

**Issue:** MongoDB connection timeout
```bash
# Solution: Increase health check timeout in services
--health-timeout 10s
```

**Issue:** Frontend tests fail
```bash
# Solution: Ensure all test dependencies are installed
npm ci
```

### Coverage Issues

**Issue:** Coverage report not generated
```bash
# Solution: Check if test:coverage script exists
npm run test:coverage
```

### Security Audit Warnings

**Issue:** High severity vulnerabilities found
```bash
# Solution: Update dependencies
npm audit fix
```

---

## 📝 Local Testing

### Run Pipeline Stages Locally

**Build:**
```bash
cd frontend && npm ci && npm run build
cd backend && npm ci && npm run build
```

**Lint:**
```bash
cd frontend && npm run lint
cd backend && npm run lint
```

**Test:**
```bash
cd frontend && npm test
cd backend && npm test
```

**Coverage:**
```bash
cd frontend && npm run test:coverage
cd backend && npm run test:coverage
```

**Security Audit:**
```bash
cd frontend && npm audit --audit-level=high
cd backend && npm audit --audit-level=high
```

---

## 🎯 Best Practices

1. **Always run tests locally** before pushing
2. **Keep dependencies updated** to avoid security issues
3. **Write meaningful commit messages** for better tracking
4. **Review coverage reports** to maintain code quality
5. **Fix security vulnerabilities** promptly
6. **Monitor pipeline execution times** and optimize if needed

---

## 📈 Pipeline Optimization Tips

1. **Use caching** for node_modules (already implemented)
2. **Run jobs in parallel** using matrix strategy (already implemented)
3. **Set appropriate timeouts** to prevent hanging jobs
4. **Upload only necessary artifacts** to save storage
5. **Use conditional steps** to skip unnecessary work

---

## 🔄 Continuous Improvement

### Planned Enhancements
- [ ] Add E2E tests with Playwright/Cypress
- [ ] Integrate code quality tools (SonarQube, CodeClimate)
- [ ] Add performance testing
- [ ] Implement blue-green deployment
- [ ] Add rollback mechanism
- [ ] Integrate with monitoring tools (Sentry, DataDog)
- [ ] Add automated changelog generation
- [ ] Implement semantic versioning

---

## 📞 Support

For issues or questions about the CI/CD pipeline:
1. Check this documentation
2. Review GitHub Actions logs
3. Contact the DevOps team
4. Create an issue in the repository

---

## 📚 Additional Resources

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Jest Documentation](https://jestjs.io/)
- [ESLint Documentation](https://eslint.org/)
- [npm audit Documentation](https://docs.npmjs.com/cli/v8/commands/npm-audit)
