import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, BorderRadius } from '../../lib/theme';
import { Button } from '../../components/forms/Button';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Background gradient effect */}
      <View style={styles.backgroundGradient} />
      <View style={styles.goldAccent} />

      <View style={styles.content}>
        {/* Logo area */}
        <View style={styles.logoContainer}>
          <View style={styles.monogram}>
            <Text style={styles.monogramText}>TP</Text>
          </View>
          <Text style={styles.wordmark}>THE PADDOCK</Text>
          <Text style={styles.tagline}>Driven by Passion. Defined by Community.</Text>
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>
          <Button
            title="Sign In"
            onPress={() => router.push('/(auth)/sign-in')}
            variant="primary"
            style={styles.primaryBtn}
          />
          <Button
            title="Request Access"
            onPress={() => router.push('/(auth)/sign-up')}
            variant="outline"
            style={styles.secondaryBtn}
          />
          <Text style={styles.disclaimer}>
            Membership is by invitation only.{'\n'}
            Contact us to learn more about joining.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.background,
  },
  goldAccent: {
    position: 'absolute',
    top: -100,
    right: -100,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: Colors.gold,
    opacity: 0.03,
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'space-between',
    paddingTop: 120,
    paddingBottom: 60,
  },
  logoContainer: {
    alignItems: 'center',
  },
  monogram: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: Colors.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  monogramText: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 36,
    letterSpacing: 4,
    color: Colors.gold,
  },
  wordmark: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 40,
    letterSpacing: 8,
    color: Colors.primary,
    marginBottom: 12,
    textAlign: 'center',
  },
  tagline: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
    textAlign: 'center',
    lineHeight: 22,
    letterSpacing: 0.3,
  },
  actions: {
    gap: 12,
  },
  primaryBtn: {
    marginBottom: 4,
  },
  secondaryBtn: {
    marginBottom: 20,
  },
  disclaimer: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.secondary,
    textAlign: 'center',
    lineHeight: 18,
    opacity: 0.7,
  },
});
