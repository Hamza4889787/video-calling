# 🧪 Authentication System Testing Guide

## 🚀 Quick Start

### 1. Start the Application
```bash
cd /home/noor/Documents/react native/frontend/my-app
npm start
```

### 2. Open the App
- Press `w` for web
- Press `i` for iOS
- Press `a` for Android
- Or scan QR code with Expo app

### 3. Navigate to Auth Screens

**In your code, to start with login screen:**
```tsx
// In src/app/_layout.tsx, add this to redirect to login
<Stack.Screen 
  name="(auth)" 
  options={{ headerShown: false }} 
  listeners={{
    transitionEnd: () => router.navigate('/(auth)/login')
  }} 
/>
```

Or manually navigate:
- Open browser console / Expo debugger
- Run: `router.navigate('/(auth)/login')`

---

## ✅ Test Cases

### Test 1: Login Validation
**Steps:**
1. Click "Sign In" without entering any data
2. Check console for validation errors
3. Enter invalid email (e.g., "test")
4. Check error: "Invalid email format"
5. Enter email but no password
6. Check error: "Password is required"
7. Enter email and password < 6 chars
8. Check error: "Password must be at least 6 characters"

**Expected Console Output:**
```
========== LOGIN ATTEMPT ==========
❌ Validation failed: { 
  email: 'Invalid email format',
  password: 'Password must be at least 6 characters'
}
```

---

### Test 2: Successful Login
**Steps:**
1. Enter email: `test@example.com`
2. Enter password: `password123`
3. Click "Sign In"
4. Watch for loading indicator
5. Check success alert

**Expected Console Output:**
```
========== LOGIN ATTEMPT ==========
📧 Email: test@example.com
🔐 Password: password123
⏳ Processing login...
✅ Login successful!
User Data: { email: 'test@example.com' }
```

---

### Test 3: Forgot Password
**Steps:**
1. On login page, click "Forgot Password?"
2. Leave email empty and click "Send Reset Link"
3. Check error alert
4. Enter invalid email, click "Send Reset Link"
5. Check error alert
6. Enter valid email: `test@example.com`
7. Click "Send Reset Link"
8. Check success alert
9. Click "Back to Login"

**Expected Console Output:**
```
🔑 Forgot Password - Email: test@example.com
⏳ Processing password reset request...
✅ Password reset email sent successfully!
User Email: test@example.com
➡️ Navigating back to login screen
```

---

### Test 4: Google Login
**Steps:**
1. On login page, click the Google button (red "G")
2. Watch for loading indicator
3. Check success alert

**Expected Console Output:**
```
🔵 Google Login Pressed
🔵 Google OAuth initiated
✅ Google login successful
```

---

### Test 5: Facebook Login
**Steps:**
1. On login page, click the Facebook button (blue "f")
2. Watch for loading indicator
3. Check success alert

**Expected Console Output:**
```
🔷 Facebook Login Pressed
🔷 Facebook OAuth initiated
✅ Facebook login successful
```

---

### Test 6: Apple Login
**Steps:**
1. On login page, click the Apple button (black "A")
2. Watch for loading indicator
3. Check success alert

**Expected Console Output:**
```
⬛ Apple Login Pressed
⬛ Apple OAuth initiated
✅ Apple login successful
```

---

### Test 7: Register - Validation
**Steps:**
1. Navigate to register page (click "Sign Up" on login)
2. Click "Create Account" without entering data
3. Check all error messages appear

**Expected Console Output:**
```
========== REGISTRATION ATTEMPT ==========
👤 Full Name: 
📧 Email: 
🔐 Password: 
🔐 Confirm Password: 
❌ Validation failed: {
  fullName: 'Full name is required',
  email: 'Email is required',
  password: 'Password is required',
  confirmPassword: 'Passwords do not match'
}
```

---

### Test 8: Register - Password Strength
**Steps:**
1. Navigate to register page
2. Enter full name: "John Doe"
3. Enter email: "john@example.com"
4. Try different passwords and watch strength indicator:
   - Type "123456" → Weak (numbers only)
   - Type "Abcdef123" → Fair
   - Type "Abc123!@#" → Strong (upper, lower, number, special)
