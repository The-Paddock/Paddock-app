import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, BorderRadius } from '../../lib/theme';
import { Event } from '../../types';
import { Card } from '../layout/Card';

interface EventCardProps {
  event: Event;
  onPress?: () => void;
  onRsvp?: () => void;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function EventCard({ event, onPress, onRsvp }: EventCardProps) {
  const rsvpStatus = event.rsvp_status;

  const rsvpConfig = rsvpStatus === 'attending'
    ? { label: 'Attending ✓', bg: 'rgba(67, 160, 71, 0.15)', color: Colors.success, border: Colors.success }
    : rsvpStatus === 'waitlist'
    ? { label: 'Waitlist', bg: 'rgba(212, 175, 55, 0.15)', color: Colors.gold, border: Colors.gold }
    : { label: 'RSVP', bg: Colors.gold, color: '#0A0A0A', border: Colors.gold };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <Card style={styles.card}>
        {event.cover_image_url ? (
          <Image
            source={{ uri: event.cover_image_url }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderText}>📅</Text>
          </View>
        )}
        <View style={styles.content}>
          <Text style={styles.date}>{formatDate(event.event_date)}</Text>
          <Text style={styles.title}>{event.title}</Text>
          {event.location && (
            <Text style={styles.location}>{event.location}</Text>
          )}
          <View style={styles.footer}>
            {event.is_ticketed && event.ticket_price && (
              <Text style={styles.price}>${event.ticket_price}</Text>
            )}
            {!event.is_ticketed && <Text style={styles.free}>Free</Text>}
            <TouchableOpacity
              onPress={onRsvp}
              style={[styles.rsvpBtn, { backgroundColor: rsvpConfig.bg, borderColor: rsvpConfig.border }]}
              disabled={rsvpStatus === 'attending'}
            >
              <Text style={[styles.rsvpText, { color: rsvpConfig.color }]}>{rsvpConfig.label}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 160,
  },
  imagePlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 36,
    opacity: 0.3,
  },
  content: {
    padding: 16,
    gap: 6,
  },
  date: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    letterSpacing: 0.5,
    color: Colors.gold,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 22,
    letterSpacing: 0.5,
    color: Colors.primary,
  },
  location: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
  },
  footer: {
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
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  rsvpText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 13,
    letterSpacing: 0.3,
  },
});
