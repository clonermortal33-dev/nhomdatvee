import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

import { useAppSession } from '@/lib/auth';
import { createAccountBooking } from '@/lib/bookings-api';
import { validateVoucher, type VoucherQuote } from '@/lib/admin-api';
import { cleanVietnamesePhoneInput, isVietnamesePhoneNumber } from '@/lib/phone';
import { createBooking, flightForId, formatTravelDate, formatVnd, type Flight } from '@/lib/travel-data';
import { getFlight } from '@/lib/flights-api';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { BankTransferQr } from '@/components/bank-transfer-qr';

function param(value: string | string[] | undefined, fallback = '') {
  return Array.isArray(value) ? value[0] || fallback : value || fallback;
}

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function FlightSummary({ flight, date, label }: { flight: Flight; date: string; label: string }) {
  return (
    <View style={styles.tripCard}>
      <View style={styles.tripHeader}><Text style={styles.tripLabel}>{label}</Text><Text style={styles.tripDate}>{formatTravelDate(date)}</Text></View>
      <View style={styles.tripRoute}>
        <View><Text style={styles.tripTime}>{flight.departure}</Text><Text style={styles.tripCode}>{flight.fromCode}</Text></View>
        <View style={styles.tripPath}><Text style={styles.tripDuration}>{flight.duration}</Text><View style={styles.tripLine}><Text style={styles.tripPlane}>✈</Text></View><Text style={styles.tripStop}>{flight.stops}</Text></View>
        <View style={styles.tripDestination}><Text style={styles.tripTime}>{flight.arrival}</Text><Text style={styles.tripCode}>{flight.toCode}</Text></View>
      </View>
      <Text style={styles.tripAirline}>{flight.airline} · {flight.airlineCode} {flight.id.slice(-3).toUpperCase()}</Text>
    </View>
  );
}

