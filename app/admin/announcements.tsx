import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  RefreshControl,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { Colors, BorderRadius } from '../../lib/theme';
import { Announcement, AnnouncementAudience } from '../../types';
import { Card } from '../../components/layout/Card';
import { Input } from '../../components/forms/Input';
import { Button } from '../../components/forms/Button';

export default function AnnouncementsAdmin() {
  const router = useRouter();
  const { member } = useAuthStore();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<AnnouncementAudience>('all');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  async function fetchAnnouncements() {
    const { data } = await supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setAnnouncements(data);
  }

  useEffect(() => { fetchAnnouncements(); }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAnnouncements();
    setRefreshing(false);
  }, []);

  async function handleCreate() {
    if (!title || !body) {
      Alert.alert('Missing Fields', 'Please fill in title and body.');
      return;
    }
    setSaving(true);

    const { error } = await supabase.from('announcements').insert({
      title,
      body,
      audience,
      is_pinned: isPinned,
      created_by: member?.id,
    });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setShowCreate(false);
      setTitle('');
      setBody('');
      setAudience('all');
      setIsPinned(false);
      await fetchAnnouncements();
    }
    setSaving(false);
  }

  async function togglePin(announcement: Announcement) {
    await supabase
      .from('announcements')
      .update({ is_pinned: !announcement.is_pinned })
      .eq('id', announcement.id);
    await fetchAnnouncements();
  }

  async function deleteAnnouncement(id: string) {
    Alert.alert(
      'Delete Announcement',
      'Are you sure? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await supabase.from('announcements').delete().eq('id', id);
            await fetchAnnouncements();
          },
        },
      ]
    );
  }

  const audienceOptions: { value: AnnouncementAudience; label: string }[] = [
    { value: 'all', label: 'All Members' },
    { value: 'storage', label: 'Storage Members' },
    { value: 'social', label: 'Social Members' },
  ];

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.pageTitle}>ANNOUNCEMENTS</Text>
        <TouchableOpacity onPress={() => setShowCreate(true)} style={styles.createBtn}>
          <Text style={styles.createBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.gold} />}
      >
        {announcements.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No announcements yet.</Text>
          </View>
        )}
        {announcements.map(a => (
          <Card key={a.id} style={styles.announcementCard}>
            <View style={styles.annHeader}>
              <View style={styles.annMeta}>
                <Text style={styles.annAudience}>
                  {a.audience.toUpperCase()} · {formatDate(a.created_at)}
                </Text>
                {a.is_pinned && <Text style={styles.pinnedTag}>📌 PINNED</Text>}
              </View>
              <View style={styles.annActions}>
                <TouchableOpacity onPress={() => togglePin(a)} style={styles.actionBtn}>
                  <Text style={styles.actionBtnText}>{a.is_pinned ? 'Unpin' : 'Pin'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteAnnouncement(a.id)} style={styles.deleteBtn}>
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.annTitle}>{a.title}</Text>
            <Text style={styles.annBody} numberOfLines={2}>{a.body}</Text>
          </Card>
        ))}
      </ScrollView>

      {/* Create modal */}
      <Modal visible={showCreate} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>NEW ANNOUNCEMENT</Text>
            <TouchableOpacity onPress={() => setShowCreate(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Input
              label="Title"
              placeholder="Announcement title"
              value={title}
              onChangeText={setTitle}
            />
            <Input
              label="Body"
              placeholder="Write your announcement..."
              value={body}
              onChangeText={setBody}
              multiline
              numberOfLines={5}
              style={{ height: 120, textAlignVertical: 'top' }}
            />

            {/* Audience selector */}
            <Text style={styles.fieldLabel}>AUDIENCE</Text>
            <View style={styles.audienceRow}>
              {audienceOptions.map(opt => (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.audienceBtn, audience === opt.value && styles.audienceBtnActive]}
                  onPress={() => setAudience(opt.value)}
                >
                  <Text style={[styles.audienceBtnText, audience === opt.value && styles.audienceBtnTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Pin toggle */}
            <View style={styles.pinRow}>
              <Text style={styles.pinLabel}>Pin to Home Screen</Text>
              <Switch
                value={isPinned}
                onValueChange={setIsPinned}
                trackColor={{ false: Colors.border, true: Colors.gold }}
                thumbColor={Colors.primary}
              />
            </View>

            <Button
              title="Post Announcement"
              onPress={handleCreate}
              loading={saving}
              style={styles.submitBtn}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  backText: { fontSize: 20, color: Colors.secondary },
  pageTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 22,
    letterSpacing: 2,
    color: Colors.primary,
  },
  createBtn: {
    backgroundColor: Colors.gold,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  createBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    color: '#0A0A0A',
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  announcementCard: { gap: 6 },
  annHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  annMeta: { gap: 4 },
  annAudience: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 10,
    letterSpacing: 1,
    color: Colors.secondary,
  },
  pinnedTag: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 10,
    letterSpacing: 0.5,
    color: Colors.gold,
  },
  annActions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionBtnText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Colors.secondary,
  },
  deleteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  deleteBtnText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Colors.error,
  },
  annTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.primary,
  },
  annBody: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
    lineHeight: 20,
  },
  modal: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 22,
    letterSpacing: 2,
    color: Colors.primary,
  },
  modalClose: { fontSize: 18, color: Colors.secondary, padding: 4 },
  modalContent: { padding: 24, gap: 4, paddingBottom: 40 },
  fieldLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    letterSpacing: 1.5,
    color: Colors.secondary,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginTop: 8,
  },
  audienceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  audienceBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  audienceBtnActive: {
    borderColor: Colors.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
  },
  audienceBtnText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
  },
  audienceBtnTextActive: { color: Colors.gold },
  pinRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  pinLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.primary,
  },
  submitBtn: { marginTop: 8 },
});
