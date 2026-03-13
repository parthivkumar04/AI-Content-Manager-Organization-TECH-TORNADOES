# Quick Reference Card - Admin Console Fix

## 🚨 Problem
"Error: Unauthorized" when accessing Admin Console

## ✅ Solution
**Log out and log in again**

---

## 🔧 Tools Available

### 1. Token Diagnostics (UI)
- **Location:** Admin Console page, bottom-right corner
- **Button:** 🔍 Token Diagnostics
- **Shows:** Token payload, expiration, role info

### 2. Check User Role (CLI)
```bash
# View role
node src/utils/checkUserRole.js <username>

# Update role
node src/utils/checkUserRole.js <username> admin
```

### 3. Decode Token (CLI)
```bash
node src/utils/decodeToken.js <your-jwt-token>
```

### 4. WhoAmI Endpoint (API)
```bash
curl -X GET http://localhost:5050/api/admin/whoami \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 5. Browser Console Check
```javascript
const token = localStorage.getItem('token');
const payload = JSON.parse(atob(token.split('.')[1]));
console.log('Role:', payload.role);
```

---

## 📋 Common Commands

### Check if user is admin
```bash
node src/utils/checkUserRole.js username
```

### Make user admin
```bash
node src/utils/checkUserRole.js username admin
```

### Check token contents
```bash
node src/utils/decodeToken.js <token>
```

### Test admin access
```bash
curl -X GET http://localhost:5050/api/admin/health/overview \
  -H "Authorization: Bearer <token>"
```

---

## 🎯 Quick Diagnostics

### Step 1: Check Token Role
Open browser console (F12):
```javascript
JSON.parse(atob(localStorage.getItem('token').split('.')[1])).role
```

### Step 2: Check Database Role
In backend directory:
```bash
node src/utils/checkUserRole.js <username>
```

### Step 3: Compare
- If different → Log out and log in
- If same and not "admin" → Update role, then log out/in

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `FIX_ADMIN_ACCESS.md` | Quick 30-second fix guide |
| `ADMIN_CONSOLE_TROUBLESHOOTING.md` | Detailed troubleshooting |
| `ADMIN_CONSOLE_FIX.md` | Technical details |
| `CHANGES_SUMMARY.md` | All changes made |
| `VISUAL_GUIDE.md` | What you'll see |
| `QUICK_REFERENCE.md` | This file |

---

## 🔍 What to Look For

### Backend Logs
```
[RBAC] Checking permissions: { user: 'admin', userRole: 'admin', ... }
[RBAC] Permission granted for admin
```

### Error Messages
```
Forbidden: insufficient permissions (Your role: viewer, Required: admin)
```

### Token Diagnostics
- Green badge = admin ✅
- Yellow badge = not admin ⚠️
- Red background = error ❌

---

## ⚡ One-Liners

### Get your token role
```javascript
JSON.parse(atob(localStorage.getItem('token').split('.')[1])).role
```

### Check if token is expired
```javascript
new Date(JSON.parse(atob(localStorage.getItem('token').split('.')[1])).exp * 1000) < new Date()
```

### Get token expiration date
```javascript
new Date(JSON.parse(atob(localStorage.getItem('token').split('.')[1])).exp * 1000).toLocaleString()
```

---

## 🎓 Remember

1. **JWT tokens are stateless** - they don't update automatically
2. **Role is in the token** - not fetched from database on each request
3. **Log out/in after role changes** - to get a new token
4. **Use the tools** - they're there to help you debug

---

## 🆘 Still Stuck?

1. Click "🔍 Token Diagnostics" button
2. Check backend logs for `[RBAC]` messages
3. Run `node src/utils/checkUserRole.js <username>`
4. Read `ADMIN_CONSOLE_TROUBLESHOOTING.md`

---

## 📞 Quick Support Checklist

- [ ] Tried logging out and back in?
- [ ] Checked token role matches database role?
- [ ] Token not expired?
- [ ] Backend server running?
- [ ] Checked backend logs?
- [ ] Used Token Diagnostics button?

---

**Most issues are solved by logging out and logging back in!** 🎉
