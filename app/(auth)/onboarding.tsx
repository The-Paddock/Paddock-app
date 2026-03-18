import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { Colors } from '../../lib/theme';
import { Input } from '../../components/forms/Input';
import { Button } from '../../components/forms/Button';

export default function OnboardingScreen() {
  const router = useRouter();
  const { member, fetchMember } = useAuthStore();
  const [fullName, setFullName] = useState(member?.full_name ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');
  const [bio, setBio] = useState(member?.bio ?? '');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!member || !fullName) {
      Alert.alert('Required', 'Please enter your full name.');
      return;
    }
    setSaving(true);

    const { error } = await supabase
      .from('members')
      .update({ full_name: fullName, phone, bio })
      .eq('id', member.id);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      await fetchMember(member.id);
      router.replace('/(tabs)/home');
    }
    setSaving(false);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.wordmark}>THE PADDOCK</Text>
      <Text style={styles.title}>Complete Your Profile</Text>
      <Text style={styles.subtitle}>Help us personalize your experience.</Text>

      <View style={styles.form}>
        <Input
          label="Full Name"
          placeholder="Your full name"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
        />
        <Input
          label="Phone (Optional)"
          placeholder="+1 (555) 000-0000"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <Input
          label="Bio (Optional)"
          placeholder="Tell us a bit about yourself and your passion for cars..."
          value={bio}
          onChangeText={setBio}
          multiline
          numberOfLines={4}
          style={{ height: 100, textAlignVertical: 'top' }}
        />
      </View>

      <Button title="Complete Profile" onPress={handleSave} loading={saving} />

      <TouchableOpacity onPress={() => router.replace('/(tabs)/home')} style={styles.skipBtn}>
        <Text style={styles.skipText}>Skip for now</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 60,
  },
  wordmark: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 18,
    letterSpacing: 5,
    color: Colors.gold,
    marginBottom: 20,
  },
  title: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 36,
    letterSpacing: 1,
    color: Colors.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
    lineHeight: 22,
    marginBottom: 36,
  },
  form: { marginBottom: 24 },
  skipBtn: {
    alignItems: 'center',
    marginTop: 16,
  },
  skipText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
  },
});
