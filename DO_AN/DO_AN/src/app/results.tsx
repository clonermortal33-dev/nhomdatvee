import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';

import { cityFor, flightsFor, formatTravelDate, formatVnd, type Flight } from '@/lib/travel-data';
import { apiRequest, useAppSession } from '@/lib/auth';
import { deleteFlight } from '@/lib/flights-api';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

type SortMode = 'recommended' | 'cheapest' | 'earliest';

function sortFlights(items: Flight[], mode: SortMode) {
  if (mode === 'cheapest') return [...items].sort((a, b) => a.priceVnd - b.priceVnd);
  if (mode === 'earliest') return [...items].sort((a, b) => a.departure.localeCompare(b.departure));
  return items;
}

function param(value: string | string[] | undefined, fallback = '') {
  return Array.isArray(value) ? value[0] || fallback : value || fallback;
}

function FlightCard({ item, selected, buttonLabel, onSelect, isAdmin, onEdit, onDelete }: { item: Flight; selected: boolean; buttonLabel: string; onSelect: () => void; isAdmin: boolean; onEdit: () => void; onDelete: () => void }) {
  return (
    <View style={[styles.flightCard, selected && styles.flightCardSelected]}><Pressable onPress={onSelect} accessibilityRole="button">
      <View style={styles.flightTop}>
        <View style={[styles.airlineMark, { backgroundColor: item.color }]}><Text style={styles.airlineMarkText}>{item.airlineCode}</Text></View>
        <View style={styles.airlineCopy}><Text style={styles.airlineName}>{item.airline}</Text><Text style={styles.flightNumber}>Chuyến bay {item.airlineCode} {item.id.slice(-3).toUpperCase()}</Text></View>
        {item.highlighted ? <View style={styles.dealTag}><Text style={styles.dealText}>{item.highlighted}</Text></View> : null}
      </View>
      <View style={styles.flightMiddle}>
        <View style={styles.timeBlock}><Text style={styles.time}>{item.departure}</Text><Text style={styles.airportCode}>{item.fromCode}</Text></View>
        <View style={styles.flightPath}>
          <Text style={styles.duration}>{item.duration}</Text>
          <View style={styles.pathLine}><View style={styles.pathDot} /><View style={styles.pathPlane}><Text style={styles.pathPlaneGlyph}>✈</Text></View><View style={styles.pathDot} /></View>
          <Text style={styles.stops}>{item.stops}</Text>
        </View>
        <View style={[styles.timeBlock, styles.timeBlockRight]}><Text style={styles.time}>{item.arrival}</Text><Text style={styles.airportCode}>{item.toCode}</Text></View>
      </View>
      <View style={styles.flightBottom}>
        <Text style={styles.fareMeta}>{item.stops === 'Chuyến bay mô phỏng' ? 'ⓘ Thông tin hành trình minh họa' : `🧳 ${item.baggage} hành lý ký gửi · Phổ thông`}</Text>
        <View style={styles.priceBlock}><Text style={styles.price}>{formatVnd(item.priceVnd)}</Text><Text style={styles.perPassenger}>/ khách</Text></View>
      </View>
      <View style={[styles.chooseButton, selected && styles.chooseButtonSelected]}><Text style={[styles.chooseButtonText, selected && styles.chooseButtonTextSelected]}>{selected ? 'Đã chọn' : buttonLabel}</Text></View>
    </Pressable>{isAdmin ? <View style={styles.adminActions}><Pressable onPress={onEdit} accessibilityRole="button"><Text style={styles.adminEdit}>Chỉnh sửa</Text></Pressable><Pressable onPress={onDelete} accessibilityRole="button"><Text style={styles.adminDelete}>Xóa</Text></Pressable></View> : null}</View>
  );
}

