import { StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { InputField } from '@/components/auth/input-field';
import { SocialLoginButtons } from '@/components/auth/social-login-buttons';
import {
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validatePasswordStrength,
} from '@/utils/validation';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAppDispatch } from '@/hooks/useAppDispatch';
import { registerUser } from '@/store/authSlice';

export default function RegisterScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [notification, setNotification] = useState('');
  const [notificationType, setNotificationType] = useState<'info' | 'success' | 'error'>('info');

  const buttonColor = useThemeColor({}, 'tint');
  const backgroundColor = useThemeColor({}, 'background');
  const cardBackground = useThemeColor({}, 'backgroundElement');

  const passwordStrength = validatePasswordStrength(password);
  const dispatch = useAppDispatch();

  function showNotification(message: string, type: 'info' | 'success' | 'error' = 'info') {
    setNotification(message);
    setNotificationType(type);
    setTimeout(() => setNotification(''), 2400);
  }

  const handleRegister = async () => {
    console.log('========== REGISTRATION ATTEMPT ==========');
    console.log('👤 Full Name:', fullName);
    console.log('📧 Email:', email);
    console.log('🔐 Password:', password);
    console.log('🔐 Confirm Password:', confirmPassword);

    const newErrors = { fullName: '', email: '', password: '', confirmPassword: '' };

    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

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

    if (!validateConfirmPassword(password, confirmPassword)) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);

    if (Object.values(newErrors).some((err) => err)) {
      console.log('❌ Validation failed:', newErrors);
      showNotification('Please fix the highlighted fields.', 'error');
      return;
    }

    setLoading(true);
    showNotification('Creating your account...', 'info');

    try {
      const result = await dispatch(
        registerUser({ name: fullName, email, password }),
      ).unwrap();

      setLoading(false);
      showNotification(result.message || 'Account created successfully!', 'success');
      Alert.alert('Success', result.message || 'Account created successfully!', [
        {
          text: 'OK',
          onPress: () => {
            router.navigate('/(auth)/login');
          },
        },
      ]);
    } catch (error: unknown) {
      setLoading(false);
      const message =
        typeof error === 'string'
          ? error
          : error instanceof Error
          ? error.message
          : 'Registration failed. Please try again.';
      showNotification(message, 'error');
      Alert.alert('Registration failed', message);
    }
  };

  const handleGoogleSignup = () => {
    console.log('🔵 Google Sign Up initiated');
    setLoading(true);
    setTimeout(() => {
      console.log('✅ Google signup successful');
      setLoading(false);
      Alert.alert('Success', 'Account created with Google!');
      router.replace('/(tabs)/home');
    }, 2000);
  };

  const handleFacebookSignup = () => {
    console.log('🔷 Facebook Sign Up initiated');
    setLoading(true);
    setTimeout(() => {
      console.log('✅ Facebook signup successful');
      setLoading(false);
      Alert.alert('Success', 'Account created with Facebook!');
      router.replace('/(tabs)/home');
    }, 2000);
  };

  const handleAppleSignup = () => {
    console.log('⬛ Apple Sign Up initiated');
    setLoading(true);
    setTimeout(() => {
      console.log('✅ Apple signup successful');
      setLoading(false);
      Alert.alert('Success', 'Account created with Apple!');
      router.replace('/(tabs)/home');
    }, 2000);
  };

  const handleLoginPress = () => {
    console.log('➡️ Navigating to login screen');
    router.navigate('/(auth)/login');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedView style={styles.headerSection}>
          <ThemedText style={styles.headerTitle}>Create</ThemedText>
          <ThemedText style={styles.headerSubtitle}>New Account</ThemedText>
        </ThemedView>

        <ThemedView style={[styles.cardContainer, { backgroundColor: cardBackground }]}>
          <ThemedText style={styles.cardTitle}>Sign Up</ThemedText>
          <ThemedText style={styles.cardSubtitle}>Create your account to get started</ThemedText>
          {notification ? (
            <ThemedView style={[styles.notificationBanner, notificationType === 'error' ? styles.notificationError : notificationType === 'success' ? styles.notificationSuccess : styles.notificationInfo]}>
              <ThemedText style={styles.notificationText}>{notification}</ThemedText>
            </ThemedView>
          ) : null}

          <ThemedView style={styles.formSection}>
            <InputField
              textColor="#000000"
              label="Full Name"
              placeholder="Enter your full name"
              value={fullName}
              onChangeText={setFullName}
            />
            {errors.fullName ? (
              <ThemedText style={[styles.errorText, { color: '#FF6B6B' }]}>
                {errors.fullName}
              </ThemedText>
            ) : null}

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
            {password && (
              <ThemedText
                style={[
                  styles.strengthText,
                  {
                    color:
                      passwordStrength.score <= 2
                        ? '#FF6B6B'
                        : passwordStrength.score === 3
                          ? '#FFD93D'
                          : '#6BCB77',
                  },
                ]}
              >
                💪 Password strength: {passwordStrength.message}
              </ThemedText>
            )}
            {errors.password ? (
              <ThemedText style={[styles.errorText, { color: '#FF6B6B' }]}>
                {errors.password}
              </ThemedText>
            ) : null}

            <InputField
              textColor="#000000"
              label="Confirm Password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
            {errors.confirmPassword ? (
              <ThemedText style={[styles.errorText, { color: '#FF6B6B' }]}>
                {errors.confirmPassword}
              </ThemedText>
            ) : null}
          </ThemedView>

          <TouchableOpacity
            style={[styles.registerButton, { backgroundColor: buttonColor }]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <View style={styles.loadingButtonContent}>
                <ActivityIndicator color="#000000" size="small" />
                <ThemedText style={[styles.registerButtonText, styles.loadingText]}>Creating...</ThemedText>
              </View>
            ) : (
              <ThemedText style={styles.registerButtonText}>Create Account</ThemedText>
            )}
          </TouchableOpacity>

          <ThemedView style={styles.dividerSection}>
            <ThemedView style={styles.divider} />
            <ThemedText style={styles.dividerText}>or sign up with</ThemedText>
            <ThemedView style={styles.divider} />
          </ThemedView>

          <SocialLoginButtons
            onGooglePress={handleGoogleSignup}
            onFacebookPress={handleFacebookSignup}
            onApplePress={handleAppleSignup}
          />

          <ThemedView style={styles.loginSection}>
            <ThemedText style={styles.loginText}>Already have an account? </ThemedText>
            <TouchableOpacity onPress={handleLoginPress}>
              <ThemedText style={[styles.loginLink, { color: buttonColor }]}>
                Sign In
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
    paddingBottom: 20,
  },
  headerSection: {
    backgroundColor: '#FFB81C',
    paddingVertical: 40,
    paddingHorizontal: 20,
    height : 300,
    marginBottom: -20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTitle: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 18,
    color: '#333333',
  },
  cardContainer: {
    marginHorizontal: 16,
    marginTop: -150,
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
  strengthText: {
    fontSize: 12,
    marginTop: -12,
    marginBottom: 12,
    fontWeight: '500',
  },
  registerButton: {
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
  registerButtonText: {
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
  loginSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    backgroundColor: 'transparent',
  },
  loginText: {
    fontSize: 14,
  },
  loginLink: {
    fontSize: 14,
    fontWeight: '600',
  },
});
