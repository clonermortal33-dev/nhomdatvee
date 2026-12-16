import { useCallback, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';

import { useAppSession } from '@/lib/auth';
import { deleteAccountBooking, getAccountBooking } from '@/lib/bookings-api';
import { normalizeSavedVietnamesePhone } from '@/lib/phone';
import { formatTravelDate, formatVnd, useBookings } from '@/lib/travel-data';
import type { TicketBooking } from '@/lib/travel-data';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { BankTransferQr } from '@/components/bank-transfer-qr';
import { BackButton } from '@/components/back-button';

function param(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value || '';
}

export default function ConfirmationScreen() {
  const responsive = useResponsiveLayout();
  const session = useAppSession();
  const params = useLocalSearchParams<{ bookingId?: string; paymentMethod?: string }>();
  const bookings = useBookings();
  const bookingId = param(params.bookingId);
  const sessionUserId = session?.user.id;
  const [accountBooking, setAccountBooking] = useState<TicketBooking | null>(null);
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountError, setAccountError] = useState('');
  const requestId = useRef(0);

  const loadAccountBooking = useCallback(async () => {
    if (!sessionUserId || !bookingId) {
      setAccountBooking(null);
      setAccountLoading(false);
      setAccountError('');
      return;
    }
    const currentRequestId = ++requestId.current;
    setAccountLoading(true);
    setAccountError('');
    try {
      const result = await getAccountBooking(bookingId);
      if (requestId.current === currentRequestId) setAccountBooking(result);
    } catch (error) {
      if (requestId.current === currentRequestId) setAccountError(error instanceof Error ? error.message : 'Không thể tải đặt chỗ.');
    } finally {
      if (requestId.current === currentRequestId) setAccountLoading(false);
    }
  }, [sessionUserId, bookingId]);

  useFocusEffect(useCallback(() => {
    void loadAccountBooking();
    return () => { requestId.current += 1; };
  }, [loadAccountBooking]));

  const booking = session
    ? accountBooking?.id === bookingId ? accountBooking : undefined
    : bookings.find((item) => item.id === bookingId);
  const pendingApproval = Boolean(session && (booking?.status === 'pending_approval' || booking?.status === 'demo_only'));

  const removeBooking = async () => {
    try { await deleteAccountBooking(bookingId); router.replace('/bookings'); }
    catch (error) { const message = error instanceof Error ? error.message : 'Không thể xóa đặt chỗ.'; if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(message); else Alert.alert('Không thể xóa đặt chỗ', message); }
  };
  const confirmRemove = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') { if (window.confirm('Bạn có muốn xóa đặt chỗ mẫu này?')) void removeBooking(); return; }
    Alert.alert('Xóa đặt chỗ', 'Bạn có muốn xóa đặt chỗ mẫu này?', [{ text: 'Hủy', style: 'cancel' }, { text: 'Xóa', style: 'destructive', onPress: () => void removeBooking() }]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 800 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <BackButton fallback="/bookings" label="Quay lại" />
        <View style={styles.successMark}><Text style={styles.successGlyph}>✓</Text></View>
        <Text style={styles.kicker}>HUYCO TRAVEL · ĐẶT CHỖ MẪU</Text>
        <Text style={styles.title}>{booking ? booking.status === 'cancelled' ? 'Đặt chỗ đã hủy' : booking.status === 'approved' ? 'Đặt chỗ đã được duyệt' : pendingApproval ? 'Đơn đang chờ duyệt' : 'Đã lưu hành trình!' : accountLoading ? 'Đang tải đặt chỗ…' : accountError ? 'Không tải được vé' : 'Không tìm thấy vé'}</Text>
        <Text style={styles.subtitle}>{booking ? pendingApproval ? 'Admin sẽ xem xét đơn đặt chỗ của bạn.' : session ? 'Đặt chỗ đã được lưu vào tài khoản của bạn.' : 'Thông tin đặt chỗ đã được lưu trên thiết bị này.' : accountLoading ? 'Đang lấy thông tin đặt chỗ từ tài khoản…' : accountError || 'Vé này chưa được tìm thấy.'}</Text>

        {booking ? (
          <>
          <View style={styles.ticket}>
            <View style={styles.ticketHeader}><View><Text style={styles.ticketLabel}>MÃ ĐẶT CHỖ DEMO</Text><Text style={styles.bookingCode}>{booking.bookingCode}</Text></View><View style={[styles.demoBadge, booking.status === 'approved' && styles.approvedBadge, booking.status === 'cancelled' && styles.cancelledBadge]}><Text style={[styles.demoBadgeText, booking.status === 'approved' && styles.approvedBadgeText, booking.status === 'cancelled' && styles.cancelledBadgeText]}>{booking.status === 'cancelled' ? 'ĐÃ HỦY' : booking.status === 'approved' ? 'ĐÃ DUYỆT' : pendingApproval ? 'CHỜ DUYỆT' : session ? 'LƯU TRONG TÀI KHOẢN' : 'BẢN DEMO'}</Text></View></View>
            <View style={styles.separator}><View style={styles.cutoutLeft} /><View style={styles.dash} /><View style={styles.cutoutRight} /></View>
            <View style={styles.route}>
              <View><Text style={styles.cityCode}>{booking.flight.fromCode}</Text><Text style={styles.cityName}>{booking.flight.from}</Text><Text style={styles.time}>{booking.flight.departure}</Text></View>
              <View style={styles.routeCenter}><Text style={styles.routeIcon}>✈</Text><View style={styles.routeLine} /><Text style={styles.routeDuration}>{booking.flight.duration}</Text></View>
              <View style={styles.destination}><Text style={styles.cityCode}>{booking.flight.toCode}</Text><Text style={styles.cityName}>{booking.flight.to}</Text><Text style={styles.time}>{booking.flight.arrival}</Text></View>
            </View>
            <View style={styles.detailGrid}>
              <View style={styles.detailItem}><Text style={styles.detailLabel}>NGÀY KHỞI HÀNH</Text><Text style={styles.detailValue}>{formatTravelDate(booking.travelDate)}</Text></View>
              <View style={styles.detailItem}><Text style={styles.detailLabel}>HÀNH KHÁCH</Text><Text style={styles.detailValue}>{booking.passengerCount} người · {booking.cabin}</Text></View>
              <View style={styles.detailItem}><Text style={styles.detailLabel}>HÃNG BAY MẪU</Text><Text style={styles.detailValue}>{booking.flight.airline}</Text></View>
              <View style={styles.detailItem}><Text style={styles.detailLabel}>TỔNG TIỀN MẪU</Text><Text style={styles.priceValue}>{formatVnd(booking.totalVnd)}</Text></View>
              {booking.voucherCode ? <View style={styles.detailItem}><Text style={styles.detailLabel}>VOUCHER · GIẢM {formatVnd(booking.discountVnd || 0)}</Text><Text style={styles.detailValue}>{booking.voucherCode}</Text></View> : null}
            </View>
            {booking.returnFlight ? <View style={styles.returnInfo}><Text style={styles.returnTitle}>Chiều về · {formatTravelDate(booking.returnDate || '')}</Text><Text style={styles.returnRoute}>{booking.returnFlight.fromCode} → {booking.returnFlight.toCode} · {booking.returnFlight.departure} – {booking.returnFlight.arrival}</Text></View> : null}
            <View style={styles.contactInfo}><Text style={styles.contactTitle}>Thông tin liên hệ</Text><Text style={styles.contactValue}>{booking.passengerEmail} · {normalizeSavedVietnamesePhone(booking.passengerPhone)}</Text><Text style={styles.contactValue}>{booking.passengerNames.join(', ')}</Text></View>
          </View>
          {(booking.paymentMethod === 'transfer' || param(params.paymentMethod) === 'transfer') ? <BankTransferQr amount={booking.totalVnd} /> : null}
          </>
        ) : null}

        <View style={styles.disclaimer}><Text style={styles.infoGlyph}>ⓘ</Text><Text style={styles.disclaimerText}>Mã này chỉ dùng để trải nghiệm giao diện. Chưa có vé hãng bay hoặc thanh toán thật.</Text></View>
        {accountError ? <Pressable onPress={() => { void loadAccountBooking(); }} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Thử tải lại</Text></Pressable> : null}
        {booking && session ? <><Pressable onPress={() => router.push({ pathname: '/edit-booking', params: { id: booking.id } } as unknown as Href)} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Chỉnh sửa đặt chỗ</Text></Pressable><Pressable onPress={confirmRemove} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Xóa đặt chỗ</Text></Pressable></> : null}
        <Pressable onPress={() => router.replace('/bookings')} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Mở Vé của tôi</Text></Pressable>
        <Pressable onPress={() => router.replace('/home')} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Tìm chuyến bay khác</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', alignItems: 'center', paddingTop: 28, paddingBottom: 42 },
  successMark: { width: 63, height: 63, borderRadius: 23, backgroundColor: '#E5F7ED', alignItems: 'center', justifyContent: 'center', marginBottom: 13 },
  successGlyph: { color: '#2A9B67', fontSize: 31, fontWeight: '900' },
  kicker: { color: '#008FD3', fontSize: 8, letterSpacing: 1.2, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 23, letterSpacing: -0.4, fontWeight: '900', marginTop: 5 },
  subtitle: { color: '#8394A1', fontSize: 10, textAlign: 'center', marginTop: 5, marginBottom: 17 },
  ticket: { width: '100%', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1EAF0', borderRadius: 19, overflow: 'hidden' },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15 },
  ticketLabel: { color: '#8595A1', fontSize: 7, letterSpacing: 0.7, fontWeight: '900' },
  bookingCode: { color: '#18334A', fontSize: 20, letterSpacing: 1.1, fontWeight: '900', marginTop: 4 },
  demoBadge: { backgroundColor: '#FFF1DD', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6 },
  demoBadgeText: { color: '#A87521', fontSize: 7, fontWeight: '900' },
  approvedBadge: { backgroundColor: '#E8F7EF' },
  approvedBadgeText: { color: '#27835C' },
  cancelledBadge: { backgroundColor: '#FFF0EE' },
  cancelledBadgeText: { color: '#B6443C' },
  separator: { height: 1, marginHorizontal: 15, flexDirection: 'row', alignItems: 'center' },
  cutoutLeft: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#F4F8FC', position: 'absolute', left: -21 },
  cutoutRight: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#F4F8FC', position: 'absolute', right: -21 },
  dash: { flex: 1, height: 1, borderStyle: 'dashed', borderWidth: 0.5, borderColor: '#CDDAE2' },
  route: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 17 },
  cityCode: { color: '#18334A', fontSize: 23, letterSpacing: 0.4, fontWeight: '900' },
  cityName: { color: '#8294A1', fontSize: 8, marginTop: 2 },
  time: { color: '#31546A', fontSize: 14, fontWeight: '900', marginTop: 10 },
  destination: { alignItems: 'flex-end' },
  routeCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 9 },
  routeIcon: { color: '#008FD3', fontSize: 14 },
  routeLine: { width: '100%', height: 1, backgroundColor: '#C7DAE4', marginTop: 1 },
  routeDuration: { color: '#8697A3', fontSize: 7, marginTop: 4 },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#F7FAFC', borderTopWidth: 1, borderTopColor: '#ECF1F4', paddingVertical: 11 },
  detailItem: { width: '50%', paddingHorizontal: 15, paddingVertical: 7 },
  detailLabel: { color: '#8A9AA5', fontSize: 7, letterSpacing: 0.4, fontWeight: '800' },
  detailValue: { color: '#315166', fontSize: 9, fontWeight: '800', marginTop: 4 },
  priceValue: { color: '#E26C35', fontSize: 10, fontWeight: '900', marginTop: 4 },
  returnInfo: { paddingHorizontal: 15, paddingTop: 10 },
  returnTitle: { color: '#315166', fontSize: 9, fontWeight: '900' },
  returnRoute: { color: '#8093A0', fontSize: 8, marginTop: 4 },
  contactInfo: { borderTopWidth: 1, borderTopColor: '#ECF1F4', marginTop: 9, padding: 14 },
  contactTitle: { color: '#315166', fontSize: 9, fontWeight: '900', marginBottom: 5 },
  contactValue: { color: '#8093A0', fontSize: 8, lineHeight: 14 },
  disclaimer: { width: '100%', flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: '#EAF6FC', padding: 11, borderRadius: 12, marginTop: 13 },
  infoGlyph: { color: '#52849D', fontSize: 11 },
  disclaimerText: { color: '#638193', fontSize: 8, lineHeight: 13, flex: 1 },
  primaryButton: { width: '100%', minHeight: 47, backgroundColor: '#008FD3', alignItems: 'center', justifyContent: 'center', borderRadius: 13, marginTop: 15 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  secondaryButton: { width: '100%', minHeight: 43, borderWidth: 1, borderColor: '#DCE7EE', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderRadius: 13, marginTop: 8 },
  secondaryButtonText: { color: '#527184', fontSize: 10, fontWeight: '800' },
});
