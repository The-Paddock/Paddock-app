import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { Colors, BorderRadius } from '../../lib/theme';
import { ServiceRequest, ServiceStatus } from '../../types';
import { Card } from '../../components/layout/Card';
import { StatusBadge } from '../../components/badges/StatusBadge';
import { Button } from '../../components/forms/Button';

const STATUS_FLOW: ServiceStatus[] = ['pending', 'scheduled', 'in_progress', 'completed', 'cancelled'];

const STATUS_LABELS: Record<ServiceStatus, string> = {
  pending: 'Pending',
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export default function ServiceRequestsAdmin() {
  const router = useRouter();
  const [requests, setRequests] = useState<(ServiceRequest & { member?: { full_name: string; email: string } })[]>([]);
  const [filterStatus, setFilterStatus] = useState<ServiceStatus | 'all'>('pending');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<typeof requests[0] | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  async function fetchRequests() {
    let query = supabase
      .from('service_requests')
      .select(`
        *,
        vehicle:vehicles(*),
        member:members(full_name, email)
      `)
      .order('created_at', { ascending: false });

    if (filterStatus !== 'all') {
      query = query.eq('status', filterStatus);
    }

    const { data } = await query;
    if (data) setRequests(data as any);
  }

  useEffect(() => { fetchRequests(); }, [filterStatus]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchRequests();
    setRefreshing(false);
  }, [filterStatus]);

  function openRequest(req: typeof requests[0]) {
    setSelectedRequest(req);
    setAdminNotes(req.admin_notes ?? '');
  }

  async function updateStatus(newStatus: ServiceStatus) {
    if (!selectedRequest) return;
    setUpdating(true);

    const { error } = await supabase
      .from('service_requests')
      .update({ status: newStatus, admin_notes: adminNotes || null })
      .eq('id', selectedRequest.id);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setSelectedRequest(prev => prev ? { ...prev, status: newStatus, admin_notes: adminNotes } : null);
      await fetchRequests();
      Alert.alert('Updated', `Request marked as ${STATUS_LABELS[newStatus]}`);
    }
    setUpdating(false);
  }

  const filterOptions: (ServiceStatus | 'all')[] = ['all', 'pending', 'scheduled', 'in_progress', 'completed'];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.pageTitle}>SERVICE REQUESTS</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Status filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {filterOptions.map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.filterBtn, filterStatus === s && styles.filterBtnActive]}
            onPress={() => setFilterStatus(s)}
          >
            <Text style={[styles.filterText, filterStatus === s && styles.filterTextActive]}>
              {s === 'all' ? 'All' : STATUS_LABELS[s as ServiceStatus]}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.gold} />}
      >
        {requests.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No service requests.</Text>
          </View>
        )}
        {requests.map(req => (
          <TouchableOpacity key={req.id} onPress={() => openRequest(req)} activeOpacity={0.8}>
            <Card style={styles.reqCard}>
              <View style={styles.reqHeader}>
                <Text style={styles.reqMember}>{(req.member as any)?.full_name ?? 'Unknown'}</Text>
                <StatusBadge status={req.status} />
              </View>
              <Text style={styles.reqService}>{req.service_type}</Text>
              {req.vehicle && (
                <Text style={styles.reqVehicle}>
                  {[req.vehicle.year, req.vehicle.make, req.vehicle.model].filter(Boolean).join(' ')}
                  {req.vehicle.bay_number ? ` — Bay ${req.vehicle.bay_number}` : ''}
                </Text>
              )}
              {req.requested_date && (
                <Text style={styles.reqDate}>Requested for {req.requested_date}</Text>
              )}
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Request detail modal */}
      <Modal visible={!!selectedRequest} animationType="slide" presentationStyle="pageSheet">
        {selectedRequest && (
          <SafeAreaView style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>REQUEST DETAIL</Text>
              <TouchableOpacity onPress={() => setSelectedRequest(null)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <Text style={styles.detailMember}>{(selectedRequest.member as any)?.full_name}</Text>
              <Text style={styles.detailEmail}>{(selectedRequest.member as any)?.email}</Text>

              <View style={styles.detailSep} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>SERVICE</Text>
                <Text style={styles.detailValue}>{selectedRequest.service_type}</Text>
              </View>
              {selectedRequest.vehicle && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>VEHICLE</Text>
                  <Text style={styles.detailValue}>
                    {[selectedRequest.vehicle.year, selectedRequest.vehicle.make, selectedRequest.vehicle.model].filter(Boolean).join(' ')}
                  </Text>
                </View>
              )}
              {selectedRequest.requested_date && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>REQUESTED DATE</Text>
                  <Text style={styles.detailValue}>{selectedRequest.requested_date}</Text>
                </View>
              )}
              {selectedRequest.notes && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>MEMBER NOTES</Text>
                  <Text style={styles.detailValue}>{selectedRequest.notes}</Text>
                </View>
              )}

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>CURRENT STATUS</Text>
                <StatusBadge status={selectedRequest.status} />
              </View>

              <View style={styles.detailSep} />

              {/* Admin notes */}
              <Text style={styles.notesLabel}>Admin Notes</Text>
              <TextInput
                style={styles.notesInput}
                placeholder="Add internal notes..."
                placeholderTextColor={Colors.secondary}
                value={adminNotes}
                onChangeText={setAdminNotes}
                multiline
                numberOfLines={3}
              />

              {/* Status update buttons */}
              <Text style={styles.statusUpdateLabel}>Update Status</Text>
              <View style={styles.statusButtons}>
                {STATUS_FLOW.filter(s => s !== selectedRequest.status).map(s => (
                  <TouchableOpacity
                    key={s}
                    style={[styles.statusBtn, s === 'cancelled' && styles.statusBtnCancel]}
                    onPress={() => updateStatus(s)}
                    disabled={updating}
                  >
                    <Text style={[styles.statusBtnText, s === 'cancelled' && styles.statusBtnTextCancel]}>
                      Mark {STATUS_LABELS[s]}
                    </Text>
                  </TouchableOpacity>
                ))}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  backText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 20,
    color: Colors.secondary,
  },
  pageTitle: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 24,
    letterSpacing: 2,
    color: Colors.primary,
  },
  filterRow: { paddingHorizontal: 20, paddingBottom: 16, gap: 8 },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterBtnActive: { backgroundColor: Colors.gold, borderColor: Colors.gold },
  filterText: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 13,
    color: Colors.secondary,
  },
  filterTextActive: { color: '#0A0A0A' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.secondary,
  },
  reqCard: { gap: 6 },
  reqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reqMember: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 15,
    color: Colors.primary,
    flex: 1,
    marginRight: 8,
  },
  reqService: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 20,
    letterSpacing: 0.3,
    color: Colors.primary,
  },
  reqVehicle: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 13,
    color: Colors.secondary,
  },
  reqDate: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: Colors.secondary,
    marginTop: 2,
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
  modalClose: {
    fontSize: 18,
    color: Colors.secondary,
    padding: 4,
  },
  modalContent: { padding: 24, gap: 8 },
  detailMember: {
    fontFamily: 'BarlowCondensed_700Bold',
    fontSize: 28,
    letterSpacing: 0.5,
    color: Colors.primary,
  },
  detailEmail: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 14,
    color: Colors.secondary,
    marginTop: 2,
  },
  detailSep: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  detailRow: {
    gap: 4,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  detailLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 10,
    letterSpacing: 1.5,
    color: Colors.secondary,
    textTransform: 'uppercase',
  },
  detailValue: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.primary,
  },
  notesLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    letterSpacing: 1,
    color: Colors.secondary,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 8,
  },
  notesInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: 14,
    fontFamily: 'DMSans_400Regular',
    fontSize: 15,
    color: Colors.primary,
    height: 80,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  statusUpdateLabel: {
    fontFamily: 'DMSans_500Medium',
    fontSize: 12,
    letterSpacing: 1,
    color: Colors.secondary,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  statusButtons: { gap: 10 },
  statusBtn: {
    padding: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    alignItems: 'center',
  },
  statusBtnCancel: {
    borderColor: Colors.error,
    backgroundColor: 'rgba(229, 57, 53, 0.08)',
  },
  statusBtnText: {
    fontFamily: 'DMSans_700Bold',
    fontSize: 14,
    color: Colors.gold,
    letterSpacing: 0.3,
  },
  statusBtnTextCancel: { color: Colors.error },
});
