import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { Colors, BorderRadius } from '../../lib/theme';
import { Vehicle, ServiceRequest, SERVICE_TYPES, ServiceType } from '../../types';
import { VehicleCard } from '../../components/cards/VehicleCard';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { Card } from '../../components/layout/Card';
import { Button } from '../../components/forms/Button';
import { Input } from '../../components/forms/Input';

export default function GarageScreen() {
  const { member } = useAuthStore();
  const isStorage = member?.membership_type === 'storage';

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);

  // Service request form state
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedService, setSelectedService] = useState<ServiceType | ''>('');
  const [serviceNotes, setServiceNotes] = useState('');
  const [preferredDate, setPreferredDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function fetchData() {
    if (!member) return;

    const [vehiclesRes, requestsRes] = await Promise.all([
      supabase.from('vehicles').select('*').eq('member_id', member.id).order('created_at'),
      supabase
        .from('service_requests')
        .select('*, vehicle:vehicles(*)')
        .eq('member_id', member.id)
        .order('created_at', { ascending: false }),
    ]);

    if (vehiclesRes.data) setVehicles(vehiclesRes.data);
    if (requestsRes.data) setServiceRequests(requestsRes.data);
    if (vehiclesRes.data?.[0]) setSelectedVehicleId(vehiclesRes.data[0].id);
  }

  useEffect(() => { fetchData(); }, [member]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [member]);

  async function handleSubmitService() {
    if (!member || !selectedVehicleId || !selectedService) {
      Alert.alert('Missing Info', 'Please select a vehicle and service type.');
      return;
    }
    setSubmitting(true);

    const { error } = await supabase.from('service_requests').insert({
      member_id: member.id,
      vehicle_id: selectedVehicleId,
      service_type: selectedService,
      requested_date: preferredDate.toISOString().split('T')[0],
      notes: serviceNotes || null,
      status: 'pending',
    });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setShowServiceModal(false);
      setSelectedService('');
      setServiceNotes('');
      setPreferredDate(new Date());
      await fetchData();
      Alert.alert('Request Submitted', 'We\'ll be in touch to confirm your service appointment.');
    }
    setSubmitting(false);
  }

  // Social member view
  if (!isStorage) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.pageTitle}>THE CLUB</Text>
          <Card style={styles.clubCard}>
            <Text style={styles.clubEmoji}>🥂</Text>
            <Text style={styles.clubTitle}>Vero Beach's Premier\nAutomotive Social Club</Text>
            <Text style={styles.clubBody}>
              Access to the lounge, exclusive events, and a community of passionate car enthusiasts.
            </Text>
          </Card>
          <Card>
            <Text style={styles.amenityTitle}>Member Amenities</Text>
            {['Lounge Access', 'Member Events', 'Concierge Service', 'Private Community'].map(a => (
              <View key={a} style={styles.amenityRow}>
                <Text style={styles.amenityDot}>●</Text>
                <Text style={styles.amenityText}>{a}</Text>
              </View>
            ))}
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  const formatServiceDate = (dateStr?: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.gold} />}
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>MY GARAGE</Text>
          <TouchableOpacity style={styles.addBtn}>
            <Text style={styles.addBtnText}>+ Add Vehicle</Text>
          </TouchableOpacity>
        </View>

        {/* Vehicles */}
        {vehicles.map(v => (
          <View key={v.id} style={styles.vehicleWrapper}>
            <VehicleCard vehicle={v} />
          </View>
        ))}

        {vehicles.length === 0 && (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyText}>No vehicles added yet.</Text>
          </Card>
        )}

        {/* Request Service CTA */}
        <Button
          title="Request Service"
          onPress={() => setShowServiceModal(true)}
          style={styles.serviceCta}
        />

        {/* Service History */}
        {serviceRequests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Service History</Text>
            {serviceRequests.map(req => (
              <Card key={req.id} style={styles.requestCard}>
                <View style={styles.requestRow}>
                  <View style={styles.requestInfo}>
                    <Text style={styles.requestType}>{req.service_type}</Text>
                    <Text style={styles.requestDate}>{formatServiceDate(req.requested_date)}</Text>
                    {req.admin_notes && (
                      <Text style={styles.requestNotes}>{req.admin_notes}</Text>
                    )}
                  </View>
                  <StatusBadge status={req.status} />
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Service Request Modal */}
      <Modal visible={showServiceModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>REQUEST SERVICE</Text>
            <TouchableOpacity onPress={() => setShowServiceModal(false)}>
              <Text style={styles.modalClose}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            {/* Vehicle selection */}
            {vehicles.length > 1 && (
              <View style={styles.modalSection}>
                <Text style={styles.fieldLabel}>SELECT VEHICLE</Text>
                {vehicles.map(v => (
                  <TouchableOpacity
                    key={v.id}
                    style={[styles.selectOption, selectedVehicleId === v.id && styles.selectOptionActive]}
                    onPress={() => setSelectedVehicleId(v.id)}
                  >
                    <Text style={[styles.selectOptionText, selectedVehicleId === v.id && styles.selectOptionTextActive]}>
                      {[v.year, v.make, v.model].filter(Boolean).join(' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Service type selection */}
            <View style={styles.modalSection}>
              <Text style={styles.fieldLabel}>SERVICE TYPE</Text>
              <View style={styles.serviceGrid}>
                {SERVICE_TYPES.map(type => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.serviceOption, selectedService === type && styles.serviceOptionActive]}
                    onPress={() => setSelectedService(type)}
                  >
                    <Text style={[styles.serviceOptionText, selectedService === type && styles.serviceOptionTextActive]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Preferred date */}
            <View style={styles.modalSection}>
              <Text style={styles.fieldLabel}>PREFERRED DATE</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.dateButtonText}>
                  {preferredDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={preferredDate}
                  mode="date"
                  display="default"
                  minimumDate={new Date()}
                  onChange={(_, date) => {
                    setShowDatePicker(Platform.OS === 'ios');
                    if (date) setPreferredDate(date);
                  }}
                />
              )}
            </View>

            {/* Notes */}
            <View style={styles.modalSection}>
              <Input
                label="Notes (Optional)"
                placeholder="Any specific requests or details..."
                value={serviceNotes}
                onChangeText={setServiceNotes}
                multiline
                numberOfLines={3}
                style={{ height: 80, textAlignVertical: 'top' }}
              />
            </View>

            <Button
              title="Submit Request"
              onPress={handleSubmitService}
              loading={submitting}
              disabled={!selectedService || !selectedVehicleId}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 20,
  },
  pageTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 32,
    letterSpacing: 3,
    color: Colors.primary,
  },
  addBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addBtnText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.secondary,
  },
  vehicleWrapper: { marginBottom: 16 },
  emptyCard: { alignItems: 'center', padding: 32 },
  emptyText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  serviceCta: { marginTop: 8, marginBottom: 8 },
  section: { marginTop: 28, gap: 12 },
  sectionLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    letterSpacing: 1.5,
    color: Colors.secondary,
    textTransform: 'uppercase',
  },
  requestCard: { gap: 0 },
  requestRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  requestInfo: { flex: 1, marginRight: 8 },
  requestType: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.primary,
    marginBottom: 4,
  },
  requestDate: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
  },
  requestNotes: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
    fontStyle: 'italic',
    marginTop: 4,
  },
  // Club view
  clubCard: { alignItems: 'center', padding: 32, gap: 12 },
  clubEmoji: { fontSize: 40 },
  clubTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 26,
    letterSpacing: 0.5,
    color: Colors.primary,
    textAlign: 'center',
  },
  clubBody: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  amenityTitle: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.primary,
    marginBottom: 12,
  },
  amenityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  amenityDot: { fontSize: 6, color: Colors.gold },
  amenityText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
  },
  // Modal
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
    fontSize: 24,
    letterSpacing: 2,
    color: Colors.primary,
  },
  modalClose: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 18,
    color: Colors.secondary,
    padding: 4,
  },
  modalContent: { paddingHorizontal: 20, paddingBottom: 40 },
  modalSection: { marginTop: 24 },
  fieldLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 11,
    letterSpacing: 1.5,
    color: Colors.secondary,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  selectOption: {
    padding: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  selectOptionActive: {
    borderColor: Colors.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
  },
  selectOptionText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  selectOptionTextActive: { color: Colors.gold },
  serviceGrid: { gap: 8 },
  serviceOption: {
    padding: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  serviceOptionActive: {
    borderColor: Colors.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
  },
  serviceOptionText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  serviceOptionTextActive: { color: Colors.gold },
  dateButton: {
    padding: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  dateButtonText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.primary,
  },
});
