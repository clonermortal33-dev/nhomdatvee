import { useEffect, useState } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { restoreSavedSession, useAppSession, useSessionReady } from '@/lib/auth';
import { restoreBookings } from '@/lib/travel-data';
import { restoreTravelExtras } from '@/lib/travel-extras';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const session = useAppSession();
  const sessionReady = useSessionReady();

  useEffect(() => {
    void restoreSavedSession()
      .catch((error: unknown) => console.error('Không thể khôi phục phiên đăng nhập:', error))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!sessionReady) return;
    void Promise.all([restoreBookings(), restoreTravelExtras()])
      .catch((error: unknown) => console.error('Không thể khôi phục dữ liệu du lịch đã lưu:', error));
  }, [sessionReady, session?.user.id]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F4F8FC' } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="results" />
        <Stack.Screen name="flight-catalog" />
        <Stack.Screen name="flight-detail" />
        <Stack.Screen name="service-detail" />
        <Stack.Screen name="checkout" />
        <Stack.Screen name="confirmation" />
        <Stack.Screen name="support" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="admin-content" />
        <Stack.Screen name="admin-bookings" />
        <Stack.Screen name="admin-vouchers" />
        <Stack.Screen name="hotels" />
        <Stack.Screen name="transport" />
        <Stack.Screen name="catalog" />
        <Stack.Screen name="member-tools" />
        <Stack.Screen name="tours" />
        <Stack.Screen name="tour-detail" />
        <Stack.Screen name="tour-booking" />
        <Stack.Screen name="tour-bookings" />
        <Stack.Screen name="tour-booking-detail" />
        <Stack.Screen name="add-tour" />
        <Stack.Screen name="add-flight" />
        <Stack.Screen name="edit-booking" />
      </Stack>
    </ThemeProvider>
  );
}
