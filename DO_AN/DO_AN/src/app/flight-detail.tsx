import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

import { getFlight } from '@/lib/flights-api';
import { flightForId, formatTravelDate, formatVnd, type Flight } from '@/lib/travel-data';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

function param(value: string | string[] | undefined, fallback = '') {
  return Array.isArray(value) ? value[0] || fallback : value || fallback;
}

function FlightRoute({ flight, date, label }: { flight: Flight; date: string; label: string }) {
  return (
    <View style={styles.routeCard}>
      <View style={styles.routeHeader}><Text style={styles.routeLabel}>{label}</Text><Text style={styles.date}>{formatTravelDate(date)}</Text></View>
      <View style={styles.route}>
        <View><Text style={styles.time}>{flight.departure}</Text><Text style={styles.airport}>{flight.from}</Text><Text style={styles.code}>{flight.fromCode}</Text></View>
        <View style={styles.path}><Text style={styles.pathMeta}>{flight.duration}</Text><View style={styles.line}><Text style={styles.plane}>✈</Text></View><Text style={styles.pathMeta}>{flight.stops}</Text></View>
        <View style={styles.destination}><Text style={styles.time}>{flight.arrival}</Text><Text style={styles.airport}>{flight.to}</Text><Text style={styles.code}>{flight.toCode}</Text></View>
      </View>
      <View style={styles.airline}><View style={[styles.airlineMark, { backgroundColor: flight.color }]}><Text style={styles.airlineMarkText}>{flight.airlineCode}</Text></View><View><Text style={styles.airlineName}>{flight.airline}</Text><Text style={styles.flightNo}>Mã chuyến {flight.id}</Text></View></View>
    </View>
  );
}

