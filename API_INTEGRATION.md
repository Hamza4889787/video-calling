/**
 * API Integration Template
 * 
 * Replace the setTimeout simulation code with actual API calls
 * This is a template for integrating with your backend
 */

// ============================================
// 1. SETUP API CLIENT
// ============================================

// File: src/utils/api.ts

const API_URL = 'https://your-api-url.com/api';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

interface RegisterResponse {
  user: {
    id: string;
    email: string;
    name: string;
  };
  token: string;
}

// Login API call
export const loginUser = async (
  email: string,
  password: string
): Promise<ApiResponse<LoginResponse>> => {
  try {
    console.log('📡 Sending login request to:', `${API_URL}/auth/login`);
    
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password } as LoginRequest),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Login failed:', data.error);
      return {
        success: false,
        error: data.error || 'Login failed',
      };
    }

    console.log('✅ Login successful:', data);
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('❌ Network error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

// Register API call
export const registerUser = async (
  fullName: string,
  email: string,
  password: string
): Promise<ApiResponse<RegisterResponse>> => {
  try {
    console.log('📡 Sending register request to:', `${API_URL}/auth/register`);
    
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fullName, email, password } as RegisterRequest),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Registration failed:', data.error);
      return {
        success: false,
        error: data.error || 'Registration failed',
      };
    }

    console.log('✅ Registration successful:', data);
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('❌ Network error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

// Forgot Password API call
export const requestPasswordReset = async (
  email: string
): Promise<ApiResponse<{ message: string }>> => {
  try {
    console.log('📡 Sending password reset request to:', `${API_URL}/auth/forgot-password`);
    
    const response = await fetch(`${API_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Password reset request failed:', data.error);
      return {
        success: false,
        error: data.error || 'Failed to send reset email',
      };
    }

    console.log('✅ Password reset email sent:', data);
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('❌ Network error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

// ============================================
// 2. UPDATE LOGIN SCREEN
// ============================================

/*
// File: src/screens/auth/login.tsx
// Replace the setTimeout section with:

const handleLogin = async () => {
  console.log('========== LOGIN ATTEMPT ==========');
  console.log('📧 Email:', email);
  console.log('🔐 Password:', password);

  // Validation
  const newErrors = { email: '', password: '' };

  if (!email.trim()) {
    newErrors.email = 'Email is required';
  } else if (!validateEmail(email)) {
    newErrors.email = 'Invalid email format';
  }

  if (!password.trim()) {
    newErrors.password = 'Password is required';
  } else if (!validatePassword(password)) {
    newErrors.password = 'Password must be at least 6 characters';
  }

  setErrors(newErrors);

  if (newErrors.email || newErrors.password) {
    console.log('❌ Validation failed:', newErrors);
    return;
  }

  setLoading(true);
  console.log('⏳ Processing login...');

  try {
    // CHANGE: Replace setTimeout with actual API call
    const response = await loginUser(email, password);
    
    if (response.success && response.data) {
      console.log('✅ Login successful!');
      console.log('User Data:', response.data.user);
      
      // Store token (implement token storage)
      // await storeAuthToken(response.data.token);
      
      setLoading(false);
      Alert.alert('Success', `Welcome back, ${response.data.user.name}!`);
      router.replace('/(tabs)');
    } else {
      throw new Error(response.error || 'Login failed');
    }
  } catch (error) {
    console.error('❌ Login error:', error);
    setLoading(false);
    Alert.alert('Error', error instanceof Error ? error.message : 'Login failed');
  }
};
*/

// ============================================
// 3. STORE & RETRIEVE AUTH TOKEN
// ============================================

/*
// File: src/utils/storage.ts
// Create secure token storage

import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

export const storeAuthToken = async (token: string) => {
  try {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
    console.log('✅ Auth token stored');
  } catch (error) {
    console.error('❌ Failed to store auth token:', error);
  }
};

export const getAuthToken = async (): Promise<string | null> => {
  try {
    const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
    return token;
  } catch (error) {
    console.error('❌ Failed to retrieve auth token:', error);
    return null;
  }
};

export const clearAuthToken = async () => {
  try {
    await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
    console.log('✅ Auth token cleared');
  } catch (error) {
    console.error('❌ Failed to clear auth token:', error);
  }
};
*/

// ============================================
// 4. CREATE AUTH CONTEXT (OPTIONAL)
// ============================================

/*
// File: src/context/auth-context.tsx

import React, { createContext, useState, useEffect } from 'react';
import { getAuthToken, clearAuthToken } from '@/utils/storage';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    const checkAuth = async () => {
      const storedToken = await getAuthToken();
      if (storedToken) {
        setToken(storedToken);
        // Optionally fetch user profile
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await loginUser(email, password);
    if (response.success && response.data) {
      setToken(response.data.token);
      setUser(response.data.user);
      await storeAuthToken(response.data.token);
    } else {
      throw new Error(response.error);
    }
  };

  const register = async (fullName: string, email: string, password: string) => {
    const response = await registerUser(fullName, email, password);
    if (response.success && response.data) {
      setToken(response.data.token);
      setUser(response.data.user);
      await storeAuthToken(response.data.token);
    } else {
      throw new Error(response.error);
    }
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    await clearAuthToken();
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
*/

// ============================================
// 5. IMPLEMENT AUTH GUARD
// ============================================

/*
// File: src/app/_layout.tsx
// Check authentication and redirect appropriately

import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { getAuthToken } from '@/utils/storage';

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const token = await getAuthToken();
      if (!token) {
        // Not logged in, redirect to login
        router.replace('/(auth)/login');
      } else {
        // Logged in, go to home
        router.replace('/(tabs)');
      }
    };

    checkAuth();
  }, []);

  return null;
}
*/

// ============================================
// 6. BACKEND API REQUIREMENTS
// ============================================

/*
Your backend should provide these endpoints:

POST /api/auth/login
Request:
  {
    "email": "user@example.com",
    "password": "password123"
  }
Response:
  {
    "success": true,
    "data": {
      "token": "jwt_token_here",
      "user": {
        "id": "user123",
        "email": "user@example.com",
        "name": "John Doe"
      }
    }
  }

POST /api/auth/register
Request:
  {
    "fullName": "John Doe",
    "email": "user@example.com",
    "password": "password123"
  }
Response:
  {
    "success": true,
    "data": {
      "token": "jwt_token_here",
      "user": {
        "id": "user123",
        "email": "user@example.com",
        "name": "John Doe"
      }
    }
  }

POST /api/auth/forgot-password
Request:
  {
    "email": "user@example.com"
  }
Response:
  {
    "success": true,
    "message": "Password reset email sent"
  }

POST /api/auth/social-login
Request:
  {
    "provider": "google|facebook|apple",
    "token": "social_auth_token"
  }
Response:
  {
    "success": true,
    "data": {
      "token": "jwt_token_here",
      "user": { ... }
    }
  }
*/

// ============================================
// 7. SOCIAL AUTH IMPLEMENTATION
// ============================================

/*
// For Google login, use:
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';

const [request, response, promptAsync] = Google.useAuthRequest({
  clientId: 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com',
});

const handleGoogleLogin = async () => {
  const result = await promptAsync();
  if (result?.type === 'success') {
    const { id_token } = result.params;
    // Send id_token to backend for verification
  }
};

// For Apple login, use:
import * as AppleAuthentication from 'expo-apple-authentication';

const handleAppleLogin = async () => {
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });
    // Send credential to backend for verification
  } catch (error) {
    console.error('Apple login failed:', error);
  }
};

// For Facebook login, use:
import * as Facebook from 'expo-auth-session/providers/facebook';

const [request, response, promptAsync] = Facebook.useAuthRequest({
  clientId: 'YOUR_FACEBOOK_APP_ID',
});

const handleFacebookLogin = async () => {
  const result = await promptAsync();
  if (result?.type === 'success') {
    const { access_token } = result.params;
    // Send access_token to backend for verification
  }
};
*/

export {
  loginUser,
  registerUser,
  requestPasswordReset,
};
