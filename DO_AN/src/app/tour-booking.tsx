import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppSession } from '@/lib/auth';
import { createTourBooking } from '@/lib/tour-bookings-api';
import { formatTravelDate } from '@/lib/travel-data';
import { getTour, type Tour } from '@/lib/tours-api';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

const BLUE = '#008FD3';
const INK = '#18334A';
const formatPrice = (price: number) => `${new Intl.NumberFormat('vi-VN').format(price)} ₫`;

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDays(value: string, count: number) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + count);
  return localDate(date);
}

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export default function TourBookingScreen() {
  const responsive = useResponsiveLayout();
  const session = useAppSession();
  const params = useLocalSearchParams<{ id?: string }>();
  const tourId = typeof params.id === 'string' ? params.id : '';
  const [loadedTour, setLoadedTour] = useState<{ id: string; tour: Tour | null; error: string } | null>(null);
  const [travelDate, setTravelDate] = useState(localDate(new Date()));
  const [guestCount, setGuestCount] = useState(1);
  const [guestCountInput, setGuestCountInput] = useState('1');
  const [contactName, setContactName] = useState(() => session?.user.name || '');
  const [contactEmail, setContactEmail] = useState(() => session?.user.email || '');
  const [contactPhone, setContactPhone] = useState(() => session?.user.phone || '');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingCode, setBookingCode] = useState('');
  const loading = !loadedTour || loadedTour.id !== tourId;
  const tour = loadedTour?.id === tourId ? loadedTour.tour : null;
  const loadError = loadedTour?.id === tourId ? loadedTour.error : '';

  const updateGuestCount = (value: number) => {
    const next = Math.max(1, Math.min(10000, value));
    setGuestCount(next);
    setGuestCountInput(String(next));
  };

  const normalizeGuestCountInput = () => {
    const parsed = Number(guestCountInput);
    updateGuestCount(Number.isInteger(parsed) ? parsed : guestCount);
  };

  useEffect(() => {
    let active = true;
    void getTour(tourId).then((result) => {
      if (active) setLoadedTour({ id: tourId, tour: result, error: '' });
    }).catch((error: unknown) => {
      if (active) setLoadedTour({ id: tourId, tour: null, error: error instanceof Error ? error.message : 'Không thể tải thông tin tour.' });
    });
    return () => { active = false; };
  }, [tourId]);

  const submitBooking = async () => {
    if (!tour || submitting || bookingCode) return;
    if (!session) {
      setNotice('Đăng nhập để gửi yêu cầu và theo dõi trạng thái duyệt tour.');
      return;
    }
    if (!isCalendarDate(travelDate) || travelDate < localDate(new Date())) {
      setNotice('Ngày khởi hành không hợp lệ hoặc đã qua.');
      return;
    }
    if (contactName.trim().length < 2 || contactName.trim().length > 80) {
      setNotice('Họ tên cần có từ 2 đến 80 ký tự.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim()) || contactEmail.trim().length > 160) {
      setNotice('Nhập email liên hệ hợp lệ.');
      return;
    }
    if (!/^0\d{9}$/.test(contactPhone.trim())) {
      setNotice('Số điện thoại cần có 10 chữ số và bắt đầu bằng 0.');
      return;
    }

    setSubmitting(true);
    setNotice('');
    try {
      const booking = await createTourBooking({
        tourId: tour.id,
        travelDate,
        guestCount,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
      });
      setBookingCode(booking.bookingCode);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể gửi yêu cầu đặt tour.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 760 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={styles.back}>‹  Quay lại tour</Text></Pressable>
          {loading ? (
            <View style={styles.state}><ActivityIndicator color={BLUE} /><Text style={styles.muted}>Đang tải thông tin tour…</Text></View>
          ) : !tour ? (
            <View style={styles.state}><Text style={styles.title}>Không mở được tour</Text><Text style={styles.muted}>{loadError || 'Không tìm thấy tour này.'}</Text><Pressable onPress={() => router.replace('/tours')} style={styles.primaryButton}><Text style={styles.primaryText}>Về danh sách tour</Text></Pressable></View>
          ) : bookingCode ? (
            <View style={styles.successCard}>
              <Text style={styles.successIcon}>✓</Text>
              <Text style={styles.eyebrow}>HUYCO TRAVEL · YÊU CẦU TOUR</Text>
              <Text style={styles.title}>Đã gửi yêu cầu</Text>
              <Text style={styles.muted}>Đơn {bookingCode} đang chờ admin duyệt. Chưa có thanh toán hoặc xác nhận chỗ thật.</Text>
              <Pressable onPress={() => router.replace('/tour-bookings')} style={styles.primaryButton}><Text style={styles.primaryText}>Xem đơn tour</Text></Pressable>
              <Pressable onPress={() => router.replace('/tours')} style={styles.secondaryButton}><Text style={styles.secondaryText}>Tiếp tục khám phá</Text></Pressable>
            </View>
          ) : (
            <>
              <Text style={styles.eyebrow}>HUYCO TRAVEL · ĐẶT TOUR DEMO</Text>
              <Text style={styles.title}>Thông tin đặt tour</Text>
              <Text style={styles.subtitle}>Yêu cầu sẽ được gửi tới admin để xác nhận.</Text>
              <View style={styles.tourCard}>
                <Text style={styles.tourName}>{tour.name}</Text>
                <Text style={styles.muted}>⌖  {tour.location}</Text>
                <Text style={styles.price}>{formatPrice(tour.price)} <Text style={styles.perGuest}>/ khách</Text></Text>
              </View>

              {!session ? (
                <View style={styles.loginCard}>
                  <Text style={styles.sectionTitle}>Đăng nhập để đặt tour</Text>
                  <Text style={styles.muted}>Đăng nhập để lưu yêu cầu vào tài khoản và xem trạng thái admin duyệt.</Text>
                  <Pressable onPress={() => router.push('/profile')} style={styles.primaryButton}><Text style={styles.primaryText}>Đăng nhập tài khoản</Text></Pressable>
                </View>
              ) : (
                <>
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Ngày khởi hành và số khách</Text>
                    <View style={styles.row}>
                      <View><Text style={styles.label}>NGÀY DỰ KIẾN</Text><Text style={styles.dateValue}>{formatTravelDate(travelDate)}</Text></View>
                      <View style={styles.stepper}>
                        <Pressable onPress={() => setTravelDate((value) => value > localDate(new Date()) ? addDays(value, -1) : value)} style={styles.stepButton} accessibilityRole="button" accessibilityLabel="Ngày trước"><Text style={styles.stepText}>−</Text></Pressable>
                        <Pressable onPress={() => setTravelDate((value) => addDays(value, 1))} style={styles.stepButton} accessibilityRole="button" accessibilityLabel="Ngày sau"><Text style={styles.stepText}>+</Text></Pressable>
                      </View>
                    </View>
                    <View style={styles.row}>
                      <View><Text style={styles.label}>SỐ KHÁCH</Text><Text style={styles.muted}>Tối đa 10.000 khách</Text></View>
                      <View style={styles.stepper}>
                        <Pressable disabled={guestCount <= 1} onPress={() => updateGuestCount(guestCount - 1)} style={[styles.stepButton, guestCount <= 1 && styles.disabled]} accessibilityRole="button" accessibilityLabel="Giảm số khách"><Text style={styles.stepText}>−</Text></Pressable>
                        <TextInput
                          value={guestCountInput}
                          onChangeText={(value) => {
                            const digits = value.replace(/\D/g, '').slice(0, 5);
                            const parsed = Number(digits);
                            if (digits && parsed > 10000) {
                              updateGuestCount(10000);
                              return;
                            }
                            setGuestCountInput(digits);
                            if (digits && parsed >= 1) setGuestCount(parsed);
                          }}
                          onBlur={normalizeGuestCountInput}
                          keyboardType="number-pad"
                          maxLength={5}
                          selectTextOnFocus
                          style={styles.guestCountInput}
                          accessibilityLabel="Số khách, từ 1 đến 10.000"
                        />
                        <Pressable disabled={guestCount >= 10000} onPress={() => updateGuestCount(guestCount + 1)} style={[styles.stepButton, guestCount >= 10000 && styles.disabled]} accessibilityRole="button" accessibilityLabel="Tăng số khách"><Text style={styles.stepText}>+</Text></Pressable>
                      </View>
                    </View>
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Thông tin liên hệ</Text>
                    <Text style={styles.label}>HỌ VÀ TÊN</Text>
                    <TextInput value={contactName} onChangeText={setContactName} autoCapitalize="words" placeholder="Tên người liên hệ" style={styles.input} />
                    <Text style={styles.label}>EMAIL</Text>
                    <TextInput value={contactEmail} onChangeText={setContactEmail} autoCapitalize="none" keyboardType="email-address" placeholder="ban@email.com" style={styles.input} />
                    <Text style={styles.label}>SỐ ĐIỆN THOẠI</Text>
                    <TextInput value={contactPhone} onChangeText={setContactPhone} keyboardType="phone-pad" placeholder="0912345678" style={styles.input} />
                  </View>

                  <View style={styles.totalRow}><Text style={styles.totalLabel}>TỔNG THAM KHẢO · {guestCount} KHÁCH</Text><Text style={styles.total}>{formatPrice(tour.price * guestCount)}</Text></View>
                  {notice ? <Text style={styles.error}>{notice}</Text> : null}
                  <Pressable disabled={submitting} onPress={() => { void submitBooking(); }} style={[styles.primaryButton, submitting && styles.disabled]} accessibilityRole="button">
                    <Text style={styles.primaryText}>{submitting ? 'Đang gửi…' : 'Gửi yêu cầu đặt tour'}</Text>
                  </Pressable>
                  <Text style={styles.disclaimer}>Đặt tour demo, chưa thu tiền. Đơn cần admin duyệt trước khi được xác nhận.</Text>
                </>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 12, paddingBottom: 36 },
  back: { color: BLUE, fontSize: 12, fontWeight: '800', paddingVertical: 8, marginBottom: 15 },
  eyebrow: { color: BLUE, fontSize: 8, letterSpacing: 1, fontWeight: '900' },
  title: { color: INK, fontSize: 22, fontWeight: '900', marginTop: 6 },
  subtitle: { color: '#8193A3', fontSize: 11, marginTop: 5 },
  tourCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 16, padding: 14, marginTop: 14 },
  tourName: { color: INK, fontSize: 15, fontWeight: '900', marginBottom: 6 },
  price: { color: '#E26C35', fontSize: 15, fontWeight: '900', marginTop: 7 },
  perGuest: { color: '#91A0AA', fontSize: 9, fontWeight: '700' },
  section: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 16, padding: 14, marginTop: 11 },
  sectionTitle: { color: INK, fontSize: 12, fontWeight: '900', marginBottom: 10 },
  row: { minHeight: 55, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#EDF1F4' },
  label: { color: '#526B7D', fontSize: 8, letterSpacing: 0.6, fontWeight: '900', marginTop: 8, marginBottom: 5 },
  dateValue: { color: INK, fontSize: 12, fontWeight: '900', marginTop: 4 },
  muted: { color: '#8193A3', fontSize: 10, lineHeight: 16, marginTop: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  stepButton: { width: 31, height: 31, borderRadius: 9, backgroundColor: '#EAF7FC', alignItems: 'center', justifyContent: 'center' },
  stepText: { color: BLUE, fontSize: 17, fontWeight: '900' },
  guestCountInput: { width: 66, height: 34, borderWidth: 1, borderColor: '#DCE7EE', borderRadius: 9, color: INK, textAlign: 'center', fontSize: 12, fontWeight: '900', paddingHorizontal: 3, paddingVertical: 0 },
  input: { minHeight: 42, borderWidth: 1, borderColor: '#E2EAF0', borderRadius: 10, paddingHorizontal: 10, color: INK, fontSize: 11, marginBottom: 4 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingVertical: 12 },
  totalLabel: { color: '#718595', fontSize: 8, fontWeight: '900' },
  total: { color: '#E26C35', fontSize: 15, fontWeight: '900' },
  primaryButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE, borderRadius: 12, paddingHorizontal: 14, marginTop: 12 },
  primaryText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  secondaryButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#CFE7F2', borderRadius: 12, paddingHorizontal: 14, marginTop: 8 },
  secondaryText: { color: BLUE, fontSize: 10, fontWeight: '900' },
  disclaimer: { color: '#8193A3', fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 9 },
  error: { color: '#A33F37', backgroundColor: '#FFF0EE', borderRadius: 10, padding: 10, fontSize: 10, lineHeight: 15, marginTop: 9 },
  disabled: { opacity: 0.6 },
  loginCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 16, padding: 14, marginTop: 12 },
  state: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, marginTop: 10 },
  successCard: { alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 18, padding: 22, marginTop: 10 },
  successIcon: { color: '#27835C', backgroundColor: '#E8F7EF', width: 48, height: 48, textAlign: 'center', textAlignVertical: 'center', borderRadius: 16, overflow: 'hidden', fontSize: 26, fontWeight: '900', marginBottom: 14 },
});
