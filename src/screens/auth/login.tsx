import { StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { InputField } from '@/components/auth/input-field';
import { SocialLoginButtons } from '@/components/auth/social-login-buttons';
import { validateEmail, validatePassword } from '@/utils/validation';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAppDispatch } from '@/hooks/useAppDispatch';
import { loginUser } from '@/store/authSlice';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [notification, setNotification] = useState('');
  const [notificationType, setNotificationType] = useState<'info' | 'success' | 'error'>('info');

  const buttonColor = useThemeColor({}, 'tint');
  const backgroundColor = useThemeColor({}, 'background');
  const cardBackground = useThemeColor({}, 'backgroundElement');

  const dispatch = useAppDispatch();

  function showNotification(message: string, type: 'info' | 'success' | 'error' = 'info') {
    setNotification(message);
    setNotificationType(type);
    setTimeout(() => setNotification(''), 2400);
  }

  const handleLogin = async () => {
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
      showNotification('Please correct the highlighted fields.', 'error');
      return;
    }

    setLoading(true);
    showNotification('Signing you in...', 'info');

    try {
      const result = await dispatch(loginUser({ email, password })).unwrap();
      setLoading(false);
      showNotification(`Welcome back, ${result.user.name}!`, 'success');
      Alert.alert('Success', `Welcome back, ${result.user.name}!`, [
        {
          text: 'OK',
          onPress: () => router.replace('/(tabs)/home'),
        },
      ]);
    } catch (error: unknown) {
      setLoading(false);
      const message =
        typeof error === 'string'
          ? error
          : error instanceof Error
          ? error.message
          : 'Login failed. Please try again.';
      showNotification(message, 'error');
      Alert.alert('Login failed', message);
    }
  };

  const handleForgotPassword = () => {
    router.push({
      pathname: '/(auth)/forgot-password',
      params: { email },
    });
  };

  const handleGoogleLogin = () => {
    console.log('🔵 Google Login Pressed');
    setLoading(true);
    setTimeout(() => {
      console.log('✅ Google login successful');
      setLoading(false);
      Alert.alert('Success', 'Logged in with Google!');
      router.replace('/(tabs)/home');
    }, 2000);
  };

  const handleFacebookLogin = () => {
    console.log('🔷 Facebook Login Pressed');
    setLoading(true);
    setTimeout(() => {
      console.log('✅ Facebook login successful');
      setLoading(false);
      Alert.alert('Success', 'Logged in with Facebook!');
      router.replace('/(tabs)/home');
    }, 2000);
  };

  const handleAppleLogin = () => {
    console.log('⬛ Apple Login Pressed');
    setLoading(true);
    setTimeout(() => {
      console.log('✅ Apple login successful');
      setLoading(false);
      Alert.alert('Success', 'Logged in with Apple!');
      router.replace('/(tabs)/home');
    }, 2000);
  };

  const handleRegisterPress = () => {
    console.log('➡️ Navigating to register screen');
    router.navigate('/(auth)/register');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header Section */}
        <ThemedView style={styles.headerSection}>
          <ThemedText style={styles.headerTitle}>Vynora</ThemedText>
          <ThemedText style={styles.headerSubtitle}>Global Calls, Real Connection</ThemedText>
        </ThemedView>

        {/* Card Container */}
        <ThemedView style={[styles.cardContainer, { backgroundColor: cardBackground }]}>
          {/* Card Title */}
          <ThemedText style={styles.cardTitle}>Login </ThemedText>
          <ThemedText style={styles.cardSubtitle}>
            Login to your account to continue
          </ThemedText>
          {notification ? (
            <ThemedView style={[styles.notificationBanner, notificationType === 'error' ? styles.notificationError : notificationType === 'success' ? styles.notificationSuccess : styles.notificationInfo]}>
              <ThemedText style={styles.notificationText}>{notification}</ThemedText>
            </ThemedView>
          ) : null}

          {/* Input Fields */}
          <ThemedView style={styles.formSection}>
            <InputField 
              textColor="#000000"
              label="Email Address"
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
            />
            {errors.email ? (
              <ThemedText style={[styles.errorText, { color: '#FF6B6B' }]}>
                {errors.email}
              </ThemedText>
            ) : null}

            <InputField
              textColor="#000000"
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            {errors.password ? (
              <ThemedText style={[styles.errorText, { color: '#FF6B6B' }]}>
                {errors.password}
              </ThemedText>
            ) : null}
          </ThemedView>

          {/* Forgot Password Link */}
          <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotSection}>
            <ThemedText style={[styles.forgotText, { color: buttonColor }]}>
              Forgot Password?
            </ThemedText>
          </TouchableOpacity>

          {/* Login Button */}
          <TouchableOpacity
            style={[styles.loginButton, { backgroundColor: buttonColor }]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <View style={styles.loadingButtonContent}>
                <ActivityIndicator color="#000000" size="small" />
                <ThemedText style={[styles.loginButtonText, styles.loadingText]}>Signing in...</ThemedText>
              </View>
            ) : (
              <ThemedText style={styles.loginButtonText}>Login</ThemedText>
            )}
          </TouchableOpacity>

          {/* Social Login Section */}
          <ThemedView style={styles.dividerSection}>
            <ThemedView style={styles.divider} />
            <ThemedText style={styles.dividerText}>or login with</ThemedText>
            <ThemedView style={styles.divider} />
          </ThemedView>

          {/* Social Login Buttons */}
          <SocialLoginButtons
            onGooglePress={handleGoogleLogin}
            onFacebookPress={handleFacebookLogin}
            onApplePress={handleAppleLogin}
          />

          {/* Sign Up Link */}
          <ThemedView style={styles.signupSection}>
            <TouchableOpacity onPress={handleRegisterPress}>
              <ThemedText style={[styles.signupLink, { color: buttonColor }]}>
                Create New Account
              </ThemedText>
            </TouchableOpacity>
          </ThemedView>
        </ThemedView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  
  },
  headerSection: {
    backgroundColor: '#FFB81C',
    paddingVertical: 40,
    paddingHorizontal: 20,
    marginBottom: -20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginHorizontal: 0,
    height: 300,
  },
  headerTitle: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 8,
  },
  headerSubtitle: {
    marginTop: 5,
    fontSize: 18,
    color: '#333333',
  },
  cardContainer: {
    marginHorizontal: 16,
    marginTop: -170,
    borderRadius: 20,
    padding: 24,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 14,
    opacity: 0.6,
    marginBottom: 24,
  },
  formSection: {
    marginBottom: 16,
    backgroundColor: 'transparent',
  },
  errorText: {
    fontSize: 12,
    marginTop: -12,
    marginBottom: 12,
  },
  forgotSection: {
    alignItems: 'flex-end',
    marginBottom: 20,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '500',
  },
  loginButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  loadingButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginLeft: 10,
  },
  notificationBanner: {
    marginTop: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 14,
  },
  notificationText: {
    fontSize: 13,
    fontWeight: '600',
  },
  notificationError: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
  },
  notificationSuccess: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
    borderWidth: 1,
  },
  notificationInfo: {
    backgroundColor: '#DBEAFE',
    borderColor: '#93C5FD',
    borderWidth: 1,
  },
  dividerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#DDDDDD',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    opacity: 0.6,
  },
  signupSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    backgroundColor: 'transparent',
  },
  signupText: {
    fontSize: 14,
  },
  signupLink: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
  },
  InputField: {
    color:"#000"
  }
  
});
