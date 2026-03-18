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
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { Colors, BorderRadius } from '../../lib/theme';
import { Event } from '../../types';
import { Card } from '../../components/layout/Card';
import { Input } from '../../components/forms/Input';
import { Button } from '../../components/forms/Button';

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

export default function EventManagement() {
  const router = useRouter();
  const { member } = useAuthStore();
  const [events, setEvents] = useState<(Event & { rsvp_count?: number })[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [capacity, setCapacity] = useState('');
  const [eventDate, setEventDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isTicketed, setIsTicketed] = useState(false);
  const [ticketPrice, setTicketPrice] = useState('');
  const [saving, setSaving] = useState(false);

  async function fetchEvents() {
    const { data: eventsData } = await supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: false });
    if (!eventsData) return;

    // Get RSVP counts
    const { data: rsvps } = await supabase
      .from('event_rsvps')
      .select('event_id')
      .eq('status', 'attending')
      .in('event_id', eventsData.map(e => e.id));

    const rsvpCounts = new Map<string, number>();
    rsvps?.forEach(r => {
      rsvpCounts.set(r.event_id, (rsvpCounts.get(r.event_id) ?? 0) + 1);
    });

    setEvents(eventsData.map(e => ({ ...e, rsvp_count: rsvpCounts.get(e.id) ?? 0 })));
  }

  useEffect(() => { fetchEvents(); }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchEvents();
    setRefreshing(false);
  }, []);

  async function handleCreate() {
    if (!title || !eventDate) {
      Alert.alert('Missing Fields', 'Please fill in at least a title and date.');
      return;
    }
    setSaving(true);

    const { error } = await supabase.from('events').insert({
      title,
      description: description || null,
      event_date: eventDate.toISOString(),
      location: location || null,
      capacity: capacity ? parseInt(capacity) : null,
      is_ticketed: isTicketed,
      ticket_price: isTicketed && ticketPrice ? parseFloat(ticketPrice) : null,
      is_members_only: true,
      created_by: member?.id,
    });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setShowCreate(false);
      setTitle(''); setDescription(''); setLocation('');
      setCapacity(''); setIsTicketed(false); setTicketPrice('');
      setEventDate(new Date());
      await fetchEvents();
    }
    setSaving(false);
  }

  async function deleteEvent(id: string) {
    Alert.alert('Delete Event', 'This will also remove all RSVPs. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('events').delete().eq('id', id);
          await fetchEvents();
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.pageTitle}>EVENTS</Text>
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
        {events.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No events yet.</Text>
          </View>
        )}
        {events.map(event => {
          const isPast = new Date(event.event_date) < new Date();
          return (
            <Card key={event.id} style={styles.eventCard}>
              <View style={styles.eventHeader}>
                <View style={styles.eventMeta}>
                  <Text style={[styles.eventDateLabel, isPast && styles.pastLabel]}>
                    {formatDate(event.event_date)}
                  </Text>
                  {isPast && <Text style={styles.pastBadge}>PAST</Text>}
                </View>
                <TouchableOpacity onPress={() => deleteEvent(event.id)} style={styles.deleteBtn}>
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.eventTitle}>{event.title}</Text>
              {event.location && <Text style={styles.eventLocation}>{event.location}</Text>}
              <View style={styles.eventStats}>
                <Text style={styles.rsvpCount}>
                  {event.rsvp_count} RSVPs
                  {event.capacity ? ` / ${event.capacity}` : ''}
                </Text>
                {event.is_ticketed && event.ticket_price && (
                  <Text style={styles.ticketPrice}>${event.ticket_price}</Text>
                )}
              </View>
            </Card>
          );
        })}
      </ScrollView>

      {/* Create event modal */}
      <Modal visible={showCreate} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>NEW EVENT</Text>
            <TouchableOpacity onPress={() => setShowCreate(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Input label="Event Title" placeholder="e.g., Track Night at Palm Beach" value={title} onChangeText={setTitle} />
            <Input
              label="Description"
              placeholder="Event details..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              style={{ height: 80, textAlignVertical: 'top' }}
            />
            <Input label="Location" placeholder="e.g., The Paddock, Vero Beach" value={location} onChangeText={setLocation} />
            <Input label="Capacity" placeholder="Max attendees" value={capacity} onChangeText={setCapacity} keyboardType="number-pad" />

            {/* Date picker */}
            <Text style={styles.fieldLabel}>EVENT DATE & TIME</Text>
            <TouchableOpacity style={styles.dateBtn} onPress={() => setShowDatePicker(true)}>
              <Text style={styles.dateBtnText}>{eventDate.toLocaleString('en-US', {
                weekday: 'short', month: 'long', day: 'numeric',
                hour: 'numeric', minute: '2-digit',
              })}</Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={eventDate}
                mode="datetime"
                display="default"
                minimumDate={new Date()}
                onChange={(_, date) => {
                  setShowDatePicker(Platform.OS === 'ios');
                  if (date) setEventDate(date);
                }}
              />
            )}

            <View style={styles.ticketRow}>
              <Text style={styles.ticketLabel}>Ticketed Event</Text>
              <Switch
                value={isTicketed}
                onValueChange={setIsTicketed}
                trackColor={{ false: Colors.border, true: Colors.gold }}
                thumbColor={Colors.primary}
              />
            </View>
            {isTicketed && (
              <Input label="Ticket Price ($)" placeholder="0.00" value={ticketPrice} onChangeText={setTicketPrice} keyboardType="decimal-pad" />
            )}

            <Button title="Create Event" onPress={handleCreate} loading={saving} style={styles.submitBtn} />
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
    fontSize: 24,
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
  emptyText: { fontFamily: 'DMSans_400Regular', fontSize: 15, color: Colors.secondary },
  eventCard: { gap: 6 },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  eventMeta: { flex: 1, gap: 4 },
  eventDateLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    color: Colors.gold,
    letterSpacing: 0.3,
  },
  pastLabel: { color: Colors.secondary },
  pastBadge: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 10,
    letterSpacing: 1,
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
  eventTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 20,
    color: Colors.primary,
  },
  eventLocation: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
  },
  eventStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  rsvpCount: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.secondary,
  },
  ticketPrice: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    color: Colors.gold,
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
  dateBtn: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: 14,
    marginBottom: 16,
  },
  dateBtnText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.primary,
  },
  ticketRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  ticketLabel: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.primary,
  },
  submitBtn: { marginTop: 8 },
});
