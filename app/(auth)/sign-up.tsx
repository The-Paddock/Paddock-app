import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { Colors } from '../../lib/theme';
import { Input } from '../../components/forms/Input';
import { Button } from '../../components/forms/Button';

export default function SignUpScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function handleRequestAccess() {
    if (!fullName || !email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setError('');
    setLoading(true);

    const { error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
    } else {
      setSubmitted(true);
    }
    setLoading(false);
  }

  if (submitted) {
    return (
      <View style={styles.container}>
        <View style={styles.centered}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>✓</Text>
          </View>
          <Text style={styles.title}>Request Submitted</Text>
          <Text style={styles.subtitle}>
            Your membership request has been received. Our team will review your application and reach out shortly.
          </Text>
          <Button
            title="Back to Welcome"
            onPress={() => router.replace('/(auth)/welcome')}
            variant="primary"
          />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.wordmark}>THE PADDOCK</Text>
          <Text style={styles.title}>Request Access</Text>
          <Text style={styles.subtitle}>
            Membership is by invitation. Submit your request and we'll be in touch.
          </Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Full Name"
            placeholder="Your full name"
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
          />
          <Input
            label="Email"
            placeholder="your@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Input
            label="Password"
            placeholder="Min. 8 characters"
            value={password}
            onChangeText={setPassword}
            secureToggle
          />
          <Input
            label="Confirm Password"
            placeholder="Repeat your password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureToggle
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Button
            title="Submit Request"
            onPress={handleRequestAccess}
            loading={loading}
            style={styles.submitBtn}
          />

          <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')} style={styles.signInLink}>
            <Text style={styles.signInText}>
              Already a member? <Text style={styles.signInHighlight}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  backBtn: {
    paddingTop: 60,
    paddingBottom: 20,
  },
  backText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(67, 160, 71, 0.1)',
    borderWidth: 1,
    borderColor: Colors.success,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconText: {
    fontSize: 32,
    color: Colors.success,
  },
  header: {
    marginBottom: 32,
  },
  wordmark: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 18,
    letterSpacing: 5,
    color: Colors.gold,
    marginBottom: 16,
  },
  title: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 40,
    letterSpacing: 1,
    color: Colors.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
    lineHeight: 22,
  },
  form: {
    gap: 4,
  },
  errorText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.error,
    marginBottom: 8,
  },
  submitBtn: {
    marginTop: 8,
  },
  signInLink: {
    alignItems: 'center',
    marginTop: 16,
  },
  signInText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
  },
  signInHighlight: {
    color: Colors.gold,
    fontFamily: 'DMSans_500Medium',
  },
});
