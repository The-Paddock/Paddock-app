import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { Colors } from '../../lib/theme';
import { Vehicle, Event, Announcement, ServiceRequest } from '../../types';
import { MembershipBadge } from '../../components/badges/MembershipBadge';
import { VehicleCard } from '../../components/cards/VehicleCard';
import { EventCard } from '../../components/cards/EventCard';
import { AnnouncementCard } from '../../components/cards/AnnouncementCard';
import { Card } from '../../components/layout/Card';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const router = useRouter();
  const { member } = useAuthStore();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [nextEvent, setNextEvent] = useState<Event | null>(null);
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [recentRequest, setRecentRequest] = useState<ServiceRequest | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const isStorage = member?.membership_type === 'storage';
  const isAdmin = member?.role === 'admin';
  const firstName = member?.full_name?.split(' ')[0] ?? 'Member';

  async function fetchData() {
    if (!member) return;

    const fetches: Promise<void>[] = [];

    // Fetch primary vehicle
    if (isStorage) {
      fetches.push(
        supabase
          .from('vehicles')
          .select('*')
          .eq('member_id', member.id)
          .limit(1)
          .single()
          .then(({ data }) => { if (data) setVehicle(data); })
      );
    }

    // Fetch next upcoming event
    fetches.push(
      supabase
        .from('events')
        .select('*')
        .gte('event_date', new Date().toISOString())
        .order('event_date', { ascending: true })
        .limit(1)
        .single()
        .then(async ({ data }) => {
          if (data) {
            // Check RSVP status
            const { data: rsvp } = await supabase
              .from('event_rsvps')
              .select('status')
              .eq('event_id', data.id)
              .eq('member_id', member.id)
              .single();
            setNextEvent({ ...data, rsvp_status: rsvp?.status });
          }
        })
    );

    // Fetch pinned announcement
    fetches.push(
      supabase
        .from('announcements')
        .select('*')
        .eq('is_pinned', true)
        .or(`audience.eq.all,audience.eq.${member.membership_type}`)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()
        .then(({ data }) => { if (data) setAnnouncement(data); })
    );

    // Fetch most recent service request
    if (isStorage) {
      fetches.push(
        supabase
          .from('service_requests')
          .select('*, vehicle:vehicles(*)')
          .eq('member_id', member.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single()
          .then(({ data }) => { if (data) setRecentRequest(data); })
      );
    }

    await Promise.allSettled(fetches);
  }

  useEffect(() => {
    fetchData();
  }, [member]);

  async function handleRefresh() {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }

  async function handleRsvp(eventId: string) {
    if (!member) return;
    await supabase.from('event_rsvps').upsert({
      event_id: eventId,
      member_id: member.id,
      status: 'attending',
    });
    setNextEvent(prev => prev ? { ...prev, rsvp_status: 'attending' } : null);
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.gold}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.name}>{firstName}</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.monogram}>TP</Text>
            {isAdmin && (
              <TouchableOpacity
                onPress={() => router.push('/admin')}
                style={styles.adminBtn}
              >
                <Text style={styles.adminBtnText}>ADMIN</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Membership badge */}
        {member && <MembershipBadge member={member} />}

        {/* Pinned announcement */}
        {announcement && !announcementDismissed && (
          <View style={styles.section}>
            <AnnouncementCard
              announcement={announcement}
              onDismiss={() => setAnnouncementDismissed(true)}
            />
          </View>
        )}

        {/* Vehicle quick card (storage members) */}
        {isStorage && vehicle && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Your Car</Text>
            <VehicleCard
              vehicle={vehicle}
              compact
              onPress={() => router.push('/(tabs)/garage')}
            />
          </View>
        )}

        {/* Next event */}
        {nextEvent && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Upcoming Event</Text>
            <EventCard
              event={nextEvent}
              onPress={() => router.push('/(tabs)/events')}
              onRsvp={() => handleRsvp(nextEvent.id)}
            />
          </View>
        )}

        {/* Recent activity */}
        {recentRequest && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Recent Activity</Text>
            <Card>
              <Text style={styles.activityLabel}>SERVICE REQUEST</Text>
              <Text style={styles.activityTitle}>{recentRequest.service_type}</Text>
              <Text style={styles.activityStatus}>Status: {recentRequest.status}</Text>
            </Card>
          </View>
        )}

        {/* Quick actions */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Quick Actions</Text>
          <View style={styles.quickActions}>
            {isStorage && (
              <TouchableOpacity
                style={styles.quickAction}
                onPress={() => router.push('/(tabs)/garage')}
                activeOpacity={0.7}
              >
                <Text style={styles.quickActionIcon}>🔧</Text>
                <Text style={styles.quickActionText}>Request Service</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/events')}
              activeOpacity={0.7}
            >
              <Text style={styles.quickActionIcon}>📅</Text>
              <Text style={styles.quickActionText}>View Events</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/account')}
              activeOpacity={0.7}
            >
              <Text style={styles.quickActionIcon}>✉️</Text>
              <Text style={styles.quickActionText}>Contact Us</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 12,
    paddingBottom: 20,
  },
  greeting: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  name: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 36,
    letterSpacing: 0.5,
    color: Colors.primary,
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  monogram: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 24,
    letterSpacing: 3,
    color: Colors.gold,
  },
  adminBtn: {
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    borderWidth: 1,
    borderColor: Colors.gold,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  adminBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 10,
    letterSpacing: 1,
    color: Colors.gold,
  },
  section: {
    marginTop: 24,
    gap: 10,
  },
  sectionLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    letterSpacing: 1.5,
    color: Colors.secondary,
    textTransform: 'uppercase',
  },
  activityLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 10,
    letterSpacing: 1.5,
    color: Colors.secondary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  activityTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 16,
    color: Colors.primary,
    marginBottom: 4,
  },
  activityStatus: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
    textTransform: 'capitalize',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
  },
  quickAction: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickActionIcon: {
    fontSize: 24,
  },
  quickActionText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Colors.secondary,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
});
