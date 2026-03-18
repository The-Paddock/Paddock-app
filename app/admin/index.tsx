import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { Colors, BorderRadius } from '../../lib/theme';
import { Card } from '../../components/layout/Card';

interface AdminStats {
  totalMembers: number;
  storageMembers: number;
  socialMembers: number;
  mrr: number;
  pendingRequests: number;
  upcomingEvents: number;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats>({
    totalMembers: 0, storageMembers: 0, socialMembers: 0,
    mrr: 0, pendingRequests: 0, upcomingEvents: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  async function fetchStats() {
    const [
      membersRes,
      requestsRes,
      eventsRes,
    ] = await Promise.all([
      supabase
        .from('members')
        .select('membership_type, monthly_rate, membership_status')
        .eq('membership_status', 'active'),
      supabase
        .from('service_requests')
        .select('id', { count: 'exact' })
        .eq('status', 'pending'),
      supabase
        .from('events')
        .select('id', { count: 'exact' })
        .gte('event_date', new Date().toISOString()),
    ]);

    const members = membersRes.data ?? [];
    const storageMembers = members.filter(m => m.membership_type === 'storage').length;
    const socialMembers = members.filter(m => m.membership_type === 'social').length;
    const mrr = members.reduce((sum, m) => sum + (m.monthly_rate ?? 0), 0);

    setStats({
      totalMembers: members.length,
      storageMembers,
      socialMembers,
      mrr,
      pendingRequests: requestsRes.count ?? 0,
      upcomingEvents: eventsRes.count ?? 0,
    });
  }

  useEffect(() => { fetchStats(); }, []);

  async function handleRefresh() {
    setRefreshing(true);
    await fetchStats();
    setRefreshing(false);
  }

  const adminNav = [
    { label: 'Members', icon: '👥', sub: `${stats.totalMembers} active`, route: '/admin/members' },
    { label: 'Service Requests', icon: '🔧', sub: `${stats.pendingRequests} pending`, route: '/admin/service-requests', alert: stats.pendingRequests > 0 },
    { label: 'Events', icon: '📅', sub: `${stats.upcomingEvents} upcoming`, route: '/admin/event-management' },
    { label: 'Announcements', icon: '📢', sub: 'Manage announcements', route: '/admin/announcements' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.gold} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.adminLabel}>ADMIN</Text>
            <Text style={styles.pageTitle}>DASHBOARD</Text>
          </View>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
        </View>

        {/* Stats grid */}
        <View style={styles.statsGrid}>
          <StatCard label="Total Members" value={String(stats.totalMembers)} sub="Active" />
          <StatCard label="Monthly Revenue" value={`$${stats.mrr.toLocaleString()}`} sub="MRR" gold />
          <StatCard label="Storage" value={String(stats.storageMembers)} sub="Members" />
          <StatCard label="Social" value={String(stats.socialMembers)} sub="Members" />
        </View>

        {/* Navigation */}
        <View style={styles.navGrid}>
          {adminNav.map(item => (
            <TouchableOpacity
              key={item.route}
              style={styles.navCard}
              onPress={() => router.push(item.route as any)}
              activeOpacity={0.75}
            >
              <View style={styles.navCardRow}>
                <Text style={styles.navIcon}>{item.icon}</Text>
                {item.alert && <View style={styles.alertDot} />}
              </View>
              <Text style={styles.navLabel}>{item.label}</Text>
              <Text style={styles.navSub}>{item.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ label, value, sub, gold }: { label: string; value: string; sub: string; gold?: boolean }) {
  return (
    <Card style={statStyles.card}>
      <Text style={statStyles.label}>{label}</Text>
      <Text style={[statStyles.value, gold && statStyles.gold]}>{value}</Text>
      <Text style={statStyles.sub}>{sub}</Text>
    </Card>
  );
}

const statStyles = StyleSheet.create({
  card: { flex: 1 },
  label: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 11,
    letterSpacing: 0.5,
    color: Colors.secondary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  value: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 32,
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  sub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.secondary,
    marginTop: 2,
  },
  gold: { color: Colors.gold },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 12,
    paddingBottom: 24,
  },
  adminLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    letterSpacing: 2,
    color: Colors.gold,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  pageTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 32,
    letterSpacing: 3,
    color: Colors.primary,
  },
  backBtn: { paddingBottom: 4 },
  backText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  navGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  navCard: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: 20,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  navCardRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  navIcon: { fontSize: 28 },
  alertDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gold,
  },
  navLabel: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.primary,
  },
  navSub: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
  },
});