export default function FlightDetailScreen() {
  const responsive = useResponsiveLayout();
  const params = useLocalSearchParams<{
    flightId?: string;
    returnFlightId?: string;
    departureDate?: string;
    returnDate?: string;
    passengers?: string;
    cabin?: string;
  }>();
  const flightId = param(params.flightId);
  const returnFlightId = param(params.returnFlightId);
  const [apiFlights, setApiFlights] = useState<Flight[]>([]);
  const [requestResult, setRequestResult] = useState<{ key: string; error?: string } | null>(null);
  const requestKey = `${flightId}|${returnFlightId}`;
  const flightIds = [flightId, returnFlightId].filter(Boolean);
  const loading = flightIds.length > 0 && requestResult?.key !== requestKey;
  const error = requestResult?.key === requestKey ? requestResult.error || '' : '';
  const flight = apiFlights.find((item) => item.id === flightId) || flightForId(flightId);
  const returnFlight = returnFlightId ? apiFlights.find((item) => item.id === returnFlightId) || flightForId(returnFlightId) : undefined;
  const departureDate = param(params.departureDate);
  const returnDate = param(params.returnDate);
  const passengerCount = Math.max(1, Math.min(9, Number(param(params.passengers, '1')) || 1));
  const cabin = param(params.cabin, 'Phổ thông');

  useEffect(() => {
    let active = true;
    const idsToLoad = [flightId, returnFlightId].filter(Boolean);
    if (!idsToLoad.length) return () => { active = false; };
    void Promise.all(idsToLoad.map((id) => getFlight(id))).then((loadedFlights) => {
      if (active) {
        setApiFlights((current) => [...current.filter((item) => !loadedFlights.some((flightItem) => flightItem.id === item.id)), ...loadedFlights]);
        setRequestResult({ key: requestKey });
      }
    }).catch((loadError: unknown) => {
      if (active) setRequestResult({ key: requestKey, error: loadError instanceof Error ? loadError.message : 'Không thể tải thông tin chuyến bay.' });
    });
    return () => { active = false; };
  }, [flightId, returnFlightId, requestKey]);

  const continueToCheckout = () => router.push({
    pathname: '/checkout',
    params: {
      flightId,
      returnFlightId,
      travelDate: departureDate,
      returnDate,
      passengers: String(passengerCount),
      cabin,
    },
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.shell}>
        <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 920 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Quay lại"><Text style={styles.backGlyph}>‹</Text></Pressable>
            <Text style={styles.topTitle}>Chi tiết chuyến bay</Text>
            <View style={styles.iconPlaceholder} />
          </View>

          {loading ? (
            <View style={styles.state}><ActivityIndicator color="#008FD3" /><Text style={styles.stateText}>Đang tải thông tin chuyến bay…</Text></View>
          ) : error || !flight || (returnFlightId && !returnFlight) ? (
            <View style={styles.state}><Text style={styles.errorTitle}>Không tải được thông tin</Text><Text style={styles.stateText}>{error || 'Không tìm thấy chuyến bay này.'}</Text><Pressable onPress={() => router.back()} style={styles.backAction}><Text style={styles.backActionText}>Quay lại danh sách</Text></Pressable></View>
          ) : (
            <>
              <View style={styles.hero}><Text style={styles.heroGlyph}>✈</Text><Text style={styles.heroCaption}>Xem thông tin trước khi tiếp tục</Text></View>
              <View style={styles.heading}>
                <Text style={styles.eyebrow}>HÀNH TRÌNH CỦA BẠN</Text>
                <Text style={styles.title}>{flight.from} → {flight.to}</Text>
                <Text style={styles.subtitle}>{passengerCount} hành khách · Hạng {cabin.toLowerCase()}</Text>
              </View>

              <FlightRoute flight={flight} date={departureDate} label="CHIỀU ĐI" />
              {returnFlight ? <FlightRoute flight={returnFlight} date={returnDate} label="CHIỀU VỀ" /> : null}

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Thông tin vé</Text>
                <View style={styles.infoRow}><Text style={styles.infoLabel}>Hãng bay</Text><Text style={styles.infoValue}>{flight.airline}</Text></View>
                <View style={styles.infoRow}><Text style={styles.infoLabel}>Hành lý ký gửi</Text><Text style={styles.infoValue}>{flight.baggage}</Text></View>
                <View style={styles.infoRow}><Text style={styles.infoLabel}>Hạng vé</Text><Text style={styles.infoValue}>{cabin}</Text></View>
                <View style={styles.infoRow}><Text style={styles.infoLabel}>Giá tham khảo / khách</Text><Text style={styles.infoValue}>{formatVnd(flight.priceVnd)}</Text></View>
                {returnFlight ? <View style={styles.infoRow}><Text style={styles.infoLabel}>Giá chiều về / khách</Text><Text style={styles.infoValue}>{formatVnd(returnFlight.priceVnd)}</Text></View> : null}
              </View>
              <View style={styles.note}><Text style={styles.noteTitle}>Lưu ý</Text><Text style={styles.noteText}>Chuyến bay và giá là dữ liệu mô phỏng. Ở bước tiếp theo, bạn có thể nhập thông tin hành khách và kiểm tra lại chi phí trước khi tạo đặt chỗ demo.</Text></View>
            </>
          )}
        </ScrollView>

        {!loading && !error && flight ? (
          <View style={styles.bottomBar}>
            <View style={styles.totalCopy}><Text style={styles.muted}>GIÁ TỪ</Text><Text style={styles.total}>{formatVnd((flight.priceVnd + (returnFlight?.priceVnd || 0)) * passengerCount)}</Text></View>
            <Pressable onPress={continueToCheckout} style={styles.primaryButton} accessibilityRole="button"><Text style={styles.primaryText}>Tiếp tục đặt vé</Text></Pressable>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  shell: { flex: 1 },
  page: { width: '100%', alignSelf: 'center', paddingTop: 8, paddingBottom: 20 },
  topBar: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  iconButton: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E3EBF0' },
  iconPlaceholder: { width: 40 },
  backGlyph: { color: '#18334A', fontSize: 28, lineHeight: 31, marginTop: -3 },
  topTitle: { color: '#18334A', fontSize: 13, fontWeight: '900' },
  hero: { minHeight: 126, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DDF3FB', borderRadius: 20 },
  heroGlyph: { color: '#008FD3', fontSize: 42, transform: [{ rotate: '-10deg' }] },
  heroCaption: { color: '#4C7D96', fontSize: 9, fontWeight: '800', marginTop: 6 },
  heading: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14, marginTop: 10 },
  eyebrow: { color: '#008FD3', fontSize: 8, letterSpacing: 0.8, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 18, fontWeight: '900', marginTop: 5 },
  subtitle: { color: '#8393A1', fontSize: 9, marginTop: 4 },
  routeCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 16, padding: 13, marginTop: 10 },
  routeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  routeLabel: { color: '#008FD3', fontSize: 8, letterSpacing: 0.5, fontWeight: '900' },
  date: { color: '#718595', fontSize: 9, fontWeight: '800' },
  route: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 13 },
  time: { color: '#18334A', fontSize: 17, fontWeight: '900' },
  airport: { color: '#526D7F', fontSize: 8, marginTop: 4 },
  code: { color: '#97A5AE', fontSize: 8, fontWeight: '800', marginTop: 2 },
  destination: { alignItems: 'flex-end' },
  path: { flex: 1, alignItems: 'center', paddingHorizontal: 10 },
  pathMeta: { color: '#8797A3', fontSize: 7 },
  line: { width: '100%', height: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#BCD4E0', marginVertical: 5 },
  plane: { color: '#008FD3', fontSize: 13, backgroundColor: '#FFFFFF', paddingHorizontal: 4 },
  airline: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: '#EDF1F4', marginTop: 12, paddingTop: 10 },
  airlineMark: { width: 29, height: 29, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  airlineMarkText: { color: '#FFFFFF', fontSize: 8, fontWeight: '900' },
  airlineName: { color: '#314F63', fontSize: 9, fontWeight: '900' },
  flightNo: { color: '#8D9CA6', fontSize: 7, marginTop: 3 },
  section: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 16, padding: 14, marginTop: 10 },
  sectionTitle: { color: '#18334A', fontSize: 12, fontWeight: '900', marginBottom: 7 },
  infoRow: { minHeight: 34, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#EDF1F4' },
  infoLabel: { color: '#7A8F9D', fontSize: 8 },
  infoValue: { color: '#314F63', fontSize: 8, fontWeight: '800' },
  note: { backgroundColor: '#EAF6FC', borderRadius: 13, padding: 12, marginTop: 10 },
  noteTitle: { color: '#275E79', fontSize: 9, fontWeight: '900' },
  noteText: { color: '#67899B', fontSize: 8, lineHeight: 13, marginTop: 5 },
  state: { minHeight: 190, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderRadius: 17, padding: 18, gap: 8 },
  stateText: { color: '#8193A3', fontSize: 9, lineHeight: 14, textAlign: 'center' },
  errorTitle: { color: '#18334A', fontSize: 12, fontWeight: '900' },
  backAction: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9, backgroundColor: '#EAF6FC', marginTop: 4 },
  backActionText: { color: '#008FD3', fontSize: 8, fontWeight: '900' },
  bottomBar: { minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E6EDF2', paddingHorizontal: 18, paddingVertical: 10 },
  totalCopy: { flex: 1 },
  muted: { color: '#91A0AA', fontSize: 7, fontWeight: '900' },
  total: { color: '#E26C35', fontSize: 14, fontWeight: '900', marginTop: 3 },
  primaryButton: { minHeight: 45, alignItems: 'center', justifyContent: 'center', backgroundColor: '#008FD3', borderRadius: 13, paddingHorizontal: 17 },
  primaryText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
});
