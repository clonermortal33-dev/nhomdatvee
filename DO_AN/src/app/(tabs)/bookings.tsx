import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, type Href } from 'expo-router';

import { ApiRequestError, useAppSession } from '@/lib/auth';
import { deleteAccountBooking, listAccountBookings } from '@/lib/bookings-api';
import { formatTravelDate, formatVnd, useBookings, type TicketBooking } from '@/lib/travel-data';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { removeLocalTravelBooking, useLocalTravelBookings, type LocalTravelBooking } from '@/lib/travel-extras';

type BookingFilter = 'Tất cả' | 'Máy bay' | 'Khách sạn' | 'Trải nghiệm' | 'Đưa đón' | 'Tàu & xe';
const BOOKING_FILTERS: BookingFilter[] = ['Tất cả', 'Máy bay', 'Khách sạn', 'Trải nghiệm', 'Đưa đón', 'Tàu & xe'];

function matchesFilter(booking: LocalTravelBooking, filter: BookingFilter) {
  if (filter === 'Tất cả') return true;
  if (filter === 'Khách sạn') return booking.type === 'hotel';
  if (filter === 'Đưa đón') return booking.type === 'transfer';
  if (filter === 'Trải nghiệm') return booking.type === 'activity' || booking.type === 'cruise' || booking.type === 'package';
  return filter === 'Tàu & xe' && (booking.type === 'train' || booking.type === 'bus');
}

function serviceName(type: LocalTravelBooking['type']) {
  const names: Record<LocalTravelBooking['type'], string> = {
    hotel: 'Khách sạn', transfer: 'Xe đưa đón', activity: 'Hoạt động',
    train: 'Tàu hỏa', bus: 'Xe khách', cruise: 'Du thuyền', package: 'Combo',
  };
  return names[type];
}

