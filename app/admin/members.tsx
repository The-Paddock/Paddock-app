import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Modal,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { Colors, BorderRadius } from '../../lib/theme';
import { Member, MembershipStatus } from '../../types';
import { Card } from '../../components/layout/Card';
import { MembershipBadge } from '../../components/badges/MembershipBadge';
import { Button } from '../../components/forms/Button';

export default function MembersAdmin() {
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>([]);
  const [filtered, setFiltered] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<Member | null>(null);
  const [saving, setSaving] = useState(false);

  async function fetchMembers() {
    const { data } = await supabase
      .from('members')
      .select('*')
      .order('joined_at', { ascending: false });
    if (data) {
      setMembers(data);
      setFiltered(data);
    }
  }

  useEffect(() => { fetchMembers(); }, []);

  useEffect(() => {
    if (!search) {
      setFiltered(members);
    } else {
      const lower = search.toLowerCase();
      setFiltered(members.filter(m =>
        m.full_name.toLowerCase().includes(lower) ||
        m.email.toLowerCase().includes(lower)
      ));
    }
  }, [search, members]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchMembers();
    setRefreshing(false);
  }, []);

  async function updateMemberStatus(memberId: string, status: MembershipStatus) {
    setSaving(true);
    const { error } = await supabase
      .from('members')
      .update({ membership_status: status })
      .eq('id', memberId);
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      await fetchMembers();
      setSelected(prev => prev ? { ...prev, membership_status: status } : null);
    }
    setSaving(false);
  }

  const statusOptions: MembershipStatus[] = ['active', 'inactive', 'pending', 'founding'];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.pageTitle}>MEMBERS</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Search */}
      <View style={styles.searchWrapper}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search members..."
          placeholderTextColor={Colors.secondary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.gold} />}
      >
        <Text style={styles.countText}>{filtered.length} members</Text>

        {filtered.map(m => (
          <TouchableOpacity key={m.id} onPress={() => setSelected(m)} activeOpacity={0.8}>
            <Card style={styles.memberCard}>
              <View style={styles.memberRow}>
                {m.avatar_url ? (
                  <Image source={{ uri: m.avatar_url }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarInitials}>
                      {m.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{m.full_name}</Text>
                  <Text style={styles.memberEmail}>{m.email}</Text>
                  <MembershipBadge member={m} />
                </View>
                <View style={[
                  styles.statusDot,
                  m.membership_status === 'active' ? styles.dotActive : styles.dotInactive
                ]} />
              </View>
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Member detail modal */}
      <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet">
        {selected && (
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>MEMBER PROFILE</Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <Text style={styles.detailName}>{selected.full_name}</Text>
              <Text style={styles.detailEmail}>{selected.email}</Text>
              {selected.phone && <Text style={styles.detailPhone}>{selected.phone}</Text>}
              <MembershipBadge member={selected} />

              <View style={styles.sep} />

              <DetailRow label="Membership Type" value={selected.membership_type ?? '—'} />
              <DetailRow label="Monthly Rate" value={selected.monthly_rate ? `$${selected.monthly_rate}/mo` : '—'} />
              <DetailRow label="Entry Fee Paid" value={selected.entry_fee_paid ? 'Yes' : 'No'} />
              <DetailRow label="Founding Member" value={selected.is_founding_member ? 'Yes' : 'No'} />

              <View style={styles.sep} />

              <Text style={styles.statusLabel}>Update Status</Text>
              <View style={styles.statusGrid}>
                {statusOptions.map(s => (
                  <TouchableOpacity
                    key={s}
                    style={[
                      styles.statusBtn,
                      selected.membership_status === s && styles.statusBtnActive,
                    ]}
                    onPress={() => updateMemberStatus(selected.id, s)}
                    disabled={saving}
                  >
                    <Text style={[
                      styles.statusBtnText,
                      selected.membership_status === s && styles.statusBtnTextActive,
                    ]}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={detailStyles.row}>
      <Text style={detailStyles.label}>{label}</Text>
      <Text style={detailStyles.value}>{value}</Text>
    </View>
  );
}

const detailStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  label: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
  },
  value: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.primary,
    textTransform: 'capitalize',
  },
});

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
    fontSize: 24,
    letterSpacing: 2,
    color: Colors.primary,
  },
  searchWrapper: { paddingHorizontal: 20, marginBottom: 16 },
  searchInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.primary,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 10 },
  countText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.secondary,
    marginBottom: 4,
  },
  memberCard: { padding: 12 },
  memberRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: Colors.gold,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 16,
    letterSpacing: 1,
    color: Colors.gold,
  },
  memberInfo: { flex: 1, gap: 4 },
  memberName: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.primary,
  },
  memberEmail: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 4,
  },
  dotActive: { backgroundColor: Colors.success },
  dotInactive: { backgroundColor: Colors.secondary },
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
  modalContent: { padding: 24, gap: 8 },
  detailName: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 28,
    letterSpacing: 0.5,
    color: Colors.primary,
    marginBottom: 4,
  },
  detailEmail: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
  },
  detailPhone: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
  },
  sep: { height: 1, backgroundColor: Colors.border, marginVertical: 12 },
  statusLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    letterSpacing: 1,
    color: Colors.secondary,
    textTransform: 'uppercase',
    marginBottom: 12,
    marginTop: 8,
  },
  statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statusBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusBtnActive: {
    borderColor: Colors.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
  },
  statusBtnText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.secondary,
  },
  statusBtnTextActive: { color: Colors.gold },
});
