import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';

import { listAdminBookings, updateAdminBookingStatus, type AdminBooking, type AdminBookingStatus } from '@/lib/admin-api';
import { formatTravelDate, formatVnd } from '@/lib/travel-data';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

const BLUE = '#008FD3';
const INK = '#18334A';

export default function AdminBookingsScreen() {
  const responsive = useResponsiveLayout();
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setBookings(await listAdminBookings());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể tải đặt chỗ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadBookings();
  }, [loadBookings]));

  const changeStatus = async (booking: AdminBooking, status: AdminBookingStatus) => {
    setUpdatingId(booking.id);
    setError('');
    try {
      const updated = await updateAdminBookingStatus(booking.id, status);
      setBookings((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể cập nhật trạng thái.');
    } finally {
      setUpdatingId('');
    }
  };

  const confirmStatusChange = (booking: AdminBooking, status: AdminBookingStatus) => {
    const action = status === 'approved' ? 'duyệt' : status === 'cancelled' ? 'hủy' : 'khôi phục';
    const confirm = () => { void changeStatus(booking, status); };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Bạn có muốn ${action} đặt chỗ ${booking.bookingCode}?`)) confirm();
      return;
    }
    Alert.alert('Cập nhật đặt chỗ', `Bạn có muốn ${action} đặt chỗ ${booking.bookingCode}?`, [
      { text: 'Để sau', style: 'cancel' },
      { text: status === 'approved' ? 'Duyệt đơn' : status === 'cancelled' ? 'Hủy đặt chỗ' : 'Khôi phục', onPress: confirm },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1120 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <View style={styles.header}>
          <View>
            <Pressable onPress={() => router.replace('/admin')} accessibilityRole="button"><Text style={styles.back}>‹  Bảng quản trị</Text></Pressable>
            <Text style={styles.eyebrow}>HUYCO TRAVEL · ADMIN</Text>
            <Text style={styles.title}>Quản lý đặt vé</Text>
            <Text style={styles.subtitle}>Đặt chỗ trong tài khoản khách hàng · tối đa 500 mục gần nhất</Text>
          </View>
          <Pressable onPress={() => { void loadBookings(); }} style={styles.refreshButton} accessibilityRole="button"><Text style={styles.refreshText}>Làm mới</Text></Pressable>
        </View>

        <View style={styles.info}><Text style={styles.infoIcon}>ⓘ</Text><Text style={styles.infoText}>Đơn đặt chỗ tài khoản mới sẽ ở trạng thái chờ duyệt. Duyệt tại đây để cập nhật trạng thái cho khách. Đây vẫn là dữ liệu demo, không phải vé hãng bay.</Text></View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.state}><ActivityIndicator color={BLUE} /><Text style={styles.stateText}>Đang tải đặt chỗ…</Text></View>
        ) : bookings.length ? (
          bookings.map((booking) => (
            <View key={booking.id} style={styles.bookingCard}>
              <View style={styles.bookingHeader}>
                <View style={styles.bookingTitleGroup}>
                  <Text style={styles.bookingCode}>{booking.bookingCode}</Text>
                  <Text style={styles.customerName}>{booking.customerName}</Text>
                  <Text style={styles.customerEmail}>{booking.customerEmail || booking.passengerEmail}</Text>
                </View>
                <View style={[styles.statusBadge, booking.status !== 'approved' && booking.status !== 'cancelled' && styles.pendingBadge, booking.status === 'cancelled' && styles.cancelledBadge]}>
                  <Text style={[styles.statusText, booking.status !== 'approved' && booking.status !== 'cancelled' && styles.pendingText, booking.status === 'cancelled' && styles.cancelledText]}>{booking.status === 'cancelled' ? 'ĐÃ HỦY' : booking.status === 'approved' ? 'ĐÃ DUYỆT' : 'CHỜ DUYỆT'}</Text>
                </View>
              </View>

              <View style={styles.route}>
                <View><Text style={styles.routeCode}>{booking.flight.fromCode}</Text><Text style={styles.routeName}>{booking.flight.from}</Text><Text style={styles.routeTime}>{booking.flight.departure}</Text></View>
                <View style={styles.routeMiddle}><Text style={styles.routeArrow}>✈</Text><View style={styles.routeLine} /><Text style={styles.routeDuration}>{booking.flight.duration}</Text></View>
                <View style={styles.routeEnd}><Text style={styles.routeCode}>{booking.flight.toCode}</Text><Text style={styles.routeName}>{booking.flight.to}</Text><Text style={styles.routeTime}>{booking.flight.arrival}</Text></View>
              </View>

              <View style={styles.details}>
                <Text style={styles.detail}>Ngày đi: {formatTravelDate(booking.travelDate)}{booking.returnFlight ? ` · Về: ${formatTravelDate(booking.returnDate || '')}` : ''}</Text>
                <Text style={styles.detail}>Hành khách: {booking.passengerCount} · {booking.passengerNames.join(', ')}</Text>
                <Text style={styles.detail}>Liên hệ: {booking.passengerEmail} · {booking.passengerPhone}</Text>
                <Text style={styles.detail}>Thanh toán mẫu: {booking.paymentMethod === 'transfer' ? 'Chuyển khoản' : 'Thẻ / ví'}</Text>
                {booking.voucherCode ? <Text style={styles.voucher}>Voucher {booking.voucherCode} · giảm {formatVnd(booking.discountVnd || 0)}</Text> : null}
              </View>
              <View style={styles.bookingFooter}>
                <Text style={styles.total}>{formatVnd(booking.totalVnd)}</Text>
                <View style={styles.bookingActions}>
                  {booking.status === 'cancelled' ? (
                    <Pressable disabled={updatingId === booking.id} onPress={() => confirmStatusChange(booking, 'pending_approval')} style={[styles.statusButton, styles.restoreButton, updatingId === booking.id && styles.disabled]} accessibilityRole="button">
                      <Text style={[styles.statusButtonText, styles.restoreText]}>{updatingId === booking.id ? 'Đang lưu…' : 'Khôi phục'}</Text>
                    </Pressable>
                  ) : (
                    <>
                      {booking.status !== 'approved' ? (
                        <Pressable disabled={updatingId === booking.id} onPress={() => confirmStatusChange(booking, 'approved')} style={[styles.statusButton, styles.approveButton, updatingId === booking.id && styles.disabled]} accessibilityRole="button">
                          <Text style={[styles.statusButtonText, styles.approveText]}>{updatingId === booking.id ? 'Đang lưu…' : 'Duyệt đơn'}</Text>
                        </Pressable>
                      ) : null}
                      <Pressable disabled={updatingId === booking.id} onPress={() => confirmStatusChange(booking, 'cancelled')} style={[styles.statusButton, updatingId === booking.id && styles.disabled]} accessibilityRole="button">
                        <Text style={styles.statusButtonText}>{updatingId === booking.id ? 'Đang lưu…' : 'Hủy đơn'}</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.state}><Text style={styles.emptyTitle}>Chưa có đặt chỗ tài khoản</Text><Text style={styles.stateText}>Khi khách đặt vé trong lúc đăng nhập, hành trình sẽ xuất hiện ở đây.</Text></View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 16, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  back: { color: BLUE, fontSize: 10, fontWeight: '800', paddingVertical: 6 },
  eyebrow: { color: BLUE, fontSize: 8, letterSpacing: 0.9, fontWeight: '900', marginTop: 8 },
  title: { color: INK, fontSize: 23, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8193A3', fontSize: 9, lineHeight: 14, marginTop: 4 },
  refreshButton: { backgroundColor: '#E8F6FC', paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10 },
  refreshText: { color: BLUE, fontSize: 9, fontWeight: '900' },
  info: { flexDirection: 'row', gap: 7, alignItems: 'flex-start', borderRadius: 11, backgroundColor: '#EAF6FC', padding: 10, marginBottom: 13 },
  infoIcon: { color: '#52849D', fontSize: 10 },
  infoText: { color: '#638193', flex: 1, fontSize: 8, lineHeight: 13 },
  error: { color: '#A33F37', backgroundColor: '#FFF0EE', borderRadius: 10, padding: 10, fontSize: 9, marginBottom: 10 },
  state: { minHeight: 125, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, padding: 18 },
  stateText: { color: '#8193A3', fontSize: 9, lineHeight: 14, textAlign: 'center' },
  emptyTitle: { color: INK, fontSize: 12, fontWeight: '900', textAlign: 'center' },
  bookingCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, padding: 13, marginBottom: 10 },
  bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  bookingTitleGroup: { flex: 1 },
  bookingCode: { color: INK, fontSize: 13, fontWeight: '900', letterSpacing: 0.4 },
  customerName: { color: '#526B7D', fontSize: 9, fontWeight: '800', marginTop: 4 },
  customerEmail: { color: '#8797A3', fontSize: 8, marginTop: 2 },
  statusBadge: { backgroundColor: '#E8F7EF', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 5 },
  pendingBadge: { backgroundColor: '#FFF1DD' },
  cancelledBadge: { backgroundColor: '#FFF0EE' },
  statusText: { color: '#27835C', fontSize: 7, fontWeight: '900' },
  pendingText: { color: '#A87521' },
  cancelledText: { color: '#B6443C' },
  route: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EDF1F4' },
  routeCode: { color: INK, fontSize: 14, fontWeight: '900' },
  routeName: { color: '#8797A3', fontSize: 7, marginTop: 2 },
  routeTime: { color: '#31546A', fontSize: 11, fontWeight: '800', marginTop: 6 },
  routeMiddle: { flex: 1, alignItems: 'center', paddingHorizontal: 10 },
  routeArrow: { color: BLUE, fontSize: 11 },
  routeLine: { width: '100%', height: 1, backgroundColor: '#C4D9E3', marginVertical: 2 },
  routeDuration: { color: '#8394A1', fontSize: 7 },
  routeEnd: { alignItems: 'flex-end' },
  details: { gap: 4, paddingTop: 9 },
  detail: { color: '#718595', fontSize: 8, lineHeight: 12 },
  voucher: { color: '#27835C', fontSize: 8, fontWeight: '800' },
  bookingFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 10 },
  bookingActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  total: { color: '#E26C35', fontSize: 12, fontWeight: '900' },
  statusButton: { borderWidth: 1, borderColor: '#F2C8C4', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 },
  statusButtonText: { color: '#B6443C', fontSize: 8, fontWeight: '900' },
  approveButton: { borderColor: '#C7EAD7', backgroundColor: '#F0FAF4' },
  approveText: { color: '#27835C' },
  restoreButton: { borderColor: '#CFE7F2' },
  restoreText: { color: BLUE },
  disabled: { opacity: 0.55 },
});