export default function ResultsScreen() {
  const responsive = useResponsiveLayout();
  const isAdmin = useAppSession()?.user.role === 'admin';
  const params = useLocalSearchParams<{ from?: string; to?: string; departureDate?: string; returnDate?: string; passengers?: string; cabin?: string }>();
  const from = param(params.from, 'Hà Nội');
  const to = param(params.to, 'TP. Hồ Chí Minh');
  const departureDate = param(params.departureDate, new Date().toISOString().slice(0, 10));
  const returnDate = param(params.returnDate);
  const passengerCount = Math.max(1, Math.min(9, Number(param(params.passengers, '1')) || 1));
  const cabin = param(params.cabin, 'Phổ thông');
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const [outboundId, setOutboundId] = useState('');
  const [returnId, setReturnId] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [flightResponse, setFlightResponse] = useState<{
    from: string;
    to: string;
    attempt: number;
    status: 'ready' | 'offline';
    flights: { outbound: Flight[]; inbound: Flight[] };
  } | null>(null);
  useFocusEffect(useCallback(() => { setRetryCount((count) => count + 1); }, []));
  useEffect(() => {
    let active = true;
    const outboundQuery = new URLSearchParams({ fromCode: cityFor(from)?.code || from, toCode: cityFor(to)?.code || to });
    const inboundQuery = new URLSearchParams({ fromCode: cityFor(to)?.code || to, toCode: cityFor(from)?.code || from });
    void Promise.all([
      apiRequest<{ flights: Flight[] }>(`/api/flights?${outboundQuery.toString()}`),
      apiRequest<{ flights: Flight[] }>(`/api/flights?${inboundQuery.toString()}`),
    ]).then(([outbound, inbound]) => {
      if (active) {
        setFlightResponse({ from, to, attempt: retryCount, status: 'ready', flights: { outbound: outbound.flights, inbound: inbound.flights } });
      }
    }).catch(() => {
      if (active) {
        setFlightResponse({ from, to, attempt: retryCount, status: 'offline', flights: { outbound: [], inbound: [] } });
      }
    });
    return () => { active = false; };
  }, [from, to, retryCount]);
  const currentFlightResponse = flightResponse?.from === from && flightResponse.to === to && flightResponse.attempt === retryCount ? flightResponse : null;
  const apiState = currentFlightResponse?.status ?? 'loading';
  const outboundFlights = sortFlights(currentFlightResponse?.status === 'ready' ? currentFlightResponse.flights.outbound : flightsFor(from, to), sortMode);
  const returnFlights = sortFlights(currentFlightResponse?.status === 'ready' ? currentFlightResponse.flights.inbound : flightsFor(to, from), sortMode);
  const outboundFlight = outboundFlights.find((item) => item.id === outboundId);
  const roundTrip = Boolean(returnDate);

  const confirmDeleteFlight = (flight: Flight) => {
    const remove = async () => {
      try { await deleteFlight(flight.id); setOutboundId(''); setReturnId(''); setRetryCount((count) => count + 1); }
      catch (error) { const message = error instanceof Error ? error.message : 'Không thể xóa chuyến bay.'; if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(message); else Alert.alert('Không thể xóa chuyến bay', message); }
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') { if (window.confirm(`Xóa chuyến bay ${flight.id}?`)) void remove(); return; }
    Alert.alert('Xóa chuyến bay', `Bạn có muốn xóa ${flight.id}?`, [{ text: 'Hủy', style: 'cancel' }, { text: 'Xóa', style: 'destructive', onPress: () => void remove() }]);
  };

  const openFlightDetails = (flight: Flight, returnFlight?: Flight) => {
    router.push({ pathname: '/flight-detail', params: { flightId: flight.id, returnFlightId: returnFlight?.id || '', departureDate, returnDate, passengers: String(passengerCount), cabin } });
  };

  const selectOutbound = (flight: Flight) => {
    if (!roundTrip) {
      openFlightDetails(flight);
      return;
    }
    setOutboundId(flight.id);
    setReturnId('');
  };

  const selectReturn = (flight: Flight) => {
    setReturnId(flight.id);
    if (outboundFlight) openFlightDetails(outboundFlight, flight);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1120 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backButton}><Text style={styles.backGlyph}>‹</Text></Pressable>
          <View style={styles.headerCopy}><Text style={styles.headerTitle}>{from}  ⇄  {to}</Text><Text style={styles.headerSub}>{formatTravelDate(departureDate)}{returnDate ? `  ·  về ${formatTravelDate(returnDate)}` : ''}  ·  {passengerCount} hành khách</Text></View>
          <Pressable onPress={() => router.navigate('/home')} style={styles.editButton}><Text style={styles.editText}>Sửa</Text></Pressable>
        </View>

        <View style={styles.summaryBanner}>
          <View style={styles.summaryIcon}><Text style={styles.summaryGlyph}>✈</Text></View>
          <View style={styles.summaryCopy}><Text style={styles.summaryTitle}>Chuyến bay mẫu, giá tham khảo</Text><Text style={styles.summarySub}>{apiState === 'loading' ? 'Đang tải dữ liệu chuyến bay…' : apiState === 'offline' ? 'API chưa kết nối được; đang hiển thị dữ liệu mẫu trên thiết bị.' : 'Chọn hành trình phù hợp với lịch của bạn'}</Text>{apiState === 'offline' ? <Pressable onPress={() => setRetryCount((count) => count + 1)} accessibilityRole="button"><Text style={styles.summaryRetry}>Thử kết nối lại</Text></Pressable> : null}</View>
        </View>

        <View style={styles.titleLine}><View><Text style={styles.pageTitle}>{outboundFlights.length} chuyến bay</Text><Text style={styles.pageSub}>{from} đến {to} · {formatTravelDate(departureDate)}</Text></View>{isAdmin ? <Pressable onPress={() => router.push('/add-flight' as Href)} style={styles.addFlight}><Text style={styles.addFlightText}>＋ Thêm mới</Text></Pressable> : <Text style={styles.passengerPill}>{passengerCount} khách · {cabin}</Text>}</View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortBar}>
          {([
            ['recommended', 'Đề xuất'], ['cheapest', 'Giá thấp'], ['earliest', 'Khởi hành sớm'],
          ] as [SortMode, string][]).map(([mode, title]) => (
            <Pressable key={mode} onPress={() => { setSortMode(mode); setOutboundId(''); setReturnId(''); }} style={[styles.sortChip, sortMode === mode && styles.sortChipActive]}>
              <Text style={[styles.sortText, sortMode === mode && styles.sortTextActive]}>{title}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {outboundFlights.length ? (
          <>
            <View style={styles.legHeading}><View style={styles.legNumber}><Text style={styles.legNumberText}>1</Text></View><View><Text style={styles.legTitle}>Chiều đi</Text><Text style={styles.legCaption}>{from} → {to}</Text></View></View>
            {outboundFlights.map((item) => <FlightCard key={item.id} item={item} selected={outboundId === item.id} buttonLabel={roundTrip ? 'Chọn chiều đi' : 'Xem chi tiết'} onSelect={() => selectOutbound(item)} isAdmin={isAdmin} onEdit={() => router.push({ pathname: '/add-flight', params: { id: item.id } } as unknown as Href)} onDelete={() => confirmDeleteFlight(item)} />)}
          </>
        ) : (
          <View style={styles.emptyCard}><Text style={styles.emptyIcon}>🧭</Text><Text style={styles.emptyTitle}>Chưa có hành trình phù hợp</Text><Text style={styles.emptyCopy}>Kiểm tra lại sân bay đi và đến, rồi thử tìm hai điểm khác nhau.</Text><Pressable onPress={() => router.navigate('/home')} style={styles.emptyButton}><Text style={styles.emptyButtonText}>Đổi hành trình</Text></Pressable></View>
        )}

        {roundTrip && outboundFlight ? (
          <>
            <View style={[styles.legHeading, styles.returnHeading]}><View style={styles.legNumber}><Text style={styles.legNumberText}>2</Text></View><View><Text style={styles.legTitle}>Chiều về</Text><Text style={styles.legCaption}>{to} → {from} · {formatTravelDate(returnDate)}</Text></View></View>
            {returnFlights.map((item) => <FlightCard key={item.id} item={item} selected={returnId === item.id} buttonLabel="Xem chi tiết" onSelect={() => selectReturn(item)} isAdmin={isAdmin} onEdit={() => router.push({ pathname: '/add-flight', params: { id: item.id } } as unknown as Href)} onDelete={() => confirmDeleteFlight(item)} />)}
            {!returnFlights.length ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>Chưa có chuyến chiều về</Text><Text style={styles.emptyCopy}>Thử đổi ngày hoặc chọn hành trình một chiều.</Text></View> : null}
          </>
        ) : null}

        <View style={styles.disclaimer}><Text style={styles.disclaimerIcon}>ⓘ</Text><Text style={styles.disclaimerText}>Các hãng, giờ bay và giá trên màn hình là dữ liệu minh họa. Không phải lịch bay hoặc giá bán trực tiếp.</Text></View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 8, paddingBottom: 36 },
  headerRow: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 14 },
  backButton: { width: 39, height: 39, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6EDF3', alignItems: 'center', justifyContent: 'center' },
  backGlyph: { color: '#19374D', fontSize: 30, lineHeight: 32, marginTop: -3 },
  headerCopy: { flex: 1 },
  headerTitle: { color: '#18334A', fontSize: 16, fontWeight: '900' },
  headerSub: { color: '#8596A4', fontSize: 10, marginTop: 4 },
  editButton: { padding: 8 },
  editText: { color: '#008FD3', fontSize: 11, fontWeight: '900' },
  summaryBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E7F6FC', borderRadius: 15, padding: 12, gap: 10, marginBottom: 18 },
  summaryIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  summaryGlyph: { color: '#008FD3', fontSize: 18 },
  summaryCopy: { flex: 1 },
  summaryTitle: { color: '#1B4964', fontSize: 11, fontWeight: '900' },
  summarySub: { color: '#66899C', fontSize: 9, marginTop: 3 },
  summaryRetry: { color: '#087EB6', fontSize: 9, fontWeight: '900', marginTop: 5 },
  titleLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pageTitle: { color: '#18334A', fontSize: 19, fontWeight: '900', letterSpacing: -0.3 },
  pageSub: { color: '#8596A4', fontSize: 10, marginTop: 4 },
  passengerPill: { color: '#557184', backgroundColor: '#E8F0F5', paddingHorizontal: 9, paddingVertical: 7, borderRadius: 9, fontSize: 9, fontWeight: '800', overflow: 'hidden' },
  sortBar: { gap: 8, paddingVertical: 15 },
  sortChip: { borderRadius: 11, borderWidth: 1, borderColor: '#DCE7EF', backgroundColor: '#FFFFFF', paddingHorizontal: 13, paddingVertical: 9 },
  sortChipActive: { backgroundColor: '#E6F6FC', borderColor: '#A9DDF1' },
  sortText: { color: '#748898', fontSize: 10, fontWeight: '800' },
  sortTextActive: { color: '#0083C0' },
  legHeading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 9 },
  returnHeading: { marginTop: 17 },
  legNumber: { width: 27, height: 27, borderRadius: 10, backgroundColor: '#DDF3FB', alignItems: 'center', justifyContent: 'center' },
  legNumberText: { color: '#008FD3', fontSize: 11, fontWeight: '900' },
  legTitle: { color: '#18334A', fontSize: 12, fontWeight: '900' },
  legCaption: { color: '#8798A5', fontSize: 9, marginTop: 2 },
  flightCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EBF1', borderRadius: 17, padding: 13, marginBottom: 10 },
  adminActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 18, borderTopWidth: 1, borderTopColor: '#EDF1F4', paddingTop: 9, marginTop: 8 },
  adminEdit: { color: '#0083C0', fontWeight: '800', fontSize: 11 }, adminDelete: { color: '#B42318', fontWeight: '800', fontSize: 11 },
  addFlight: { backgroundColor: '#008FD3', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 }, addFlightText: { color: '#FFFFFF', fontWeight: '900', fontSize: 10 },
  flightCardSelected: { borderColor: '#53B7DE', backgroundColor: '#F7FCFE' },
  flightTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  airlineMark: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  airlineMarkText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  airlineCopy: { flex: 1 },
  airlineName: { color: '#244158', fontSize: 11, fontWeight: '900' },
  flightNumber: { color: '#92A0AA', fontSize: 8, marginTop: 3 },
  dealTag: { backgroundColor: '#FFF2DB', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
  dealText: { color: '#A97116', fontSize: 8, fontWeight: '900' },
  flightMiddle: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15 },
  timeBlock: { width: 68 },
  timeBlockRight: { alignItems: 'flex-end' },
  time: { color: '#18334A', fontSize: 19, fontWeight: '900', letterSpacing: -0.4 },
  airportCode: { color: '#8495A2', fontSize: 9, fontWeight: '800', marginTop: 4 },
  flightPath: { flex: 1, alignItems: 'center', paddingHorizontal: 3 },
  duration: { color: '#8394A1', fontSize: 8, marginBottom: 4 },
  pathLine: { width: '100%', maxWidth: 155, height: 1, backgroundColor: '#BED4E0', position: 'relative', alignItems: 'center', justifyContent: 'center' },
  pathDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#83B9D2', position: 'absolute', left: 0 },
  pathPlane: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#E7F6FC', alignItems: 'center', justifyContent: 'center' },
  pathPlaneGlyph: { color: '#008FD3', fontSize: 10 },
  stops: { color: '#168457', fontSize: 8, marginTop: 4 },
  flightBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#EDF1F4', paddingTop: 10 },
  fareMeta: { color: '#718595', fontSize: 8, flex: 1 },
  priceBlock: { alignItems: 'flex-end' },
  price: { color: '#E26C35', fontSize: 15, fontWeight: '900' },
  perPassenger: { color: '#95A2AB', fontSize: 8, marginTop: 2 },
  chooseButton: { borderColor: '#B7DFF0', borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, alignSelf: 'flex-end', marginTop: 8 },
  chooseButtonSelected: { backgroundColor: '#008FD3', borderColor: '#008FD3' },
  chooseButtonText: { color: '#0084C0', fontSize: 9, fontWeight: '900' },
  chooseButtonTextSelected: { color: '#FFFFFF' },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 19, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#E5EDF2', marginTop: 4 },
  emptyIcon: { fontSize: 37, marginBottom: 8 },
  emptyTitle: { color: '#18334A', fontSize: 15, fontWeight: '900' },
  emptyCopy: { color: '#8596A4', textAlign: 'center', fontSize: 10, lineHeight: 16, marginTop: 7, maxWidth: 280 },
  emptyButton: { backgroundColor: '#E6F6FC', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, marginTop: 13 },
  emptyButtonText: { color: '#0083C0', fontSize: 10, fontWeight: '900' },
  disclaimer: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 15, paddingHorizontal: 2 },
  disclaimerIcon: { color: '#7290A1', fontSize: 12 },
  disclaimerText: { flex: 1, color: '#8195A3', fontSize: 9, lineHeight: 14 },
});
