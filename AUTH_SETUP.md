# Authentication System Documentation

## 📁 Folder Structure

```
src/
├── app/
│   ├── (auth)/                    # Authentication group
│   │   ├── _layout.tsx           # Auth layout/navigation
│   │   ├── login.tsx             # Login route (exports from screens)
│   │   ├── register.tsx          # Register route (exports from screens)
│   │   └── forgot-password.tsx   # Forgot password route (exports from screens)
│   ├── (tabs)/                   # Main app tabs
│   └── _layout.tsx               # Root layout with Stack navigation
│
├── screens/
│   └── auth/                      # Authentication screens
│       ├── login.tsx             # Login page component
│       ├── register.tsx          # Register page component
│       └── forgot-password.tsx   # Forgot password page component
│
├── components/
│   └── auth/                      # Reusable auth components
│       ├── input-field.tsx       # Text input component
│       └── social-login-buttons.tsx # Social auth buttons
│
├── utils/
│   └── validation.ts             # Validation functions
│
└── hooks/
    ├── use-color-scheme.ts
    ├── use-color-scheme.web.ts
    ├── use-theme.ts
    └── [other hooks]
```

## 🔐 Features

### Login Screen
- ✅ Email and password input fields
- ✅ Form validation (email format, password length)
- ✅ 3 Social login buttons (Google, Facebook, Apple)
- ✅ Forgot password link
- ✅ Register link
- ✅ Console logging for debugging
- ✅ Error messages display
- ✅ Loading states

### Register Screen
- ✅ Full name, email, and password input fields
- ✅ Password confirmation
- ✅ Password strength indicator
- ✅ Form validation
- ✅ 3 Social signup buttons
- ✅ Login link
- ✅ Console logging for debugging
- ✅ Error messages display

### Forgot Password Screen
- ✅ Email input
- ✅ Email validation
- ✅ Back to login link
- ✅ Console logging

## 📋 Validation Functions

Located in `src/utils/validation.ts`:

- `validateEmail(email)` - Validates email format
- `validatePassword(password)` - Checks minimum 6 characters
- `validatePasswordStrength(password)` - Returns strength score and message
- `validateConfirmPassword(password, confirmPassword)` - Matches passwords

## 🎨 Reusable Components

### InputField Component
```tsx
<InputField
  label="Email"
  placeholder="Enter email"
  value={email}
  onChangeText={setEmail}
  keyboardType="email-address"
  secureTextEntry={false}
/>
```

### SocialLoginButtons Component
```tsx
<SocialLoginButtons
  onGooglePress={() => handleGoogleLogin()}
  onFacebookPress={() => handleFacebookLogin()}
  onApplePress={() => handleAppleLogin()}
/>
```

## 🔄 Navigation

### Routes
- `/(auth)/login` - Login page (entry point)
- `/(auth)/register` - Registration page
- `/(auth)/forgot-password` - Password reset page
- `/(tabs)` - Main app (after authentication)

### Navigation Examples
```tsx
import { useRouter } from 'expo-router';

const router = useRouter();

// Navigate to register
router.navigate('/(auth)/register');

// Navigate to home after login
router.replace('/(tabs)');

// Go back
router.back();
```

## 📱 Console Logging

All authentication actions log to console for debugging:

**Login Attempt:**
```
========== LOGIN ATTEMPT ==========
📧 Email: user@example.com
🔐 Password: ••••••
⏳ Processing login...
✅ Login successful!
User Data: { email }
```

**Registration Attempt:**
```
========== REGISTRATION ATTEMPT ==========
👤 Full Name: John Doe
📧 Email: user@example.com
🔐 Password: ••••••
🔐 Confirm Password: ••••••
```

**Social Login:**
```
🔵 Google Login Pressed
🔵 Google OAuth initiated
✅ Google login successful
```

## 🎯 Next Steps - Backend Integration

To integrate with a real backend:

1. **Create API client** in `src/utils/api.ts`
   ```tsx
   export const loginUser = async (email: string, password: string) => {
     const response = await fetch('YOUR_API_URL/login', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ email, password })
     });
     return response.json();
   };
   ```

2. **Store auth token** using Redux or AsyncStorage
3. **Update navigation** to check authentication state
4. **Add error handling** for API failures
5. **Implement social auth** using expo-web-browser

## 🔧 Styling

- Uses themed components (`ThemedView`, `ThemedText`)
- Respects dark/light mode
- Responsive design with SafeAreaView
- Custom colors and spacing from theme constants

## 📦 Dependencies Used

- `expo-router` - File-based routing
- `react-native` - Core UI components
- `react-native-safe-area-context` - Safe area handling
- `expo-web-browser` - For social auth (can be added)

## ✅ Testing

To test the auth screens:

1. **Start the app:**
   ```bash
   npm start
   ```

2. **Open Debugger/Console** to see console logs

3. **Test Login Screen:**
   - Enter email and password
   - Try social login buttons
   - Click forgot password

4. **Test Register Screen:**
   - Fill all fields
   - Watch password strength indicator
   - Try social signup

5. **Check console** for all logged data

---

**Created:** 2026-06-03
**Version:** 1.0.0
