import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, BorderRadius } from '../../lib/theme';
import { Announcement } from '../../types';

interface AnnouncementCardProps {
  announcement: Announcement;
  onDismiss?: () => void;
}

export function AnnouncementCard({ announcement, onDismiss }: AnnouncementCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.pinRow}>
          <Text style={styles.pinIcon}>📌</Text>
          <Text style={styles.pinLabel}>ANNOUNCEMENT</Text>
        </View>
        {onDismiss && (
          <TouchableOpacity onPress={onDismiss} style={styles.dismissBtn}>
            <Text style={styles.dismissText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
      <Text style={styles.title}>{announcement.title}</Text>
      <Text style={styles.body}>{announcement.body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
    borderRadius: BorderRadius.md,
    padding: 16,
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pinIcon: {
    fontSize: 12,
  },
  pinLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 10,
    letterSpacing: 1.5,
    color: Colors.gold,
    textTransform: 'uppercase',
  },
  dismissBtn: {
    padding: 4,
  },
  dismissText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
  },
  title: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.primary,
    marginTop: 4,
  },
  body: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
    lineHeight: 20,
  },
});
