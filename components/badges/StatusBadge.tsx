import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, BorderRadius } from '../../lib/theme';
import { StorageStatus, ServiceStatus } from '../../types';

type Status = StorageStatus | ServiceStatus;

interface StatusBadgeProps {
  status: Status;
}

const STATUS_CONFIG: Record<Status, { label: string; color: string; bg: string }> = {
  in_storage: { label: 'In Storage', color: Colors.success, bg: 'rgba(67, 160, 71, 0.15)' },
  out: { label: 'Out', color: Colors.secondary, bg: 'rgba(136, 136, 136, 0.15)' },
  in_service: { label: 'In Service', color: Colors.gold, bg: 'rgba(212, 175, 55, 0.15)' },
  pending: { label: 'Pending', color: Colors.gold, bg: 'rgba(212, 175, 55, 0.15)' },
  scheduled: { label: 'Scheduled', color: '#42A5F5', bg: 'rgba(66, 165, 245, 0.15)' },
  in_progress: { label: 'In Progress', color: Colors.gold, bg: 'rgba(212, 175, 55, 0.15)' },
  completed: { label: 'Completed', color: Colors.success, bg: 'rgba(67, 160, 71, 0.15)' },
  cancelled: { label: 'Cancelled', color: Colors.error, bg: 'rgba(229, 57, 53, 0.15)' },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  if (!config) return null;

  return (
    <View style={[styles.badge, { backgroundColor: config.bg, borderColor: config.color }]}>
      <View style={[styles.dot, { backgroundColor: config.color }]} />
      <Text style={[styles.text, { color: config.color }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    letterSpacing: 0.5,
  },
});
