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
import { Colors, BorderRadius } from '../../lib/theme';
import { Input } from '../../components/forms/Input';
import { Button } from '../../components/forms/Button';

type AuthMode = 'password' | 'magic-link';

export default function SignInScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  async function handleSignIn() {
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    setLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
    } else {
      router.replace('/(tabs)/home');
    }
    setLoading(false);
  }

  async function handleMagicLink() {
    if (!email) {
      setError('Please enter your email address.');
      return;
    }
    setError('');
    setLoading(true);

    const { error: linkError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
      },
    });

    if (linkError) {
      setError(linkError.message);
    } else {
      setMagicLinkSent(true);
    }
    setLoading(false);
  }

  if (magicLinkSent) {
    return (
      <View style={styles.container}>
        <View style={styles.centered}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>✉</Text>
          </View>
          <Text style={styles.title}>Check Your Email</Text>
          <Text style={styles.subtitle}>
            We sent a sign-in link to{'\n'}
            <Text style={styles.emailHighlight}>{email}</Text>
          </Text>
          <Button
            title="Back to Sign In"
            onPress={() => { setMagicLinkSent(false); setEmail(''); }}
            variant="ghost"
            fullWidth={false}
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
        {/* Back button */}
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.wordmark}>THE PADDOCK</Text>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to access your membership</Text>
        </View>

        {/* Mode toggle */}
        <View style={styles.modeToggle}>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'password' && styles.modeBtnActive]}
            onPress={() => { setMode('password'); setError(''); }}
          >
            <Text style={[styles.modeBtnText, mode === 'password' && styles.modeBtnTextActive]}>
              Password
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'magic-link' && styles.modeBtnActive]}
            onPress={() => { setMode('magic-link'); setError(''); }}
          >
            <Text style={[styles.modeBtnText, mode === 'magic-link' && styles.modeBtnTextActive]}>
              Magic Link
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <Input
            label="Email"
            placeholder="your@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {mode === 'password' && (
            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureToggle
            />
          )}

          {mode === 'magic-link' && (
            <Text style={styles.magicInfo}>
              We'll send a one-tap sign-in link to your email. No password needed.
            </Text>
          )}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Button
            title={mode === 'password' ? 'Sign In' : 'Send Magic Link'}
            onPress={mode === 'password' ? handleSignIn : handleMagicLink}
            loading={loading}
            style={styles.submitBtn}
          />

          {mode === 'password' && (
            <TouchableOpacity style={styles.forgotLink}>
              <Text style={styles.forgotText}>Forgot your password?</Text>
            </TouchableOpacity>
          )}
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
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: Colors.gold,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconText: {
    fontSize: 32,
  },
  emailHighlight: {
    color: Colors.gold,
    fontFamily: 'DMSans_500Medium',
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
    textAlign: 'center',
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: 4,
    marginBottom: 28,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: Colors.gold,
  },
  modeBtnText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.secondary,
  },
  modeBtnTextActive: {
    color: '#0A0A0A',
  },
  form: {
    gap: 4,
  },
  magicInfo: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
    lineHeight: 20,
    marginBottom: 16,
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
  forgotLink: {
    alignItems: 'center',
    marginTop: 16,
  },
  forgotText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
  },
});
