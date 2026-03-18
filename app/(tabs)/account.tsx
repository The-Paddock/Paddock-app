import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
  Image,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { Colors, BorderRadius } from '../../lib/theme';
import { Payment } from '../../types';
import { MembershipBadge } from '../../components/badges/MembershipBadge';
import { Card } from '../../components/layout/Card';

function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
}

function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export default function AccountScreen() {
  const router = useRouter();
  const { member, signOut } = useAuthStore();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useEffect(() => {
    if (!member) return;
    supabase
      .from('payments')
      .select('*')
      .eq('member_id', member.id)
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => { if (data) setPayments(data); });
  }, [member]);

  function handleSignOut() {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: signOut },
      ]
    );
  }

  function handleManageBilling() {
    // Opens Stripe Customer Portal — URL would come from a backend function
    Alert.alert('Billing Portal', 'Opening billing management...');
  }

  function handleContactUs() {
    Linking.openURL('mailto:hello@thepaddock.com?subject=Member Support');
  }

  if (!member) return null;

  const memberSince = formatDate(member.joined_at);
  const isAdmin = member.role === 'admin';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>ACCOUNT</Text>

        {/* Profile card */}
        <Card style={styles.profileCard}>
          <View style={styles.profileRow}>
            {member.avatar_url ? (
              <Image source={{ uri: member.avatar_url }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitials}>
                  {member.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.profileInfo}>
              <Text style={styles.fullName}>{member.full_name}</Text>
              <Text style={styles.memberSince}>Member since {memberSince}</Text>
              <MembershipBadge member={member} />
            </View>
          </View>
          {member.bio && <Text style={styles.bio}>{member.bio}</Text>}
        </Card>

        {/* Admin shortcut */}
        {isAdmin && (
          <TouchableOpacity onPress={() => router.push('/admin')} style={styles.adminBanner}>
            <Text style={styles.adminBannerText}>Admin Dashboard →</Text>
          </TouchableOpacity>
        )}

        {/* Membership details */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Membership</Text>
          <Card>
            <Row label="Type" value={member.membership_type === 'storage' ? 'Storage + Social' : 'Social'} />
            <Row label="Status" value={member.membership_status ?? '—'} capitalize />
            {member.monthly_rate && (
              <Row label="Monthly Dues" value={formatCurrency(member.monthly_rate)} gold />
            )}
            <Row label="Entry Fee" value={member.entry_fee_paid ? 'Paid ✓' : 'Pending'} />
            {member.is_founding_member && (
              <Row label="Founding Member" value="Yes" gold />
            )}
          </Card>
        </View>

        {/* Billing */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Billing</Text>
          <Card>
            <TouchableOpacity style={styles.billingBtn} onPress={handleManageBilling} activeOpacity={0.7}>
              <Text style={styles.billingBtnText}>Manage Billing →</Text>
              <Text style={styles.billingBtnSub}>Update payment method, download invoices</Text>
            </TouchableOpacity>
          </Card>

          {payments.length > 0 && (
            <Card style={styles.paymentsCard}>
              <Text style={styles.paymentsTitle}>Payment History</Text>
              {payments.map(p => (
                <View key={p.id} style={styles.paymentRow}>
                  <View>
                    <Text style={styles.paymentType}>{p.payment_type.replace(/_/g, ' ')}</Text>
                    <Text style={styles.paymentDate}>{formatDate(p.paid_at)}</Text>
                  </View>
                  <View style={styles.paymentRight}>
                    <Text style={styles.paymentAmount}>{formatCurrency(p.amount)}</Text>
                    <Text style={[
                      styles.paymentStatus,
                      p.status === 'succeeded' ? styles.statusSuccess : styles.statusFail,
                    ]}>
                      {p.status}
                    </Text>
                  </View>
                </View>
              ))}
            </Card>
          )}
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Settings</Text>
          <Card>
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Push Notifications</Text>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: Colors.border, true: Colors.gold }}
                thumbColor={Colors.primary}
              />
            </View>
          </Card>
        </View>

        {/* Support */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Support</Text>
          <Card>
            <TouchableOpacity style={styles.supportRow} onPress={handleContactUs} activeOpacity={0.7}>
              <Text style={styles.supportLabel}>Contact Us</Text>
              <Text style={styles.supportArrow}>→</Text>
            </TouchableOpacity>
          </Card>
        </View>

        {/* Sign out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} activeOpacity={0.7}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>The Paddock v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

interface RowProps {
  label: string;
  value: string;
  gold?: boolean;
  capitalize?: boolean;
}

function Row({ label, value, gold, capitalize }: RowProps) {
  return (
    <View style={rowStyles.row}>
      <Text style={rowStyles.label}>{label}</Text>
      <Text style={[rowStyles.value, gold && rowStyles.gold, capitalize && rowStyles.capitalize]}>
        {value}
      </Text>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  },
  gold: { color: Colors.gold },
  capitalize: { textTransform: 'capitalize' },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  pageTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 32,
    letterSpacing: 3,
    color: Colors.primary,
    paddingTop: 12,
    paddingBottom: 20,
  },
  profileCard: { gap: 12 },
  profileRow: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: Colors.gold,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitials: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 24,
    letterSpacing: 2,
    color: Colors.gold,
  },
  profileInfo: { flex: 1, gap: 4 },
  fullName: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 18,
    color: Colors.primary,
  },
  memberSince: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
    marginBottom: 6,
  },
  bio: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
    lineHeight: 20,
  },
  adminBanner: {
    marginTop: 12,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: Colors.gold,
    borderRadius: BorderRadius.md,
    padding: 14,
    alignItems: 'center',
  },
  adminBannerText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 14,
    color: Colors.gold,
    letterSpacing: 0.5,
  },
  section: { marginTop: 28, gap: 10 },
  sectionLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    letterSpacing: 1.5,
    color: Colors.secondary,
    textTransform: 'uppercase',
  },
  billingBtn: { gap: 4 },
  billingBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.gold,
  },
  billingBtnSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
  },
  paymentsCard: { marginTop: 10 },
  paymentsTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 14,
    color: Colors.primary,
    marginBottom: 12,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  paymentType: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.primary,
    textTransform: 'capitalize',
  },
  paymentDate: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.secondary,
    marginTop: 2,
  },
  paymentRight: { alignItems: 'flex-end', gap: 2 },
  paymentAmount: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 14,
    color: Colors.primary,
  },
  paymentStatus: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    textTransform: 'capitalize',
  },
  statusSuccess: { color: Colors.success },
  statusFail: { color: Colors.error },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.primary,
  },
  supportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  supportLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.primary,
  },
  supportArrow: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 18,
    color: Colors.secondary,
  },
  signOutBtn: {
    marginTop: 32,
    padding: 16,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.error,
    alignItems: 'center',
  },
  signOutText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.error,
    letterSpacing: 0.3,
  },
  versionText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.secondary,
    textAlign: 'center',
    marginTop: 24,
    opacity: 0.5,
  },
});
