import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

import { useAppSession } from '@/lib/auth';
import { deleteFlight, listFlights } from '@/lib/flights-api';
import { formatTravelDate, formatVnd, type Flight } from '@/lib/travel-data';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function shiftDate(value: string, days: number) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDate(date);
}

type SortMode = 'recommended' | 'price' | 'departure';

export default function FlightCatalogScreen() {
  const responsive = useResponsiveLayout();
  const params = useLocalSearchParams<{ search?: string }>();
  const isAdmin = useAppSession()?.user.role === 'admin';
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(Array.isArray(params.search) ? params.search[0] || '' : params.search || '');
  const [departureDate, setDepartureDate] = useState(localDate(new Date()));
  const [passengers, setPassengers] = useState(1);
  const [cabin, setCabin] = useState<'Phổ thông' | 'Thương gia'>('Phổ thông');
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [deletingId, setDeletingId] = useState('');
  const today = localDate(new Date());

  useEffect(() => {
    let active = true;
    void listFlights()
      .then((items) => {
        if (active) {
          setFlights(items);
          setError('');
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Không thể tải danh sách chuyến bay.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [refreshVersion]);

  const visibleFlights = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const filtered = flights.filter((flight) =>
      !query || `${flight.airline} ${flight.id} ${flight.from} ${flight.to} ${flight.fromCode} ${flight.toCode}`.toLocaleLowerCase().includes(query),
    );
    if (sortMode === 'price') return [...filtered].sort((a, b) => a.priceVnd - b.priceVnd);
    if (sortMode === 'departure') return [...filtered].sort((a, b) => a.departure.localeCompare(b.departure));
    return filtered;
  }, [flights, search, sortMode]);

  const openDetails = (flight: Flight) => router.push({
    pathname: '/flight-detail',
    params: {
      flightId: flight.id,
      departureDate,
      passengers: String(passengers),
      cabin,
    },
  });

  const removeFlight = async (flight: Flight) => {
    setDeletingId(flight.id);
    try {
      await deleteFlight(flight.id);
      setFlights((current) => current.filter((item) => item.id !== flight.id));
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Vui lòng thử lại.';
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(`Không thể xóa chuyến bay\n\n${message}`);
      else Alert.alert('Không thể xóa chuyến bay', message);
    } finally {
      setDeletingId('');
    }
  };

  const confirmRemove = (flight: Flight) => {
    const message = `Xóa chuyến ${flight.id} (${flight.from} → ${flight.to})?`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(message)) void removeFlight(flight);
      return;
    }
    Alert.alert('Xóa chuyến bay', message, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => { void removeFlight(flight); } },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1080 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={styles.back}>‹  Trang chủ</Text></Pressable>
          <View style={styles.headerRow}>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>HUYCO TRAVEL · CHUYẾN BAY</Text>
              <Text style={styles.title}>Chọn chuyến bay</Text>
              <Text style={styles.subtitle}>Chạm vào chuyến bay để xem chi tiết và tiếp tục đặt vé.</Text>
            </View>
            {isAdmin ? <Pressable onPress={() => router.push('/add-flight')} style={styles.adminButton}><Text style={styles.adminButtonText}>＋ Thêm chuyến</Text></Pressable> : null}
          </View>
        </View>

        <View style={styles.options}>
          <View style={styles.optionRow}>
            <View>
              <Text style={styles.optionLabel}>NGÀY KHỞI HÀNH</Text>
              <Text style={styles.date}>{formatTravelDate(departureDate)}</Text>
            </View>
            <View style={styles.dateActions}>
              <Pressable disabled={departureDate <= today} onPress={() => setDepartureDate((value) => shiftDate(value, -1))} style={[styles.dateButton, departureDate <= today && styles.disabled]} accessibilityRole="button" accessibilityLabel="Ngày trước"><Text style={styles.dateGlyph}>‹</Text></Pressable>
              <Pressable onPress={() => setDepartureDate((value) => shiftDate(value, 1))} style={styles.dateButton} accessibilityRole="button" accessibilityLabel="Ngày sau"><Text style={styles.dateGlyph}>›</Text></Pressable>
            </View>
          </View>
          <View style={styles.optionRow}>
            <View><Text style={styles.optionLabel}>HÀNH KHÁCH</Text><Text style={styles.optionValue}>{passengers} người lớn</Text></View>
            <View style={styles.passengerControl}>
              <Pressable disabled={passengers <= 1} onPress={() => setPassengers((value) => Math.max(1, value - 1))} style={[styles.stepButton, passengers <= 1 && styles.disabled]} accessibilityRole="button" accessibilityLabel="Giảm số hành khách"><Text style={styles.dateGlyph}>−</Text></Pressable>
              <Text style={styles.passengerCount}>{passengers}</Text>
              <Pressable disabled={passengers >= 9} onPress={() => setPassengers((value) => Math.min(9, value + 1))} style={[styles.stepButton, passengers >= 9 && styles.disabled]} accessibilityRole="button" accessibilityLabel="Tăng số hành khách"><Text style={styles.dateGlyph}>＋</Text></Pressable>
            </View>
          </View>
          <View style={styles.cabinOptions}>
            {(['Phổ thông', 'Thương gia'] as const).map((value) => (
              <Pressable key={value} onPress={() => setCabin(value)} style={[styles.cabin, cabin === value && styles.cabinActive]}>
                <Text style={[styles.cabinText, cabin === value && styles.cabinTextActive]}>{value}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <TextInput value={search} onChangeText={setSearch} placeholder="Tìm hãng bay, thành phố hoặc mã sân bay" placeholderTextColor="#91A0AA" style={styles.search} accessibilityLabel="Lọc chuyến bay" />

        <View style={styles.sortRow}>
          <Text style={styles.count}>{loading ? 'Đang tải…' : `${visibleFlights.length} chuyến bay`}</Text>
          <View style={styles.sortOptions}>
            {([['recommended', 'Đề xuất'], ['price', 'Giá thấp'], ['departure', 'Giờ bay']] as const).map(([value, label]) => (
              <Pressable key={value} onPress={() => setSortMode(value)} style={[styles.sortChip, sortMode === value && styles.sortChipActive]}>
                <Text style={[styles.sortText, sortMode === value && styles.sortTextActive]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {error ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>Không tải được chuyến bay</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Pressable onPress={() => { setLoading(true); setRefreshVersion((value) => value + 1); }} style={styles.retry}><Text style={styles.retryText}>Thử lại</Text></Pressable>
          </View>
        ) : loading ? (
          <View style={styles.stateCard}><ActivityIndicator color="#008FD3" /><Text style={styles.stateText}>Đang tải danh sách chuyến bay…</Text></View>
        ) : visibleFlights.length ? (
          visibleFlights.map((flight) => (
            <View key={flight.id} style={styles.flightCard}>
              <Pressable onPress={() => openDetails(flight)} accessibilityRole="button" accessibilityLabel={`Xem chuyến ${flight.airline}, ${flight.from} đến ${flight.to}`}>
                <View style={styles.flightHeader}>
                  <View style={[styles.airlineMark, { backgroundColor: flight.color }]}><Text style={styles.airlineCode}>{flight.airlineCode}</Text></View>
                  <View style={styles.airlineCopy}><Text style={styles.airlineName}>{flight.airline}</Text><Text style={styles.flightNumber}>Chuyến {flight.id.toUpperCase()}</Text></View>
                  {flight.highlighted ? <Text style={styles.highlight}>{flight.highlighted}</Text> : null}
                </View>
                <View style={styles.route}>
                  <View><Text style={styles.time}>{flight.departure}</Text><Text style={styles.airportCode}>{flight.fromCode}</Text><Text numberOfLines={1} style={styles.city}>{flight.from}</Text></View>
                  <View style={styles.path}><Text style={styles.duration}>{flight.duration}</Text><View style={styles.line}><Text style={styles.plane}>✈</Text></View><Text style={styles.stops}>{flight.stops}</Text></View>
                  <View style={styles.destination}><Text style={styles.time}>{flight.arrival}</Text><Text style={styles.airportCode}>{flight.toCode}</Text><Text numberOfLines={1} style={styles.city}>{flight.to}</Text></View>
                </View>
                <View style={styles.flightFooter}>
                  <Text style={styles.baggage}>Hành lý: {flight.baggage}</Text>
                  <View style={styles.priceBlock}><Text style={styles.price}>{formatVnd(flight.priceVnd * (cabin === 'Thương gia' ? 1.8 : 1))}</Text><Text style={styles.perPassenger}>/ khách</Text></View>
                </View>
                <View style={styles.detailsButton}><Text style={styles.detailsText}>Xem chi tiết chuyến bay ›</Text></View>
              </Pressable>
              {isAdmin ? (
                <View style={styles.adminActions}>
                  <Pressable onPress={() => router.push({ pathname: '/add-flight', params: { id: flight.id } })}><Text style={styles.editText}>Sửa</Text></Pressable>
                  <Pressable disabled={deletingId === flight.id} onPress={() => confirmRemove(flight)}><Text style={styles.deleteText}>{deletingId === flight.id ? 'Đang xóa…' : 'Xóa'}</Text></Pressable>
                </View>
              ) : null}
            </View>
          ))
        ) : (
          <View style={styles.stateCard}><Text style={styles.stateTitle}>Không tìm thấy chuyến bay</Text><Text style={styles.stateText}>Thử từ khóa khác để xem các chuyến đang có.</Text></View>
        )}
        <Text style={styles.disclaimer}>Lịch bay và giá là dữ liệu mẫu, chưa phải thông tin bán vé trực tiếp.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 10, paddingBottom: 40 },
  header: { marginBottom: 12 },
  back: { color: '#008FD3', fontSize: 11, fontWeight: '800', marginBottom: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerCopy: { flex: 1 },
  eyebrow: { color: '#008FD3', fontSize: 8, letterSpacing: 0.9, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 23, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8193A3', fontSize: 9, lineHeight: 14, marginTop: 4 },
  adminButton: { backgroundColor: '#008FD3', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9 },
  adminButtonText: { color: '#FFFFFF', fontSize: 8, fontWeight: '900' },
  options: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, padding: 12, marginBottom: 10 },
  optionRow: { minHeight: 45, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#EDF1F4', paddingVertical: 6 },
  optionLabel: { color: '#8193A3', fontSize: 7, letterSpacing: 0.5, fontWeight: '900' },
  date: { color: '#18334A', fontSize: 11, fontWeight: '900', marginTop: 3 },
  optionValue: { color: '#18334A', fontSize: 9, fontWeight: '800', marginTop: 3 },
  dateActions: { flexDirection: 'row', gap: 7 },
  dateButton: { width: 31, height: 31, borderRadius: 9, backgroundColor: '#EAF6FC', alignItems: 'center', justifyContent: 'center' },
  stepButton: { width: 29, height: 29, borderRadius: 9, backgroundColor: '#EAF6FC', alignItems: 'center', justifyContent: 'center' },
  dateGlyph: { color: '#008FD3', fontSize: 17, fontWeight: '900' },
  passengerControl: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  passengerCount: { color: '#18334A', fontSize: 11, fontWeight: '900' },
  cabinOptions: { flexDirection: 'row', gap: 7, paddingTop: 9 },
  cabin: { borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 9, paddingHorizontal: 11, paddingVertical: 7 },
  cabinActive: { backgroundColor: '#EAF6FC', borderColor: '#B9E6F6' },
  cabinText: { color: '#758A98', fontSize: 8, fontWeight: '800' },
  cabinTextActive: { color: '#008FD3' },
  disabled: { opacity: 0.45 },
  search: { minHeight: 42, borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 11, paddingHorizontal: 11, backgroundColor: '#FFFFFF', color: '#18334A', fontSize: 9 },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 7, marginVertical: 12 },
  count: { color: '#526D7F', fontSize: 9, fontWeight: '900' },
  sortOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  sortChip: { borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 6 },
  sortChipActive: { borderColor: '#B9E6F6', backgroundColor: '#EAF6FC' },
  sortText: { color: '#758A98', fontSize: 7, fontWeight: '800' },
  sortTextActive: { color: '#008FD3' },
  flightCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 15, padding: 12, marginBottom: 9 },
  flightHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  airlineMark: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  airlineCode: { color: '#FFFFFF', fontSize: 8, fontWeight: '900' },
  airlineCopy: { flex: 1 },
  airlineName: { color: '#314F63', fontSize: 9, fontWeight: '900' },
  flightNumber: { color: '#91A0AA', fontSize: 7, marginTop: 2 },
  highlight: { color: '#9B6B22', backgroundColor: '#FFF3D9', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4, fontSize: 7, fontWeight: '800' },
  route: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13 },
  time: { color: '#18334A', fontSize: 15, fontWeight: '900' },
  airportCode: { color: '#506D80', fontSize: 8, fontWeight: '900', marginTop: 2 },
  city: { color: '#8A9AA7', fontSize: 7, maxWidth: 100, marginTop: 2 },
  destination: { alignItems: 'flex-end' },
  path: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  duration: { color: '#8797A3', fontSize: 7 },
  line: { width: '100%', height: 1, backgroundColor: '#C8D9E1', alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  plane: { color: '#008FD3', fontSize: 12, backgroundColor: '#FFFFFF', paddingHorizontal: 4 },
  stops: { color: '#8797A3', fontSize: 7 },
  flightFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderTopWidth: 1, borderTopColor: '#EDF1F4', marginTop: 10, paddingTop: 8 },
  baggage: { color: '#8193A3', fontSize: 7 },
  priceBlock: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  price: { color: '#E26C35', fontSize: 12, fontWeight: '900' },
  perPassenger: { color: '#91A0AA', fontSize: 7 },
  detailsButton: { alignItems: 'center', backgroundColor: '#EAF6FC', borderRadius: 9, paddingVertical: 8, marginTop: 9 },
  detailsText: { color: '#008FD3', fontSize: 8, fontWeight: '900' },
  adminActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 14, marginTop: 8 },
  editText: { color: '#008FD3', fontSize: 8, fontWeight: '800' },
  deleteText: { color: '#C84F48', fontSize: 8, fontWeight: '800' },
  stateCard: { minHeight: 140, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 15, padding: 18 },
  stateTitle: { color: '#18334A', fontSize: 12, fontWeight: '900' },
  stateText: { color: '#8193A3', fontSize: 9, lineHeight: 14, textAlign: 'center' },
  retry: { backgroundColor: '#EAF6FC', borderRadius: 9, paddingHorizontal: 14, paddingVertical: 8 },
  retryText: { color: '#008FD3', fontSize: 9, fontWeight: '900' },
  disclaimer: { color: '#8797A3', fontSize: 8, lineHeight: 13, textAlign: 'center', marginTop: 8 },
});
