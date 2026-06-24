import { StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { InputField } from '@/components/auth/input-field';
import { validateEmail } from '@/utils/validation';
import { forgotPasswordApi } from '@/utils/api';
import { useThemeColor } from '@/hooks/use-theme-color';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const initialEmail = typeof params.email === 'string' ? params.email : '';
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [resetLink, setResetLink] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const buttonColor = useThemeColor({}, 'tint');
  const backgroundColor = useThemeColor({}, 'background');
  const cardBackground = useThemeColor({}, 'backgroundElement');

  const handleResetPassword = async () => {
    console.log('========== PASSWORD RESET REQUEST ==========');
    console.log('📧 Email:', email);

    if (!email.trim()) {
      setErrors('Email is required');
      console.log('❌ Email is required');
      return;
    }

    if (!validateEmail(email)) {
      setErrors('Invalid email format');
      console.log('❌ Invalid email format');
      return;
    }

    setLoading(true);
    setErrors('');
    setSuccessMessage('');
    setResetLink('');
    console.log('⏳ Processing password reset request...');

    try {
      const response = await forgotPasswordApi({ email: email.trim().toLowerCase() });
      console.log('✅ Password reset request succeeded', response);
      setLoading(false);
      setSubmitted(true);
      setSuccessMessage(response.message);
      setResetLink(response.resetLink || '');

      Alert.alert('Success', response.message, [
        {
          text: 'Back to Login',
          onPress: () => {
            console.log('➡️ Navigating back to login screen');
            router.navigate('/(auth)/login');
          },
        },
      ]);
    } catch (error: unknown) {
      console.error('❌ Password reset error:', error);
      setLoading(false);
      const message =
        error instanceof Error ? error.message : 'Failed to send reset email. Please try again.';
      setErrors(message);
      Alert.alert('Error', message);
    }
  };

  const handleBackToLogin = () => {
    console.log('➡️ Navigating back to login screen');
    router.navigate('/(auth)/login');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedView style={styles.headerSection}>
          <ThemedText style={styles.headerTitle}>Forgot</ThemedText>
          <ThemedText style={styles.headerSubtitle}>Password?</ThemedText>
        </ThemedView>

        <ThemedView style={[styles.cardContainer, { backgroundColor: cardBackground }]}>
          <ThemedText style={styles.cardTitle}>Reset Password</ThemedText>
          <ThemedText style={styles.cardSubtitle}>
            Enter your email address and we'll send you a link to reset your password
          </ThemedText>

          <ThemedView style={styles.formSection}>
            <InputField
              textColor="#000000"
              label="Email Address"
              placeholder="Enter your registered email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              editable={!submitted}
            />
            {errors ? (
              <ThemedText style={[styles.errorText, { color: '#FF6B6B' }]}>
                {errors}
              </ThemedText>
            ) : null}
            {successMessage ? (
              <ThemedText style={[styles.infoText, { marginTop: 8, color: '#1D7AFA' }]}> 
                {successMessage}
              </ThemedText>
            ) : null}
            {resetLink ? (
              <ThemedText style={[styles.infoText, { marginTop: 8, color: '#1D7AFA' }]}> 
                Dev reset link: {resetLink}
              </ThemedText>
            ) : null}
          </ThemedView>

          <TouchableOpacity
            style={[styles.resetButton, { backgroundColor: buttonColor }]}
            onPress={handleResetPassword}
            disabled={loading || submitted}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#000000" size="small" />
            ) : (
              <ThemedText style={styles.resetButtonText}>Send Reset Link</ThemedText>
            )}
          </TouchableOpacity>

          <ThemedView style={styles.infoSection}>
            <ThemedText style={styles.infoText}>
              ℹ️ Check your email for password reset instructions. The link will expire in 24 hours.
            </ThemedText>
          </ThemedView>

          <TouchableOpacity onPress={handleBackToLogin} style={styles.backButtonContainer}>
            <ThemedText style={[styles.backButtonText, { color: buttonColor }]}>
              ← Back to Login
            </ThemedText>
          </TouchableOpacity>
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
    marginTop: 20,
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
    lineHeight: 20,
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
  resetButton: {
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
  resetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  infoSection: {
    backgroundColor: 'transparent',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#FFB81C',
    marginBottom: 20,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
    opacity: 0.7,
  },
  backButtonContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
