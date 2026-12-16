import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppSession } from '@/lib/auth';
import { formatTravelDate, formatVnd } from '@/lib/travel-data';
import { listAdminTourBookings, listTourBookings, updateAdminTourBookingStatus, type AdminTourBooking, type TourBooking, type TourBookingStatus } from '@/lib/tour-bookings-api';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

const BLUE = '#008FD3';
const INK = '#18334A';

export default function TourBookingsScreen() {
  const responsive = useResponsiveLayout();
  const session = useAppSession();
  const isAdmin = session?.user.role === 'admin';
  const isLoggedIn = Boolean(session);
  const [bookings, setBookings] = useState<(TourBooking | AdminTourBooking)[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const loadBookings = useCallback(async () => {
    if (!isLoggedIn) {
      setBookings([]);
      setLoading(false);
      setError('');
      return;
    }
    setLoading(true);
    setError('');
    try {
      setBookings(isAdmin ? await listAdminTourBookings() : await listTourBookings());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể tải đơn tour.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, isLoggedIn]);

  useFocusEffect(useCallback(() => {
    void loadBookings();
  }, [loadBookings]));

  const changeStatus = async (booking: TourBooking | AdminTourBooking, status: TourBookingStatus) => {
    setUpdatingId(booking.id);
    setError('');
    try {
      const updated = await updateAdminTourBookingStatus(booking.id, status);
      setBookings((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể cập nhật đơn tour.');
    } finally {
      setUpdatingId('');
    }
  };

  const confirmStatusChange = (booking: TourBooking | AdminTourBooking, status: TourBookingStatus) => {
    const action = status === 'approved' ? 'duyệt' : status === 'cancelled' ? 'hủy' : 'khôi phục';
    const confirm = () => { void changeStatus(booking, status); };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Bạn có muốn ${action} đơn ${booking.bookingCode}?`)) confirm();
      return;
    }
    Alert.alert('Cập nhật đơn tour', `Bạn có muốn ${action} đơn ${booking.bookingCode}?`, [
      { text: 'Để sau', style: 'cancel' },
      { text: status === 'approved' ? 'Duyệt đơn' : status === 'cancelled' ? 'Hủy đơn' : 'Khôi phục', onPress: confirm },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 960 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={styles.back}>‹  Quay lại</Text></Pressable>
        <View style={styles.header}>
          <View style={styles.headingCopy}>
            <Text style={styles.eyebrow}>HUYCO TRAVEL · {isAdmin ? 'ADMIN' : 'TÀI KHOẢN'}</Text>
            <Text style={styles.title}>{isAdmin ? 'Quản lý đơn tour' : 'Đơn tour của tôi'}</Text>
            <Text style={styles.subtitle}>{isAdmin ? 'Duyệt, hủy hoặc khôi phục yêu cầu đặt tour của khách.' : 'Theo dõi trạng thái các yêu cầu đặt tour đã gửi.'}</Text>
          </View>
          <Pressable onPress={() => { void loadBookings(); }} style={styles.refreshButton} accessibilityRole="button"><Text style={styles.refreshText}>Làm mới</Text></Pressable>
        </View>

        <View style={styles.info}><Text style={styles.infoText}>Đơn tour là yêu cầu demo. Admin duyệt đơn để xác nhận yêu cầu; ứng dụng chưa thu tiền hoặc giữ chỗ thật.</Text></View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.state}><ActivityIndicator color={BLUE} /><Text style={styles.muted}>Đang tải đơn tour…</Text></View>
        ) : !isLoggedIn ? (
          <View style={styles.state}>
            <Text style={styles.stateTitle}>Đăng nhập để xem đơn tour</Text>
            <Text style={styles.muted}>Đơn đặt tour được lưu trong tài khoản khách hàng.</Text>
            <Pressable onPress={() => router.push('/profile')} style={styles.primaryButton}><Text style={styles.primaryText}>Đăng nhập</Text></Pressable>
          </View>
        ) : bookings.length ? (
          bookings.map((booking) => {
            const adminBooking = 'customerName' in booking ? booking : null;
            const pending = booking.status === 'pending_approval';
            return (
              <View key={booking.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Pressable
                    disabled={isAdmin}
                    onPress={() => router.push({ pathname: '/tour-booking-detail', params: { bookingId: booking.id } })}
                    style={styles.titleGroup}
                    accessibilityRole={isAdmin ? undefined : 'button'}
                    accessibilityLabel={`Xem chi tiết đơn tour ${booking.bookingCode}`}
                  >
                    <Text style={styles.bookingCode}>{booking.bookingCode}</Text>
                    <Text style={styles.tourName}>{booking.tourName}</Text>
                    <Text style={styles.location}>⌖  {booking.location}</Text>
                  </Pressable>
                  <View style={[styles.badge, booking.status === 'pending_approval' && styles.pendingBadge, booking.status === 'cancelled' && styles.cancelledBadge]}>
                    <Text style={[styles.badgeText, booking.status === 'pending_approval' && styles.pendingText, booking.status === 'cancelled' && styles.cancelledText]}>
                      {booking.status === 'pending_approval' ? 'CHỜ DUYỆT' : booking.status === 'approved' ? 'ĐÃ DUYỆT' : 'ĐÃ HỦY'}
                    </Text>
                  </View>
                </View>
                <View style={styles.details}>
                  {adminBooking ? <Text style={styles.detail}>Khách: {adminBooking.customerName} · {adminBooking.customerEmail}</Text> : null}
                  <Text style={styles.detail}>Liên hệ: {booking.contactName} · {booking.contactPhone} · {booking.contactEmail}</Text>
                  <Text style={styles.detail}>Ngày khởi hành: {formatTravelDate(booking.travelDate)} · {booking.guestCount} khách</Text>
                  <Text style={styles.detail}>Giá tham khảo: {formatVnd(booking.pricePerGuestVnd)} / khách</Text>
                </View>
                <View style={styles.footer}>
                  <Text style={styles.total}>{formatVnd(booking.totalVnd)}</Text>
                  {isAdmin ? (
                    <View style={styles.actions}>
                      {booking.status === 'cancelled' ? (
                        <Pressable disabled={updatingId === booking.id} onPress={() => confirmStatusChange(booking, 'pending_approval')} style={[styles.actionButton, styles.restoreButton, updatingId === booking.id && styles.disabled]} accessibilityRole="button">
                          <Text style={[styles.actionText, styles.restoreText]}>{updatingId === booking.id ? 'Đang lưu…' : 'Khôi phục'}</Text>
                        </Pressable>
                      ) : (
                        <>
                          {pending ? <Pressable disabled={updatingId === booking.id} onPress={() => confirmStatusChange(booking, 'approved')} style={[styles.actionButton, styles.approveButton, updatingId === booking.id && styles.disabled]} accessibilityRole="button"><Text style={[styles.actionText, styles.approveText]}>{updatingId === booking.id ? 'Đang lưu…' : 'Duyệt đơn'}</Text></Pressable> : null}
                          <Pressable disabled={updatingId === booking.id} onPress={() => confirmStatusChange(booking, 'cancelled')} style={[styles.actionButton, updatingId === booking.id && styles.disabled]} accessibilityRole="button"><Text style={styles.actionText}>{updatingId === booking.id ? 'Đang lưu…' : 'Hủy đơn'}</Text></Pressable>
                        </>
                      )}
                    </View>
                  ) : (
                    <Pressable onPress={() => router.push({ pathname: '/tour-booking-detail', params: { bookingId: booking.id } })} accessibilityRole="button">
                      <Text style={styles.detailLink}>Xem chi tiết đơn  ›</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.state}>
            <Text style={styles.stateTitle}>{isAdmin ? 'Chưa có đơn tour' : 'Bạn chưa đặt tour'}</Text>
            <Text style={styles.muted}>{isAdmin ? 'Yêu cầu tour của khách sẽ xuất hiện ở đây.' : 'Chọn tour bạn thích để gửi yêu cầu đặt chỗ.'}</Text>
            {!isAdmin ? <Pressable onPress={() => router.push('/tours')} style={styles.primaryButton}><Text style={styles.primaryText}>Khám phá tour</Text></Pressable> : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 10, paddingBottom: 36 },
  back: { color: BLUE, fontSize: 12, fontWeight: '800', paddingVertical: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 10, marginBottom: 12 },
  headingCopy: { flex: 1 },
  eyebrow: { color: BLUE, fontSize: 8, letterSpacing: 0.8, fontWeight: '900' },
  title: { color: INK, fontSize: 21, fontWeight: '900', marginTop: 5 },
  subtitle: { color: '#8193A3', fontSize: 10, lineHeight: 15, marginTop: 4 },
  refreshButton: { backgroundColor: '#E8F6FC', paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10 },
  refreshText: { color: BLUE, fontSize: 9, fontWeight: '900' },
  info: { backgroundColor: '#EAF6FC', borderRadius: 11, padding: 10, marginBottom: 12 },
  infoText: { color: '#638193', fontSize: 9, lineHeight: 14 },
  error: { color: '#A33F37', backgroundColor: '#FFF0EE', borderRadius: 10, padding: 10, fontSize: 9, marginBottom: 10 },
  state: { minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, padding: 18 },
  stateTitle: { color: INK, fontSize: 13, fontWeight: '900', textAlign: 'center' },
  muted: { color: '#8193A3', fontSize: 10, lineHeight: 15, textAlign: 'center' },
  primaryButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE, borderRadius: 10, paddingHorizontal: 14, marginTop: 5 },
  primaryText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, padding: 13, marginBottom: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  titleGroup: { flex: 1 },
  bookingCode: { color: INK, fontSize: 11, fontWeight: '900', letterSpacing: 0.4 },
  tourName: { color: '#526B7D', fontSize: 11, fontWeight: '800', marginTop: 5 },
  location: { color: '#8797A3', fontSize: 9, marginTop: 3 },
  badge: { backgroundColor: '#E8F7EF', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 5 },
  pendingBadge: { backgroundColor: '#FFF1DD' },
  cancelledBadge: { backgroundColor: '#FFF0EE' },
  badgeText: { color: '#27835C', fontSize: 7, fontWeight: '900' },
  pendingText: { color: '#A87521' },
  cancelledText: { color: '#B6443C' },
  details: { gap: 4, paddingTop: 10 },
  detail: { color: '#718595', fontSize: 8, lineHeight: 13 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderTopColor: '#EDF1F4', paddingTop: 9, marginTop: 9 },
  total: { color: '#E26C35', fontSize: 12, fontWeight: '900' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detailLink: { color: BLUE, fontSize: 9, fontWeight: '900' },
  actionButton: { borderWidth: 1, borderColor: '#F2C8C4', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 7 },
  actionText: { color: '#B6443C', fontSize: 8, fontWeight: '900' },
  approveButton: { borderColor: '#C7EAD7', backgroundColor: '#F0FAF4' },
  approveText: { color: '#27835C' },
  restoreButton: { borderColor: '#CFE7F2' },
  restoreText: { color: BLUE },
  disabled: { opacity: 0.55 },
});
