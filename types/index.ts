export type MembershipType = 'storage' | 'social';
export type MembershipStatus = 'active' | 'inactive' | 'pending' | 'founding';
export type StorageStatus = 'in_storage' | 'out' | 'in_service';
export type ServiceStatus = 'pending' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type EventRsvpStatus = 'attending' | 'waitlist' | 'cancelled';
export type PaymentStatus = 'succeeded' | 'pending' | 'failed';
export type PaymentType = 'monthly_dues' | 'entry_fee' | 'event_ticket' | 'other';
export type AnnouncementAudience = 'all' | 'storage' | 'social';
export type UserRole = 'member_storage' | 'member_social' | 'admin';

export interface Member {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  membership_type?: MembershipType;
  membership_status?: MembershipStatus;
  is_founding_member: boolean;
  stripe_customer_id?: string;
  monthly_rate?: number;
  entry_fee_paid: boolean;
  avatar_url?: string;
  bio?: string;
  joined_at: string;
  created_at: string;
  role?: UserRole;
}

export interface Vehicle {
  id: string;
  member_id: string;
  year?: number;
  make?: string;
  model?: string;
  color?: string;
  license_plate?: string;
  vin?: string;
  bay_number?: string;
  storage_status?: StorageStatus;
  photo_url?: string;
  notes?: string;
  created_at: string;
}

export interface Event {
  id: string;
  title: string;
  description?: string;
  event_date: string;
  location?: string;
  capacity?: number;
  is_members_only: boolean;
  is_ticketed: boolean;
  ticket_price?: number;
  cover_image_url?: string;
  created_by?: string;
  created_at: string;
  rsvp_status?: EventRsvpStatus;
  rsvp_count?: number;
}

export interface EventRsvp {
  id: string;
  event_id: string;
  member_id: string;
  status: EventRsvpStatus;
  created_at: string;
}

export interface ServiceRequest {
  id: string;
  member_id: string;
  vehicle_id?: string;
  service_type: string;
  requested_date?: string;
  notes?: string;
  status: ServiceStatus;
  admin_notes?: string;
  created_at: string;
  vehicle?: Vehicle;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  is_pinned: boolean;
  created_by?: string;
  created_at: string;
}

export interface Payment {
  id: string;
  member_id: string;
  stripe_payment_intent_id?: string;
  amount: number;
  payment_type: PaymentType;
  status: PaymentStatus;
  paid_at?: string;
  created_at: string;
}

export type ServiceType =
  | 'Full Detail'
  | 'Ceramic Coating — Express'
  | 'Ceramic Coating — Signature'
  | 'Ceramic Coating — Elite'
  | 'Paint Correction'
  | 'RestorFX'
  | 'Window Tint'
  | 'PPF'
  | 'Other';

export const SERVICE_TYPES: ServiceType[] = [
  'Full Detail',
  'Ceramic Coating — Express',
  'Ceramic Coating — Signature',
  'Ceramic Coating — Elite',
  'Paint Correction',
  'RestorFX',
  'Window Tint',
  'PPF',
  'Other',
];
