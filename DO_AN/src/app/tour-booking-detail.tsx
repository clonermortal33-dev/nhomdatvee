import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppSession } from '@/lib/auth';
import { formatTravelDate, formatVnd } from '@/lib/travel-data';
import { getTourBooking, type TourBooking } from '@/lib/tour-bookings-api';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

const BLUE = '#008FD3';
const INK = '#18334A';

export default function TourBookingDetailScreen() {
  const responsive = useResponsiveLayout();
  const session = useAppSession();
  const params = useLocalSearchParams<{ bookingId?: string }>();
  const bookingId = typeof params.bookingId === 'string' ? params.bookingId : '';
  const [result, setResult] = useState<{ id: string; booking: TourBooking | null; error: string } | null>(null);
  const loading = Boolean(bookingId && (!result || result.id !== bookingId));
  const booking = result?.id === bookingId ? result.booking : null;
  const error = !bookingId ? 'Mã đơn tour không hợp lệ.' : result?.id === bookingId ? result.error : '';

  useEffect(() => {
    if (!bookingId) return undefined;
    let active = true;
    void getTourBooking(bookingId).then((value) => {
      if (active) setResult({ id: bookingId, booking: value, error: '' });
    }).catch((cause: unknown) => {
      if (active) setResult({ id: bookingId, booking: null, error: cause instanceof Error ? cause.message : 'Không thể tải đơn tour.' });
    });
    return () => { active = false; };
  }, [bookingId]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 760 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={styles.back}>‹  Quay lại đơn tour</Text></Pressable>
        <Text style={styles.eyebrow}>HUYCO TRAVEL · ĐƠN ĐẶT TOUR</Text>
        <Text style={styles.title}>Chi tiết đơn đã đặt</Text>
        {loading ? (
          <View style={styles.state}><ActivityIndicator color={BLUE} /><Text style={styles.muted}>Đang tải thông tin đơn…</Text></View>
        ) : !session ? (
          <View style={styles.state}><Text style={styles.sectionTitle}>Cần đăng nhập</Text><Text style={styles.muted}>Đăng nhập vào tài khoản đã đặt tour để xem thông tin đơn.</Text><Pressable onPress={() => router.push('/profile')} style={styles.primaryButton}><Text style={styles.primaryText}>Đăng nhập</Text></Pressable></View>
        ) : !booking ? (
          <View style={styles.state}><Text style={styles.sectionTitle}>Không mở được đơn</Text><Text style={styles.muted}>{error || 'Không tìm thấy đơn tour trong tài khoản.'}</Text><Pressable onPress={() => router.replace('/tour-bookings')} style={styles.primaryButton}><Text style={styles.primaryText}>Về danh sách đơn</Text></Pressable></View>
        ) : (
          <>
            <View style={styles.statusCard}>
              <View style={styles.statusHeader}>
                <View><Text style={styles.label}>MÃ ĐƠN</Text><Text style={styles.bookingCode}>{booking.bookingCode}</Text></View>
                <View style={[styles.badge, booking.status === 'approved' && styles.approvedBadge, booking.status === 'cancelled' && styles.cancelledBadge]}>
                  <Text style={[styles.badgeText, booking.status === 'approved' && styles.approvedText, booking.status === 'cancelled' && styles.cancelledText]}>
                    {booking.status === 'approved' ? 'ĐÃ DUYỆT' : booking.status === 'cancelled' ? 'ĐÃ HỦY' : 'CHỜ DUYỆT'}
                  </Text>
                </View>
              </View>
              <Text style={styles.statusMessage}>
                {booking.status === 'approved' ? 'Admin đã duyệt yêu cầu đặt tour này.' : booking.status === 'cancelled' ? 'Đơn tour này đã bị hủy.' : 'Đơn tour đang chờ admin xem xét.'}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Tour đã đặt</Text>
              <Text style={styles.tourName}>{booking.tourName}</Text>
              <Text style={styles.detail}>⌖  {booking.location}</Text>
              <Text style={styles.detail}>{booking.tourType === 'international' ? 'Tour nước ngoài' : 'Tour trong nước'}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Lịch khởi hành</Text>
              <InfoRow label="Ngày đi" value={formatTravelDate(booking.travelDate)} />
              <InfoRow label="Số khách" value={`${booking.guestCount} khách`} />
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Thông tin liên hệ</Text>
              <InfoRow label="Họ tên" value={booking.contactName} />
              <InfoRow label="Email" value={booking.contactEmail} />
              <InfoRow label="Điện thoại" value={booking.contactPhone} />
            </View>

            <View style={styles.totalCard}>
              <InfoRow label="Giá tham khảo / khách" value={formatVnd(booking.pricePerGuestVnd)} />
              <View style={styles.totalDivider} />
              <InfoRow label={`Tổng tham khảo · ${booking.guestCount} khách`} value={formatVnd(booking.totalVnd)} strong />
            </View>
            <Text style={styles.disclaimer}>Đây là đơn đặt tour demo. Trạng thái đã duyệt không đồng nghĩa với giữ chỗ hoặc thanh toán thật.</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <View style={styles.infoRow}><Text style={styles.infoLabel}>{label}</Text><Text style={[styles.infoValue, strong && styles.strong]}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 10, paddingBottom: 36 },
  back: { color: BLUE, fontSize: 12, fontWeight: '800', paddingVertical: 8, marginBottom: 15 },
  eyebrow: { color: BLUE, fontSize: 8, letterSpacing: 0.8, fontWeight: '900' },
  title: { color: INK, fontSize: 22, fontWeight: '900', marginTop: 5, marginBottom: 14 },
  state: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 16, padding: 18 },
  muted: { color: '#8193A3', fontSize: 10, lineHeight: 16, textAlign: 'center' },
  sectionTitle: { color: INK, fontSize: 12, fontWeight: '900', marginBottom: 9 },
  primaryButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE, borderRadius: 10, paddingHorizontal: 14, marginTop: 6 },
  primaryText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  statusCard: { backgroundColor: '#FFF8EA', borderWidth: 1, borderColor: '#F4E2BE', borderRadius: 16, padding: 14, marginBottom: 10 },
  statusHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { color: '#718595', fontSize: 7, letterSpacing: 0.6, fontWeight: '900' },
  bookingCode: { color: INK, fontSize: 13, fontWeight: '900', marginTop: 4 },
  badge: { backgroundColor: '#FFF1DD', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6 },
  approvedBadge: { backgroundColor: '#E8F7EF' },
  cancelledBadge: { backgroundColor: '#FFF0EE' },
  badgeText: { color: '#A87521', fontSize: 8, fontWeight: '900' },
  approvedText: { color: '#27835C' },
  cancelledText: { color: '#B6443C' },
  statusMessage: { color: '#647B89', fontSize: 10, lineHeight: 15, marginTop: 9 },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, padding: 14, marginBottom: 9 },
  tourName: { color: INK, fontSize: 14, fontWeight: '900', marginBottom: 5 },
  detail: { color: '#718595', fontSize: 9, lineHeight: 15, marginTop: 3 },
  infoRow: { minHeight: 31, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  infoLabel: { color: '#8193A3', fontSize: 9 },
  infoValue: { flexShrink: 1, color: '#526B7D', fontSize: 9, fontWeight: '700', textAlign: 'right' },
  strong: { color: '#E26C35', fontSize: 12, fontWeight: '900' },
  totalCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, paddingHorizontal: 14, paddingVertical: 7 },
  totalDivider: { height: 1, backgroundColor: '#EDF1F4', marginVertical: 3 },
  disclaimer: { color: '#8193A3', fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 12 },
});
