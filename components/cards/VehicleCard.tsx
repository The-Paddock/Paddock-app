import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, BorderRadius } from '../../lib/theme';
import { Vehicle } from '../../types';
import { StatusBadge } from '../badges/StatusBadge';
import { Card } from '../layout/Card';

interface VehicleCardProps {
  vehicle: Vehicle;
  onPress?: () => void;
  compact?: boolean;
}

export function VehicleCard({ vehicle, onPress, compact = false }: VehicleCardProps) {
  const displayName = [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(' ');

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} disabled={!onPress}>
      <Card style={styles.card}>
        {vehicle.photo_url && (
          <Image
            source={{ uri: vehicle.photo_url }}
            style={compact ? styles.compactImage : styles.image}
            resizeMode="cover"
          />
        )}
        {!vehicle.photo_url && (
          <View style={[compact ? styles.compactImage : styles.image, styles.imagePlaceholder]}>
            <Text style={styles.placeholderText}>🚗</Text>
          </View>
        )}
        <View style={styles.info}>
          <View style={styles.row}>
            <Text style={styles.vehicleName}>{displayName || 'My Vehicle'}</Text>
            {vehicle.storage_status && (
              <StatusBadge status={vehicle.storage_status} />
            )}
          </View>
          {vehicle.color && (
            <Text style={styles.detail}>{vehicle.color}</Text>
          )}
          {vehicle.bay_number && (
            <View style={styles.bayRow}>
              <Text style={styles.bayLabel}>BAY</Text>
              <Text style={styles.bayNumber}>{vehicle.bay_number}</Text>
            </View>
          )}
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
    height: 180,
    backgroundColor: Colors.border,
  },
  compactImage: {
    width: '100%',
    height: 120,
    backgroundColor: Colors.border,
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 40,
    opacity: 0.3,
  },
  info: {
    padding: 16,
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vehicleName: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 17,
    color: Colors.primary,
    flex: 1,
    marginRight: 8,
  },
  detail: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
  },
  bayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  bayLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 10,
    letterSpacing: 1.5,
    color: Colors.secondary,
    textTransform: 'uppercase',
  },
  bayNumber: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 20,
    letterSpacing: 1,
    color: Colors.gold,
  },
});