export default function CheckoutScreen() {
  const responsive = useResponsiveLayout();
  const session = useAppSession();
  const params = useLocalSearchParams<{ flightId?: string; returnFlightId?: string; travelDate?: string; returnDate?: string; passengers?: string; cabin?: string }>();
  const flightId = param(params.flightId);
  const returnFlightId = param(params.returnFlightId);
  const [apiFlights, setApiFlights] = useState<Flight[]>([]);
  const [flightLookupResult, setFlightLookupResult] = useState<{ key: string; error?: string } | null>(null);
  const flightLookupKey = `${flightId}|${returnFlightId}`;
  const flightIds = [flightId, returnFlightId].filter(Boolean);
  const flightLookupDone = flightIds.length === 0 || flightLookupResult?.key === flightLookupKey;
  const flightLookupError = flightLookupResult?.key === flightLookupKey ? flightLookupResult.error || '' : '';
  const flight = apiFlights.find((item) => item.id === flightId) || flightForId(flightId);
  const returnFlight = returnFlightId ? apiFlights.find((item) => item.id === returnFlightId) || flightForId(returnFlightId) : undefined;
  const travelDate = param(params.travelDate, localDate(new Date()));
  const returnDate = param(params.returnDate);
  const passengerCount = Math.max(1, Math.min(9, Number(param(params.passengers, '1')) || 1));
  const cabin = param(params.cabin) === 'Thương gia' ? 'Thương gia' : 'Phổ thông';
  const [passengerNames, setPassengerNames] = useState<string[]>(() => Array.from({ length: passengerCount }, () => ''));
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'transfer'>('transfer');
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherQuote | null>(null);
  const [voucherNotice, setVoucherNotice] = useState('');
  const [applyingVoucher, setApplyingVoucher] = useState(false);
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const idsToLoad = [flightId, returnFlightId].filter(Boolean);
    if (!idsToLoad.length) return () => { active = false; };
    void Promise.all(idsToLoad.map((id) => getFlight(id))).then((loadedFlights) => {
      if (active) {
        setApiFlights((current) => [...current.filter((item) => !loadedFlights.some((loaded) => loaded.id === item.id)), ...loadedFlights]);
        setFlightLookupResult({ key: flightLookupKey });
      }
    }).catch((error: unknown) => {
      if (active) setFlightLookupResult({ key: flightLookupKey, error: error instanceof Error ? error.message : 'Không thể tải thông tin chuyến bay.' });
    });
    return () => { active = false; };
  }, [flightId, returnFlightId, flightLookupKey]);

  const ticketTotal = useMemo(() => {
    if (!flight) return 0;
    const classFactor = cabin === 'Thương gia' ? 1.8 : 1;
    return Math.round((flight.priceVnd + (returnFlight?.priceVnd || 0)) * passengerCount * classFactor);
  }, [flight, returnFlight, passengerCount, cabin]);
  const serviceFee = passengerCount * 25_000;
  const baseTotal = ticketTotal + serviceFee;
  const discountVnd = appliedVoucher?.discountVnd || 0;
  const total = baseTotal - discountVnd;

  if (!flightLookupDone) {
    return <SafeAreaView style={styles.safe}><View style={styles.invalid}><ActivityIndicator color="#008FD3" /><Text style={styles.link}>Đang tải thông tin chuyến bay…</Text></View></SafeAreaView>;
  }

  if (flightLookupError || !flight || (returnFlightId && !returnFlight)) {
    return <SafeAreaView style={styles.safe}><View style={styles.invalid}><Text style={styles.invalidTitle}>{flightLookupError ? 'Không tải được chuyến bay' : 'Không tìm thấy chuyến bay'}</Text>{flightLookupError ? <Text style={styles.link}>{flightLookupError}</Text> : null}<Pressable onPress={() => router.replace('/home')}><Text style={styles.link}>Quay về tìm vé</Text></Pressable></View></SafeAreaView>;
  }

  const updatePassengerName = (index: number, value: string) => {
    setPassengerNames((current) => current.map((name, nameIndex) => nameIndex === index ? value : name));
  };

  const applyVoucher = async () => {
    if (applyingVoucher) return;
    if (!session) {
      setVoucherNotice('Đăng nhập tài khoản để sử dụng voucher. Vé không voucher vẫn có thể lưu trên thiết bị.');
      return;
    }
    if (!voucherCode.trim()) {
      setVoucherNotice('Nhập mã voucher trước khi áp dụng.');
      return;
    }
    setApplyingVoucher(true);
    setVoucherNotice('');
    setAppliedVoucher(null);
    try {
      const quote = await validateVoucher(voucherCode.trim(), baseTotal);
      setVoucherCode(quote.code);
      setAppliedVoucher(quote);
      setVoucherNotice(`Áp dụng thành công, giảm ${formatVnd(quote.discountVnd)}.`);
    } catch (error) {
      setVoucherNotice(error instanceof Error ? error.message : 'Không thể kiểm tra voucher.');
    } finally {
      setApplyingVoucher(false);
    }
  };

  const submitBooking = async () => {
    if (submitting) return;
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (passengerNames.some((name) => name.trim().length < 2 || name.trim().length > 100)) { setNotice('Tên mỗi hành khách cần có từ 2 đến 100 ký tự.'); return; }
    if (!validEmail || email.trim().length > 160) { setNotice('Nhập email hợp lệ, tối đa 160 ký tự.'); return; }
    if (!isVietnamesePhoneNumber(phone)) { setNotice('Số điện thoại cần có 10 chữ số và bắt đầu bằng 0, ví dụ 0937881148.'); return; }
    const today = localDate(new Date());
    if (!isCalendarDate(travelDate) || travelDate < today) { setNotice('Ngày khởi hành không hợp lệ hoặc đã qua.'); return; }
    if (returnFlight && (!isCalendarDate(returnDate) || returnDate < travelDate)) { setNotice('Ngày về cần hợp lệ và không trước ngày khởi hành.'); return; }
    if (returnFlight && (returnFlight.fromCode !== flight.toCode || returnFlight.toCode !== flight.fromCode)) { setNotice('Chuyến bay về không khớp với hành trình chiều đi.'); return; }
    setSubmitting(true);
    setNotice('');
    try {
      const names = passengerNames.map((name) => name.trim());
      let bookingId: string;
      if (session) {
        const booking = await createAccountBooking({
          flightId: flight.id,
          returnFlightId: returnFlight?.id || '',
          travelDate,
          returnDate: returnFlight ? returnDate : '',
          passengerCount,
          cabin,
          passengerNames: names,
          passengerEmail: email.trim(),
          passengerPhone: phone.trim(),
          paymentMethod,
          voucherCode: appliedVoucher?.code || '',
        });
        bookingId = booking.id;
      } else {
        const booking = await createBooking({
          flight,
          returnFlight,
          travelDate,
          returnDate: returnFlight ? returnDate : undefined,
          passengerCount,
          cabin,
          passengerNames: names,
          passengerEmail: email.trim(),
          passengerPhone: phone.trim(),
          totalVnd: total,
          baseTotalVnd: baseTotal,
          discountVnd,
          voucherCode: appliedVoucher?.code || '',
          paymentMethod,
        });
        bookingId = booking.id;
      }
      router.replace({ pathname: '/confirmation', params: { bookingId, paymentMethod } });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể lưu đặt chỗ. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1080 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.headerRow}>
            <Pressable onPress={() => router.back()} style={styles.backButton}><Text style={styles.backGlyph}>‹</Text></Pressable>
            <View style={styles.headerCopy}><Text style={styles.headerTitle}>Thông tin đặt vé</Text><Text style={styles.headerSubtitle}>Kiểm tra hành trình và hành khách</Text></View>
            <View style={styles.secureBadge}><Text style={styles.secureText}>●  AN TOÀN</Text></View>
          </View>

          <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Hành trình</Text><Text style={styles.changeTag}>{passengerCount} khách · {cabin}</Text></View>
          <FlightSummary flight={flight} date={travelDate} label="CHIỀU ĐI" />
          {returnFlight && <FlightSummary flight={returnFlight} date={returnDate} label="CHIỀU VỀ" />}

          <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Thông tin hành khách</Text><Text style={styles.requiredHint}>* Bắt buộc</Text></View>
          {passengerNames.map((name, index) => (
            <View key={index} style={styles.passengerCard}>
              <View style={styles.passengerHeading}><View style={styles.personIcon}><Text style={styles.personGlyph}>♙</Text></View><View><Text style={styles.passengerTitle}>Hành khách {index + 1}</Text><Text style={styles.passengerType}>Người lớn</Text></View></View>
              <Text style={styles.inputLabel}>HỌ VÀ TÊN <Text style={styles.asterisk}>*</Text></Text>
              <TextInput value={name} onChangeText={(value) => updatePassengerName(index, value)} autoCapitalize="words" placeholder="Như trên CCCD hoặc hộ chiếu" placeholderTextColor="#9AA9B5" style={styles.input} />
              <Text style={styles.inputHelp}>Nhập họ tên không dấu nếu giấy tờ không có dấu.</Text>
            </View>
          ))}

          <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Thông tin liên hệ</Text></View>
          <View style={styles.contactCard}>
            <Text style={styles.inputLabel}>EMAIL NHẬN VÉ <Text style={styles.asterisk}>*</Text></Text>
            <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="ban@email.com" placeholderTextColor="#9AA9B5" style={styles.input} />
            <Text style={styles.inputLabel}>SỐ ĐIỆN THOẠI <Text style={styles.asterisk}>*</Text></Text>
            <TextInput value={phone} onChangeText={(value) => setPhone(cleanVietnamesePhoneInput(value))} keyboardType="phone-pad" maxLength={10} placeholder="0937881148" placeholderTextColor="#9AA9B5" style={styles.input} />
            <Text style={styles.inputHelp}>Chi tiết chuyến bay sẽ hiển thị trong mục Vé của tôi ở bản demo.</Text>
          </View>

          <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Phương thức thanh toán</Text></View>
          <View style={styles.paymentCard}>
            {([
              ['card', 'Thẻ ngân hàng / ví điện tử', 'Lựa chọn minh họa, không thu tiền thật', '▣'],
              ['transfer', 'Chuyển khoản Techcombank', 'Hiển thị mã QR cho tổng tiền vé', '⇢'],
            ] as const).map(([key, title, caption, icon]) => (
              <Pressable key={key} onPress={() => setPaymentMethod(key)} style={styles.paymentOption}>
                <View style={styles.paymentIcon}><Text style={styles.paymentGlyph}>{icon}</Text></View>
                <View style={styles.paymentCopy}><Text style={styles.paymentTitle}>{title}</Text><Text style={styles.paymentCaption}>{caption}</Text></View>
                <View style={[styles.radio, paymentMethod === key && styles.radioActive]}>{paymentMethod === key ? <View style={styles.radioDot} /> : null}</View>
              </Pressable>
            ))}
          </View>

          {paymentMethod === 'transfer' ? <BankTransferQr amount={total} /> : null}

          <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Mã ưu đãi</Text><Text style={styles.requiredHint}>Tùy chọn</Text></View>
          <View style={styles.voucherCard}>
            <View style={styles.voucherRow}>
              <TextInput
                value={voucherCode}
                onChangeText={(value) => { setVoucherCode(value.toUpperCase()); setAppliedVoucher(null); setVoucherNotice(''); }}
                autoCapitalize="characters"
                placeholder="Nhập mã voucher"
                placeholderTextColor="#9AA9B5"
                style={styles.voucherInput}
                maxLength={24}
                accessibilityLabel="Mã voucher"
              />
              <Pressable disabled={applyingVoucher} onPress={() => { void applyVoucher(); }} style={[styles.voucherButton, applyingVoucher && styles.disabled]} accessibilityRole="button">
                {applyingVoucher ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.voucherButtonText}>Áp dụng</Text>}
              </Pressable>
            </View>
            {voucherNotice ? <Text style={[styles.voucherNotice, appliedVoucher && styles.voucherSuccess]}>{voucherNotice}</Text> : null}
          </View>

          <View style={styles.priceCard}>
            <Text style={styles.priceTitle}>Chi tiết giá</Text>
            <View style={styles.priceRow}><Text style={styles.priceLabel}>Vé máy bay{cabin === 'Thương gia' ? ' · Thương gia' : ''} · {passengerCount} khách</Text><Text style={styles.priceValue}>{formatVnd(ticketTotal)}</Text></View>
            <View style={styles.priceRow}><Text style={styles.priceLabel}>Thuế và phí dịch vụ</Text><Text style={styles.priceValue}>{formatVnd(serviceFee)}</Text></View>
            {appliedVoucher ? <View style={styles.priceRow}><Text style={styles.discountLabel}>Voucher · {appliedVoucher.code}</Text><Text style={styles.discountValue}>− {formatVnd(discountVnd)}</Text></View> : null}
            <View style={styles.priceDivider} />
            <View style={styles.priceRow}><Text style={styles.totalLabel}>Tổng cộng</Text><Text style={styles.totalValue}>{formatVnd(total)}</Text></View>
          </View>

          <View style={styles.demoNotice}><Text style={styles.demoNoticeIcon}>ⓘ</Text><Text style={styles.demoNoticeText}>Đây là luồng đặt vé minh họa. Không kết nối hãng bay và không thu tiền thật.</Text></View>
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          <Pressable disabled={submitting} onPress={submitBooking} style={({ pressed }) => [styles.confirmButton, pressed && styles.pressed, submitting && styles.disabled]}>
            <Text style={styles.confirmButtonText}>{submitting ? 'Đang xác nhận…' : `Xác nhận đặt vé · ${formatVnd(total)}`}</Text>
          </Pressable>
          <Text style={styles.terms}>Khi tiếp tục, bạn xác nhận thông tin hành khách đã chính xác.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 8, paddingBottom: 40 },
  headerRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 13 },
  backButton: { width: 39, height: 39, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6EDF3', alignItems: 'center', justifyContent: 'center' },
  backGlyph: { color: '#19374D', fontSize: 30, lineHeight: 32, marginTop: -3 },
  headerCopy: { flex: 1 },
  headerTitle: { color: '#18334A', fontSize: 16, fontWeight: '900' },
  headerSubtitle: { color: '#8696A4', fontSize: 10, marginTop: 4 },
  secureBadge: { backgroundColor: '#E8F7EF', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6 },
  secureText: { color: '#20885B', fontSize: 7, fontWeight: '900', letterSpacing: 0.4 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 15, marginBottom: 9 },
  sectionTitle: { color: '#18334A', fontSize: 14, fontWeight: '900' },
  changeTag: { color: '#688091', fontSize: 9, fontWeight: '800' },
  requiredHint: { color: '#91A0AB', fontSize: 9 },
  tripCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EBF1', borderRadius: 15, padding: 13, marginBottom: 8 },
  tripHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tripLabel: { color: '#0085C4', fontSize: 8, letterSpacing: 0.8, fontWeight: '900' },
  tripDate: { color: '#718595', fontSize: 9, fontWeight: '800' },
  tripRoute: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
  tripTime: { color: '#18334A', fontSize: 18, fontWeight: '900' },
  tripCode: { color: '#8595A2', fontSize: 9, fontWeight: '800', marginTop: 3 },
  tripPath: { flex: 1, alignItems: 'center', paddingHorizontal: 10 },
  tripDuration: { color: '#8192A0', fontSize: 8, marginBottom: 4 },
  tripLine: { width: '100%', height: 1, backgroundColor: '#C3D8E4', alignItems: 'center', justifyContent: 'center' },
  tripPlane: { color: '#008FD3', fontSize: 12, backgroundColor: '#FFFFFF', paddingHorizontal: 4 },
  tripStop: { color: '#27835C', fontSize: 8, marginTop: 4 },
  tripDestination: { alignItems: 'flex-end' },
  tripAirline: { color: '#7890A0', fontSize: 9, borderTopWidth: 1, borderTopColor: '#EDF2F5', paddingTop: 9 },
  passengerCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EBF1', borderRadius: 15, padding: 13, marginBottom: 8 },
  passengerHeading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14 },
  personIcon: { width: 33, height: 33, borderRadius: 12, backgroundColor: '#EAF7FC', alignItems: 'center', justifyContent: 'center' },
  personGlyph: { color: '#008FD3', fontSize: 17 },
  passengerTitle: { color: '#18334A', fontSize: 11, fontWeight: '900' },
  passengerType: { color: '#8494A1', fontSize: 8, marginTop: 2 },
  inputLabel: { color: '#718595', fontSize: 8, letterSpacing: 0.5, fontWeight: '900', marginBottom: 6 },
  asterisk: { color: '#E87557' },
  input: { minHeight: 43, borderWidth: 1, borderColor: '#DEE7ED', borderRadius: 11, backgroundColor: '#FBFDFE', paddingHorizontal: 12, color: '#18334A', fontSize: 11, marginBottom: 6 },
  inputHelp: { color: '#91A0AA', fontSize: 8, lineHeight: 13, marginTop: 3 },
  contactCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EBF1', borderRadius: 15, padding: 13 },
  paymentCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EBF1', borderRadius: 15, paddingHorizontal: 12 },
  paymentOption: { flexDirection: 'row', alignItems: 'center', minHeight: 65, gap: 9 },
  paymentCopy: { flex: 1 },
  paymentIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: '#F0F7FA', alignItems: 'center', justifyContent: 'center' },
  paymentGlyph: { color: '#168ABF', fontSize: 17, fontWeight: '800' },
  paymentTitle: { color: '#25445A', fontSize: 10, fontWeight: '900' },
  paymentCaption: { color: '#8C9BA6', fontSize: 8, marginTop: 4 },
  radio: { width: 17, height: 17, borderRadius: 9, borderWidth: 1, borderColor: '#B8C7D0', alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: '#008FD3' },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#008FD3' },
  priceCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EBF1', borderRadius: 15, padding: 13, marginTop: 13 },
  voucherCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EBF1', borderRadius: 14, padding: 11 },
  voucherRow: { flexDirection: 'row', gap: 8 },
  voucherInput: { flex: 1, minHeight: 40, borderWidth: 1, borderColor: '#DEE7ED', borderRadius: 10, backgroundColor: '#FBFDFE', paddingHorizontal: 10, color: '#18334A', fontSize: 10 },
  voucherButton: { minWidth: 86, minHeight: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#008FD3', borderRadius: 10, paddingHorizontal: 10 },
  voucherButtonText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  voucherNotice: { color: '#B6443C', fontSize: 8, lineHeight: 13, marginTop: 7 },
  voucherSuccess: { color: '#27835C' },
  priceTitle: { color: '#18334A', fontSize: 12, fontWeight: '900', marginBottom: 11 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 9 },
  priceLabel: { color: '#788D9B', fontSize: 9, flex: 1 },
  priceValue: { color: '#405B6F', fontSize: 9, fontWeight: '800' },
  discountLabel: { color: '#27835C', fontSize: 9, flex: 1, fontWeight: '700' },
  discountValue: { color: '#27835C', fontSize: 9, fontWeight: '900' },
  priceDivider: { height: 1, backgroundColor: '#E8EEF2', marginVertical: 2 },
  totalLabel: { color: '#18334A', fontSize: 11, fontWeight: '900' },
  totalValue: { color: '#E26C35', fontSize: 14, fontWeight: '900' },
  demoNotice: { flexDirection: 'row', gap: 8, marginTop: 12, paddingHorizontal: 2 },
  demoNoticeIcon: { color: '#668EA1', fontSize: 11 },
  demoNoticeText: { color: '#7A919F', fontSize: 8, lineHeight: 13, flex: 1 },
  notice: { color: '#B6443C', backgroundColor: '#FFF0EE', borderRadius: 10, padding: 10, marginTop: 10, fontSize: 10, lineHeight: 16 },
  confirmButton: { minHeight: 49, backgroundColor: '#008FD3', borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginTop: 14 },
  confirmButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.65 },
  terms: { color: '#96A2AB', fontSize: 8, lineHeight: 13, textAlign: 'center', marginTop: 9 },
  invalid: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 11 },
  invalidTitle: { color: '#18334A', fontSize: 17, fontWeight: '900' },
  link: { color: '#008FD3', fontSize: 12, fontWeight: '800' },
});
