import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  RefreshControl,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { Colors, BorderRadius } from '../../lib/theme';
import { Event, EventRsvpStatus } from '../../types';
import { Card } from '../../components/layout/Card';
import { Button } from '../../components/forms/Button';

function formatDate(dateStr: string, short = false): string {
  const date = new Date(dateStr);
  if (short) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function EventsScreen() {
  const { member } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [events, setEvents] = useState<Event[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [rsvpLoading, setRsvpLoading] = useState(false);

  async function fetchEvents() {
    if (!member) return;
    const now = new Date().toISOString();

    const { data: eventsData } = await supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: activeTab === 'upcoming' })
      .filter('event_date', activeTab === 'upcoming' ? 'gte' : 'lt', now);

    if (!eventsData) return;

    // Fetch RSVP statuses in batch
    const { data: rsvps } = await supabase
      .from('event_rsvps')
      .select('event_id, status')
      .eq('member_id', member.id)
      .in('event_id', eventsData.map(e => e.id));

    const rsvpMap = new Map(rsvps?.map(r => [r.event_id, r.status as EventRsvpStatus]));
    setEvents(eventsData.map(e => ({ ...e, rsvp_status: rsvpMap.get(e.id) })));
  }

  useEffect(() => { fetchEvents(); }, [member, activeTab]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchEvents();
    setRefreshing(false);
  }, [member, activeTab]);

  async function handleRsvp(event: Event, action: 'attending' | 'cancelled') {
    if (!member) return;
    setRsvpLoading(true);

    if (action === 'attending') {
      const { error } = await supabase.from('event_rsvps').upsert({
        event_id: event.id,
        member_id: member.id,
        status: 'attending',
      });
      if (!error) {
        setEvents(prev => prev.map(e => e.id === event.id ? { ...e, rsvp_status: 'attending' } : e));
        setSelectedEvent(prev => prev?.id === event.id ? { ...prev, rsvp_status: 'attending' } : prev);
      }
    } else {
      const { error } = await supabase
        .from('event_rsvps')
        .update({ status: 'cancelled' })
        .eq('event_id', event.id)
        .eq('member_id', member.id);
      if (!error) {
        setEvents(prev => prev.map(e => e.id === event.id ? { ...e, rsvp_status: undefined } : e));
        setSelectedEvent(prev => prev?.id === event.id ? { ...prev, rsvp_status: undefined } : prev);
      }
    }
    setRsvpLoading(false);
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>EVENTS</Text>
      </View>

      {/* Tab toggle */}
      <View style={styles.tabToggle}>
        {(['upcoming', 'past'] as const).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.gold} />}
      >
        {events.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyText}>
              {activeTab === 'upcoming' ? 'No upcoming events scheduled.' : 'No past events.'}
            </Text>
          </View>
        )}

        {events.map(event => (
          <TouchableOpacity
            key={event.id}
            onPress={() => setSelectedEvent(event)}
            activeOpacity={0.85}
            style={styles.eventWrapper}
          >
            <Card style={styles.eventCard}>
              {event.cover_image_url ? (
                <Image source={{ uri: event.cover_image_url }} style={styles.eventImage} resizeMode="cover" />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Text style={styles.placeholderEmoji}>📅</Text>
                </View>
              )}
              <View style={styles.eventInfo}>
                <Text style={styles.eventDateLabel}>{formatDate(event.event_date, true)}</Text>
                <Text style={styles.eventTitle}>{event.title}</Text>
                {event.location && <Text style={styles.eventLocation}>{event.location}</Text>}
                <View style={styles.eventFooter}>
                  {event.is_ticketed && event.ticket_price
                    ? <Text style={styles.price}>${event.ticket_price}</Text>
                    : <Text style={styles.free}>Free</Text>
                  }
                  {event.rsvp_status === 'attending' ? (
                    <View style={styles.attendingBadge}>
                      <Text style={styles.attendingText}>✓ Attending</Text>
                    </View>
                  ) : activeTab === 'upcoming' ? (
                    <TouchableOpacity
                      style={styles.rsvpBtn}
                      onPress={() => handleRsvp(event, 'attending')}
                    >
                      <Text style={styles.rsvpBtnText}>RSVP</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Event Detail Modal */}
      <Modal visible={!!selectedEvent} animationType="slide" presentationStyle="pageSheet">
        {selectedEvent && (
          <SafeAreaView style={styles.modal}>
            <TouchableOpacity onPress={() => setSelectedEvent(null)} style={styles.modalBackBtn}>
              <Text style={styles.modalBackText}>← Back</Text>
            </TouchableOpacity>

            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedEvent.cover_image_url ? (
                <Image source={{ uri: selectedEvent.cover_image_url }} style={styles.modalImage} resizeMode="cover" />
              ) : (
                <View style={styles.modalImagePlaceholder}>
                  <Text style={styles.modalPlaceholderEmoji}>📅</Text>
                </View>
              )}

              <View style={styles.modalContent}>
                <Text style={styles.modalDateLabel}>{formatDate(selectedEvent.event_date)}</Text>
                <Text style={styles.modalTitle}>{selectedEvent.title}</Text>
                {selectedEvent.location && (
                  <Text style={styles.modalLocation}>📍 {selectedEvent.location}</Text>
                )}
                {selectedEvent.description && (
                  <Text style={styles.modalDescription}>{selectedEvent.description}</Text>
                )}
                {selectedEvent.capacity && (
                  <View style={styles.capacityRow}>
                    <Text style={styles.capacityLabel}>CAPACITY</Text>
                    <Text style={styles.capacityValue}>{selectedEvent.capacity} guests</Text>
                  </View>
                )}
                {selectedEvent.is_ticketed && selectedEvent.ticket_price && (
                  <View style={styles.capacityRow}>
                    <Text style={styles.capacityLabel}>TICKET PRICE</Text>
                    <Text style={styles.capacityValue}>${selectedEvent.ticket_price}</Text>
                  </View>
                )}

                <View style={styles.modalActions}>
                  {selectedEvent.rsvp_status === 'attending' ? (
                    <>
                      <View style={styles.attendingBadgeLarge}>
                        <Text style={styles.attendingTextLarge}>✓ You're attending</Text>
                      </View>
                      <Button
                        title="Cancel RSVP"
                        onPress={() => handleRsvp(selectedEvent, 'cancelled')}
                        variant="outline"
                        loading={rsvpLoading}
                      />
                    </>
                  ) : activeTab === 'upcoming' ? (
                    <Button
                      title="RSVP — I'm Attending"
                      onPress={() => handleRsvp(selectedEvent, 'attending')}
                      loading={rsvpLoading}
                    />
                  ) : null}
                </View>
              </View>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  pageTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 32,
    letterSpacing: 3,
    color: Colors.primary,
  },
  tabToggle: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 4,
    marginBottom: 16,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  tabText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.secondary,
  },
  tabTextActive: { color: '#0A0A0A' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 },
  emptyState: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyIcon: { fontSize: 40, opacity: 0.3 },
  emptyText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
    textAlign: 'center',
  },
  eventWrapper: {},
  eventCard: { padding: 0, overflow: 'hidden' },
  eventImage: { width: '100%', height: 160 },
  imagePlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderEmoji: { fontSize: 36, opacity: 0.2 },
  eventInfo: { padding: 16, gap: 6 },
  eventDateLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    letterSpacing: 0.5,
    color: Colors.gold,
    textTransform: 'uppercase',
  },
  eventTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 22,
    letterSpacing: 0.3,
    color: Colors.primary,
  },
  eventLocation: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
  },
  eventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  price: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 16,
    color: Colors.primary,
  },
  free: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 14,
    color: Colors.secondary,
  },
  rsvpBtn: {
    backgroundColor: Colors.gold,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
  },
  rsvpBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    color: '#0A0A0A',
    letterSpacing: 0.5,
  },
  attendingBadge: {
    backgroundColor: 'rgba(67, 160, 71, 0.15)',
    borderWidth: 1,
    borderColor: Colors.success,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  attendingText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    color: Colors.success,
  },
  // Modal
  modal: { flex: 1, backgroundColor: Colors.background },
  modalBackBtn: { paddingHorizontal: 20, paddingVertical: 16 },
  modalBackText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  modalImage: { width: '100%', height: 240 },
  modalImagePlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalPlaceholderEmoji: { fontSize: 48, opacity: 0.2 },
  modalContent: { padding: 24, gap: 12 },
  modalDateLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    letterSpacing: 0.5,
    color: Colors.gold,
    textTransform: 'uppercase',
  },
  modalTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 32,
    letterSpacing: 0.5,
    color: Colors.primary,
  },
  modalLocation: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  modalDescription: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
    lineHeight: 22,
    marginTop: 8,
  },
  capacityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  capacityLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    letterSpacing: 1,
    color: Colors.secondary,
    textTransform: 'uppercase',
  },
  capacityValue: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.primary,
  },
  modalActions: { marginTop: 16, gap: 12 },
  attendingBadgeLarge: {
    backgroundColor: 'rgba(67, 160, 71, 0.1)',
    borderWidth: 1,
    borderColor: Colors.success,
    padding: 16,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  attendingTextLarge: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.success,
  },
});
