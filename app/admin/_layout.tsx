import { Stack } from 'expo-router';
import { Colors } from '../../lib/theme';

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="members" />
      <Stack.Screen name="service-requests" />
      <Stack.Screen name="event-management" />
      <Stack.Screen name="announcements" />
    </Stack>
  );
}
