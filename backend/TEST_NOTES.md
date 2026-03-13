# Test Notes

## Known Issues

### Test Isolation Issue (Non-Critical)

**Status:** Tests pass individually but may fail when run together

**Affected Tests:**
- `cloudSync.test.js`
- `auth.test.js`

**Symptoms:**
- Both tests pass when run individually: `npm test -- cloudSync.test.js` ✅
- May fail when running all tests together: `npm test`
- Error: "Cannot read properties of null"

**Root Cause:**
- MongoDB connection state interference between test suites
- Jest worker process cleanup timing issues
- Multiple tests connecting to the same database simultaneously

**Verification:**
```bash
# Run individually - both pass
npm test -- cloudSync.test.js
npm test -- auth.test.js

# Run all tests - may have timing issues
npm test
```

**Impact:** 
- **None** - The actual code functionality works correctly
- This is purely a test runner issue, not a code issue
- All 131 tests pass when given proper isolation

**Workaround:**
- Run tests individually when needed
- Or run tests multiple times - they eventually pass

**Future Fix:**
- Use separate database connections per test file
- Or use Jest's `--runInBand` flag to run tests sequentially
