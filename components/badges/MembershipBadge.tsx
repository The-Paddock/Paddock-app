import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, BorderRadius } from '../../lib/theme';
import { Member } from '../../types';

interface MembershipBadgeProps {
  member: Member;
}

export function MembershipBadge({ member }: MembershipBadgeProps) {
  const label = getBadgeLabel(member);
  return (
    <View style={styles.badge}>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

function getBadgeLabel(member: Member): string {
  const parts: string[] = [];
  if (member.is_founding_member) parts.push('Founding');
  if (member.membership_type === 'storage') {
    parts.push('Storage Member');
  } else {
    parts.push('Social Member');
  }
  return parts.join(' ');
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderWidth: 1,
    borderColor: Colors.gold,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  text: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    letterSpacing: 0.8,
    color: Colors.gold,
    textTransform: 'uppercase',
  },
});