export default function BookingsScreen() {
  const localBookings = useBookings();
  const extras = useLocalTravelBookings();
  const session = useAppSession();
  const sessionUserId = session?.user.id;
  const responsive = useResponsiveLayout();
  const [accountBookings, setAccountBookings] = useState<TicketBooking[] | null>(null);
  const [bookingError, setBookingError] = useState('');
  const [requiresLogin, setRequiresLogin] = useState(false);
  const requestId = useRef(0);
  const [activeFilter, setActiveFilter] = useState<BookingFilter>('Tất cả');

  const loadAccountBookings = useCallback(async () => {
    if (!sessionUserId) {
      setAccountBookings(null);
      setBookingError('');
      return;
    }
    const currentRequestId = ++requestId.current;
    setAccountBookings(null);
    setBookingError('');
    setRequiresLogin(false);
    try {
      const items = await listAccountBookings();
      if (requestId.current === currentRequestId) setAccountBookings(items);
    } catch (error) {
      if (requestId.current === currentRequestId) {
        setRequiresLogin(error instanceof ApiRequestError && error.status === 401);
        setBookingError(error instanceof Error ? error.message : 'Không thể tải danh sách vé.');
      }
    }
  }, [sessionUserId]);

  useFocusEffect(useCallback(() => {
    void loadAccountBookings();
    return () => { requestId.current += 1; };
  }, [loadAccountBookings]));

  const bookings = session ? accountBookings || [] : localBookings;
  const visibleFlights = activeFilter === 'Tất cả' || activeFilter === 'Máy bay' ? bookings : [];
  const visibleExtras = extras.filter((booking) => matchesFilter(booking, activeFilter));
  const visibleCount = visibleFlights.length + visibleExtras.length;
  const loadingAccountBookings = Boolean(session && !accountBookings && !bookingError);

  const confirmDelete = (id: string) => {
    const remove = () => { void deleteAccountBooking(id).then(() => loadAccountBookings()).catch((error) => {
      const message = error instanceof Error ? error.message : 'Vui lòng thử lại.';
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(message); else Alert.alert('Không thể xóa', message);
    }); };
    if (Platform.OS === 'web' && typeof window !== 'undefined') { if (window.confirm('Bạn có muốn xóa đặt chỗ mẫu này?')) remove(); return; }
    Alert.alert('Xóa đặt chỗ', 'Bạn có muốn xóa đặt chỗ mẫu này?', [{ text: 'Hủy', style: 'cancel' }, { text: 'Xóa', style: 'destructive', onPress: remove }]);
  };

  const confirmRemoveLocal = (booking: LocalTravelBooking) => {
    const remove = () => { void removeLocalTravelBooking(booking.id).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'Không thể xóa yêu cầu demo.';
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(message);
      else Alert.alert('Không thể xóa', message);
    }); };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Xóa yêu cầu demo “${booking.title}”?`)) remove();
      return;
    }
    Alert.alert('Xóa yêu cầu demo', `Bạn có muốn xóa “${booking.title}” không?`, [
      { text: 'Giữ lại', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: remove },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1080 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View><Text style={styles.kicker}>HUYCO TRAVEL</Text><Text style={styles.title}>Đặt chỗ của tôi</Text><Text style={styles.subtitle}>Quản lý vé máy bay, khách sạn và dịch vụ demo</Text><Pressable onPress={() => router.push('/tour-bookings')} accessibilityRole="button"><Text style={styles.tourOrdersLink}>Đơn tour của tôi  ›</Text></Pressable></View>
          <Pressable onPress={() => router.push('/home')} style={styles.newBooking}><Text style={styles.newBookingText}>＋ Khám phá</Text></Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {BOOKING_FILTERS.map((filter) => <Pressable key={filter} onPress={() => setActiveFilter(filter)} style={[styles.filterChip, activeFilter === filter && styles.filterChipActive]}><Text style={[styles.filterText, activeFilter === filter && styles.filterTextActive]}>{filter}</Text></Pressable>)}
        </ScrollView>

        <View style={styles.statsRow}>
          <View style={styles.statCard}><Text style={styles.statNumber}>{loadingAccountBookings ? '…' : visibleCount}</Text><Text style={styles.statLabel}>ĐẶT CHỖ / YÊU CẦU</Text></View>
          <View style={[styles.statCard, styles.statCardTint]}><Text style={styles.statNumber}>{loadingAccountBookings ? '…' : visibleFlights.reduce((sum, booking) => sum + booking.passengerCount, 0) + visibleExtras.length}</Text><Text style={styles.statLabel}>HÀNH KHÁCH / DỊCH VỤ</Text></View>
        </View>

        {loadingAccountBookings ? (
          <View style={styles.stateCard}><ActivityIndicator color="#008FD3" /><Text style={styles.stateText}>Đang tải vé trong tài khoản…</Text></View>
        ) : bookingError ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>Chưa tải được danh sách vé</Text>
            <Text style={styles.stateText}>{bookingError}</Text>
            <Pressable
              onPress={() => {
                if (requiresLogin) router.push({ pathname: '/profile', params: { reauth: '1' } });
                else void loadAccountBookings();
              }}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryText}>{requiresLogin ? 'Đăng nhập lại' : 'Thử lại'}</Text>
            </Pressable>
          </View>
        ) : visibleCount ? (
          <>
            <View style={styles.sectionRow}><Text style={styles.sectionTitle}>Giao dịch gần đây</Text><Text style={styles.sectionMeta}>{visibleCount} mục</Text></View>
            {visibleFlights.map((booking) => (
              <View key={booking.id} style={styles.bookingCard}><Pressable onPress={() => router.push({ pathname: '/confirmation', params: { bookingId: booking.id } })}>
                <View style={styles.bookingTop}>
                  <View style={styles.airlineMark}><Text style={styles.airlineMarkText}>{booking.flight.airlineCode}</Text></View>
                  <View style={styles.airlineCopy}><Text style={styles.airlineName}>{booking.flight.airline}</Text><Text style={styles.bookingCode}>MÃ ĐẶT CHỖ · {booking.bookingCode}</Text></View>
                  <View style={[styles.confirmedPill, booking.status !== 'approved' && booking.status !== 'cancelled' && session && styles.pendingPill, booking.status === 'cancelled' && styles.cancelledPill]}><Text style={[styles.confirmedText, booking.status !== 'approved' && booking.status !== 'cancelled' && session && styles.pendingText, booking.status === 'cancelled' && styles.cancelledText]}>{booking.status === 'cancelled' ? 'ĐÃ HỦY' : booking.status === 'approved' ? 'ĐÃ DUYỆT' : session && (booking.status === 'pending_approval' || booking.status === 'demo_only') ? 'CHỜ DUYỆT' : 'ĐÃ LƯU'}</Text></View>
                </View>
                <View style={styles.routeRow}>
                  <View><Text style={styles.routeTime}>{booking.flight.departure}</Text><Text style={styles.routeCode}>{booking.flight.fromCode}</Text></View>
                  <View style={styles.routePath}><Text style={styles.routeDuration}>{booking.flight.duration}</Text><View style={styles.routeLine}><Text style={styles.routePlane}>✈</Text></View><Text style={styles.routeStop}>{booking.flight.stops}</Text></View>
                  <View style={styles.routeRight}><Text style={styles.routeTime}>{booking.flight.arrival}</Text><Text style={styles.routeCode}>{booking.flight.toCode}</Text></View>
                </View>
                {booking.returnFlight ? <View style={styles.returnLine}><Text style={styles.returnLineText}>Khứ hồi · về {formatTravelDate(booking.returnDate || '')}</Text><Text style={styles.returnLineRoute}>{booking.returnFlight.fromCode} → {booking.returnFlight.toCode}</Text></View> : null}
                <View style={styles.bookingBottom}><Text style={styles.travelDate}>{formatTravelDate(booking.travelDate)} · {booking.passengerCount} khách</Text><Text style={styles.total}>{formatVnd(booking.totalVnd)}</Text></View>
              </Pressable>{session ? <View style={styles.bookingActions}><Pressable onPress={() => router.push({ pathname: '/edit-booking', params: { id: booking.id } } as unknown as Href)}><Text style={styles.bookingEdit}>Chỉnh sửa</Text></Pressable><Pressable onPress={() => confirmDelete(booking.id)}><Text style={styles.bookingDelete}>Xóa</Text></Pressable></View> : null}</View>
            ))}
            {visibleExtras.map((booking) => (
              <View key={booking.id} style={styles.extraBookingCard}>
                <View style={styles.extraIcon}><Text style={styles.extraEmoji}>{booking.type === 'hotel' ? '🏨' : booking.type === 'transfer' ? '🚐' : booking.type === 'train' ? '🚆' : booking.type === 'bus' ? '🚌' : booking.type === 'cruise' ? '🛳️' : booking.type === 'package' ? '🧳' : '🎡'}</Text></View>
                <View style={styles.extraCopy}>
                  <Text style={styles.extraKind}>{serviceName(booking.type)} · YÊU CẦU DEMO</Text>
                  <Text style={styles.extraTitle}>{booking.title}</Text>
                  <Text style={styles.extraDetail}>{booking.detail}</Text>
                  <Text style={styles.extraPrice}>{formatVnd(booking.priceVnd)}</Text>
                </View>
                <Pressable onPress={() => confirmRemoveLocal(booking)} accessibilityRole="button" accessibilityLabel={`Xóa yêu cầu ${booking.title}`} style={styles.removeExtra}><Text style={styles.removeExtraText}>Xóa</Text></Pressable>
              </View>
            ))}
            <View style={styles.note}><Text style={styles.noteIcon}>ⓘ</Text><Text style={styles.noteCopy}>{session ? 'Đặt chỗ được lưu trong tài khoản trên máy chủ demo. Đây chưa phải vé của hãng hàng không.' : 'Vé được lưu trên thiết bị để trải nghiệm giao diện. Đây chưa phải mã vé của hãng hàng không.'}</Text></View>
          </>
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyArtwork}><Text style={styles.emptyPlane}>✈</Text><Text style={styles.emptyCloud}>☁</Text></View>
            <Text style={styles.emptyTitle}>{activeFilter === 'Tất cả' ? 'Chưa có đặt chỗ, chuyến đi đang chờ bạn' : `Chưa có đặt chỗ ${activeFilter.toLowerCase()}`}</Text>
            <Text style={styles.emptyCopy}>Sau khi tạo yêu cầu demo, hành trình và dịch vụ đã lưu sẽ hiển thị tại đây.</Text>
            <View style={styles.emptyActions}>
              <Pressable onPress={() => router.navigate('/home')} style={styles.primaryButton}><Text style={styles.primaryText}>Tìm chuyến bay</Text></Pressable>
              <Pressable onPress={() => router.push('/hotels')} style={styles.secondaryButton}><Text style={styles.secondaryText}>Khách sạn</Text></Pressable>
              <Pressable onPress={() => router.push('/catalog?service=activity')} style={styles.secondaryButton}><Text style={styles.secondaryText}>Hoạt động</Text></Pressable>
            </View>
          </View>
        )}

        <View style={styles.promoSection}>
          <View style={styles.sectionRow}><View><Text style={styles.sectionTitle}>Ưu đãi cho chuyến đi</Text><Text style={styles.promoSubtitle}>Gợi ý để bạn bắt đầu lên kế hoạch</Text></View><Pressable onPress={() => router.push('/deals')}><Text style={styles.helpLink}>Xem ›</Text></Pressable></View>
          <View style={styles.promoTiles}>
            <Pressable onPress={() => router.push('/hotels')} style={styles.promoTile}><Text style={styles.promoEmoji}>🏨</Text><Text style={styles.promoTitle}>Khách sạn</Text><Text style={styles.promoText}>Tìm nơi lưu trú phù hợp</Text></Pressable>
            <Pressable onPress={() => router.push('/catalog?service=activity')} style={styles.promoTile}><Text style={styles.promoEmoji}>🎟️</Text><Text style={styles.promoTitle}>Hoạt động</Text><Text style={styles.promoText}>Khám phá điểm vui chơi</Text></Pressable>
          </View>
        </View>

        <View style={styles.helpCard}><Text style={styles.helpIcon}>☏</Text><View style={styles.helpCopy}><Text style={styles.helpTitle}>Cần trợ giúp?</Text><Text style={styles.helpText}>Ghé Trung tâm hỗ trợ để xem thông tin liên hệ.</Text></View><Pressable onPress={() => router.push('/support')}><Text style={styles.helpLink}>Mở ›</Text></Pressable></View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 16, paddingBottom: 44 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  kicker: { color: '#008FD3', fontSize: 8, letterSpacing: 1.3, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 27, letterSpacing: -0.6, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8394A2', fontSize: 10, marginTop: 5 },
  tourOrdersLink: { color: '#008FD3', fontSize: 9, fontWeight: '900', marginTop: 7 },
  filterRow: { gap: 7, paddingBottom: 12 },
  filterChip: { borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 16, backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 7 },
  filterChipActive: { backgroundColor: '#E8F6FC', borderColor: '#B9E6F6' },
  filterText: { color: '#758A98', fontSize: 8, fontWeight: '800' },
  filterTextActive: { color: '#008FD3' },
  ticketStack: { width: 48, height: 48, borderRadius: 17, backgroundColor: '#E4F5FB', alignItems: 'center', justifyContent: 'center' },
  ticketGlyph: { color: '#008FD3', fontSize: 32, transform: [{ rotate: '-30deg' }], fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 21 },
  statCard: { flex: 1, minHeight: 79, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', padding: 13, justifyContent: 'center' },
  statCardTint: { backgroundColor: '#EAF7FC', borderColor: '#DBEEF6' },
  statNumber: { color: '#18334A', fontSize: 22, fontWeight: '900' },
  statLabel: { color: '#8698A5', fontSize: 8, letterSpacing: 0.7, fontWeight: '900', marginTop: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { color: '#18334A', fontSize: 14, fontWeight: '900' },
  sectionMeta: { color: '#8A9AA6', fontSize: 9, fontWeight: '700' },
  bookingCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5ECF1', borderRadius: 17, padding: 13, marginBottom: 10 },
  bookingActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 18, borderTopWidth: 1, borderTopColor: '#EDF1F4', paddingTop: 9, marginTop: 8 }, bookingEdit: { color: '#0083C0', fontSize: 11, fontWeight: '800' }, bookingDelete: { color: '#B42318', fontSize: 11, fontWeight: '800' },
  newBooking: { backgroundColor: '#008FD3', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 }, newBookingText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  bookingTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  airlineMark: { width: 35, height: 35, borderRadius: 12, backgroundColor: '#117AB9', alignItems: 'center', justifyContent: 'center' },
  airlineMarkText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  airlineCopy: { flex: 1 },
  airlineName: { color: '#27465C', fontSize: 10, fontWeight: '900' },
  bookingCode: { color: '#8999A5', fontSize: 8, marginTop: 3 },
  confirmedPill: { backgroundColor: '#E8F7EF', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7 },
  confirmedText: { color: '#2C885D', fontSize: 7, fontWeight: '900', letterSpacing: 0.5 },
  pendingPill: { backgroundColor: '#FFF1DD' },
  pendingText: { color: '#A87521' },
  cancelledPill: { backgroundColor: '#FFF0EE' },
  cancelledText: { color: '#B6443C' },
  routeRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#EDF1F4' },
  routeTime: { color: '#18334A', fontSize: 18, fontWeight: '900' },
  routeCode: { color: '#8797A3', fontSize: 8, fontWeight: '800', marginTop: 3 },
  routePath: { flex: 1, alignItems: 'center', paddingHorizontal: 12 },
  routeDuration: { color: '#8394A1', fontSize: 8, marginBottom: 4 },
  routeLine: { width: '100%', height: 1, backgroundColor: '#C4D9E3', alignItems: 'center', justifyContent: 'center' },
  routePlane: { color: '#008FD3', fontSize: 11, paddingHorizontal: 4, backgroundColor: '#FFFFFF' },
  routeStop: { color: '#28835B', fontSize: 7, marginTop: 4 },
  routeRight: { alignItems: 'flex-end' },
  returnLine: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 9 },
  returnLineText: { color: '#718798', fontSize: 8 },
  returnLineRoute: { color: '#718798', fontSize: 8, fontWeight: '800' },
  bookingBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10 },
  travelDate: { color: '#758A99', fontSize: 8, fontWeight: '700' },
  total: { color: '#E26C35', fontSize: 12, fontWeight: '900' },
  extraBookingCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5ECF1', borderRadius: 15, padding: 10, marginBottom: 9, gap: 9 },
  extraIcon: { width: 43, height: 43, borderRadius: 13, backgroundColor: '#EAF6FC', alignItems: 'center', justifyContent: 'center' },
  extraEmoji: { fontSize: 23 },
  extraCopy: { flex: 1 },
  extraKind: { color: '#008FD3', fontSize: 7, fontWeight: '900', letterSpacing: 0.3 },
  extraTitle: { color: '#18334A', fontSize: 9, fontWeight: '900', marginTop: 3 },
  extraDetail: { color: '#8193A3', fontSize: 8, marginTop: 3 },
  extraPrice: { color: '#E26C35', fontSize: 9, fontWeight: '900', marginTop: 4 },
  removeExtra: { paddingHorizontal: 7, paddingVertical: 6 },
  removeExtraText: { color: '#B6443C', fontSize: 8, fontWeight: '800' },
  note: { flexDirection: 'row', gap: 7, alignItems: 'flex-start', marginTop: 4 },
  noteIcon: { color: '#718EA0', fontSize: 11 },
  noteCopy: { color: '#8195A2', flex: 1, fontSize: 8, lineHeight: 13 },
  emptyCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 20, padding: 23, alignItems: 'center', marginTop: 2 },
  emptyArtwork: { width: 108, height: 108, borderRadius: 38, backgroundColor: '#EAF7FC', alignItems: 'center', justifyContent: 'center', position: 'relative', marginBottom: 16 },
  emptyPlane: { color: '#008FD3', fontSize: 43, transform: [{ rotate: '-15deg' }] },
  emptyCloud: { color: '#74C4E1', fontSize: 23, position: 'absolute', right: 11, bottom: 10 },
  emptyTitle: { color: '#18334A', fontSize: 14, fontWeight: '900', textAlign: 'center' },
  emptyCopy: { color: '#8595A2', fontSize: 10, lineHeight: 16, textAlign: 'center', maxWidth: 270, marginTop: 7 },
  primaryButton: { minHeight: 42, backgroundColor: '#008FD3', borderRadius: 12, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  primaryText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  emptyActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7 },
  secondaryButton: { minHeight: 42, borderWidth: 1, borderColor: '#CFE7F2', backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  secondaryText: { color: '#008FD3', fontSize: 9, fontWeight: '900' },
  promoSection: { marginTop: 19 },
  promoSubtitle: { color: '#8394A2', fontSize: 8, marginTop: 3 },
  promoTiles: { flexDirection: 'row', gap: 9 },
  promoTile: { flex: 1, minHeight: 102, borderRadius: 15, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', padding: 10 },
  promoEmoji: { fontSize: 22 },
  promoTitle: { color: '#18334A', fontSize: 10, fontWeight: '900', marginTop: 6 },
  promoText: { color: '#8193A3', fontSize: 8, marginTop: 4 },
  helpCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#EAF6FC', borderRadius: 15, padding: 12, marginTop: 19 },
  helpIcon: { color: '#0087C7', fontSize: 19 },
  helpCopy: { flex: 1 },
  helpTitle: { color: '#20465E', fontSize: 10, fontWeight: '900' },
  helpText: { color: '#6E8999', fontSize: 8, marginTop: 3 },
  helpLink: { color: '#008FD3', fontSize: 9, fontWeight: '900' },
  stateCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 16, padding: 20, alignItems: 'center', gap: 10 },
  stateTitle: { color: '#18334A', fontSize: 12, fontWeight: '900', textAlign: 'center' },
  stateText: { color: '#8193A0', fontSize: 9, lineHeight: 14, textAlign: 'center' },
});