5. Complete form with matching passwords
6. Click "Create Account"

**Expected Console Output:**
```
========== REGISTRATION ATTEMPT ==========
👤 Full Name: John Doe
📧 Email: john@example.com
🔐 Password: Abc123!@#
🔐 Confirm Password: Abc123!@#
⏳ Processing registration...
✅ Registration successful!
User Data: { 
  fullName: 'John Doe',
  email: 'john@example.com',
  passwordStrength: 'Strong'
}
```

---

### Test 9: Register - Password Mismatch
**Steps:**
1. Navigate to register page
2. Fill all fields
3. Enter password: "Password123"
4. Enter confirm password: "Password456" (different)
5. Click "Create Account"
6. Check error message

**Expected Console Output:**
```
❌ Validation failed: {
  confirmPassword: 'Passwords do not match'
}
```

---

### Test 10: Register - Google Signup
**Steps:**
1. On register page, click Google button
2. Watch for loading indicator
3. Check success alert

**Expected Console Output:**
```
🔵 Google Sign Up initiated
✅ Google signup successful
```

---

### Test 11: Navigation Between Screens
**Steps:**
1. On login page, click "Sign Up"
2. Verify register page loads
3. Click "Sign In" link on register page
4. Verify login page loads
5. Click "Forgot Password?"
6. Verify forgot password page loads
7. Click "Back" button
8. Verify login page loads

**Expected Console Output:**
```
➡️ Navigating to register screen
➡️ Navigating to login screen
➡️ Navigating back to login screen
```

---

## 🔍 How to View Console Logs

### Web
1. Press `F12` to open Developer Tools
2. Go to "Console" tab
3. You'll see all the logs with emojis

### iOS
1. In Expo app, shake device
2. Select "View logs in Chrome"
3. Open Chrome DevTools (F12)
4. Look at Console tab

### Android
1. In Expo app, shake device
2. Select "View logs in Chrome"
3. Open Chrome DevTools (F12)
4. Look at Console tab

---

## 📝 File Locations for Reference

```
src/
├── screens/auth/
│   ├── login.tsx          ← Login page implementation
│   ├── register.tsx       ← Register page implementation
│   └── forgot-password.tsx ← Forgot password implementation
│
├── components/auth/
│   ├── input-field.tsx    ← Input component
│   └── social-login-buttons.tsx ← Social buttons
│
└── utils/
    └── validation.ts      ← Validation logic
```

---

## 🐛 Debugging Tips

1. **Check Console First**
   - Most issues are logged to console
   - Look for error messages with ❌

2. **Check Input Values**
   - Type slowly and check what's being captured
   - Verify keyboard type is correct (email should show @ button)

3. **Check Styling**
   - If buttons don't appear, check dark/light mode
   - Colors should adapt to theme

4. **Check Navigation**
   - Use React Native debugger
   - Check `useRouter()` import is correct
   - Verify route names are correct: `/(auth)/login`, `/(auth)/register`, etc.

---

## 📊 Expected Results Summary

| Test Case | Status | Expected |
|-----------|--------|----------|
| Empty form validation | ✅ | Shows 4 errors |
| Invalid email | ✅ | Error message |
| Short password | ✅ | Error message |
| Valid login | ✅ | Success alert + console logs |
| Google login | ✅ | Success alert + console logs |
| Register form | ✅ | Accepts input |
| Password strength | ✅ | Shows indicator |
| Password mismatch | ✅ | Error message |
| Navigation | ✅ | Smooth transitions |
| Console logs | ✅ | All emojis visible |

---

## 🎯 Next: Backend Integration

To connect to a real backend:

1. **Create API client** (`src/utils/api.ts`)
2. **Replace simulation code** in login/register screens
3. **Add error handling** for network failures
4. **Store auth token** (AsyncStorage or Redux)
5. **Implement auth guard** for protected routes

Example:
```typescript
// Replace setTimeout with real API call
const response = await loginUser(email, password);
if (response.success) {
  // Store token
  // Navigate to home
} else {
  // Show error
}
```

---

**Happy Testing! 🎉**

Generated: 2026-06-03
