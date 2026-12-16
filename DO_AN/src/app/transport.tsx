import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { createLocalTravelBooking } from '@/lib/travel-extras';
import { type CatalogContentItem } from '@/lib/catalog-content-api';
import { useCatalogContent } from '@/lib/use-catalog-content';

const DEFAULT_RIDES: CatalogContentItem[] = [
  { id: 'transfer-4', type: 'transfer', name: 'Xe 4 chỗ', location: 'Xe đưa đón', detail: 'Tiết kiệm · 1–3 hành khách', priceVnd: 250000, emoji: '🚙', imageUrl: '', category: '', featured: false, active: true },
  { id: 'transfer-7', type: 'transfer', name: 'Xe 7 chỗ', location: 'Xe đưa đón', detail: 'Thoải mái · 4–6 hành khách', priceVnd: 380000, emoji: '🚐', imageUrl: '', category: '', featured: false, active: true },
  { id: 'transfer-lux', type: 'transfer', name: 'Xe cao cấp', location: 'Xe đưa đón', detail: 'Riêng tư · dịch vụ VIP', priceVnd: 680000, emoji: '🚘', imageUrl: '', category: '', featured: false, active: true },
];

export default function TransportScreen() {
  const responsive = useResponsiveLayout();
  const { items: managedItems, loading: contentLoading, error: contentError } = useCatalogContent();
  const [pickup, setPickup] = useState('Sân bay Nội Bài');
  const [dropoff, setDropoff] = useState('Khách sạn Hoàn Kiếm');
  const [selected, setSelected] = useState('transfer-4');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const rides = useMemo(() => contentLoading || contentError
    ? DEFAULT_RIDES
    : managedItems.filter((item) => item.type === 'transfer'), [contentLoading, contentError, managedItems]);
  const ride = rides.find((item) => item.id === selected) || rides[0];

  const bookRide = async () => {
    if (saving) return;
    if (!ride) {
      setNotice('Hiện chưa có lựa chọn xe đưa đón.');
      return;
    }
    if (!pickup.trim() || !dropoff.trim()) {
      setNotice('Nhập đầy đủ điểm đón và điểm đến.');
      return;
    }
    setSaving(true);
    setNotice('');
    try {
      await createLocalTravelBooking({
        type: 'transfer',
        title: ride.name,
        detail: `${pickup.trim()} → ${dropoff.trim()}`,
        priceVnd: ride.priceVnd,
      });
      setNotice('Đã lưu yêu cầu xe demo. Đây chưa phải xác nhận dịch vụ thật.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể lưu yêu cầu xe.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 820 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={styles.back}>‹  Trang chủ</Text></Pressable>
        <Text style={styles.eyebrow}>HUYCO TRAVEL · XE ĐƯA ĐÓN</Text>
        <Text style={styles.title}>Đi từ sân bay{'\n'}thật thuận tiện</Text>
        <Text style={styles.subtitle}>Chọn tuyến và loại xe, xem giá trước khi đặt.</Text>

        <View style={styles.routeCard}>
          <View style={styles.routeDotRow}><View style={[styles.routeDot, styles.pickupDot]} /><View style={styles.routeLine} /><View style={[styles.routeDot, styles.dropoffDot]} /></View>
          <View style={styles.routeFields}>
            <View style={styles.fieldBlock}><Text style={styles.fieldLabel}>ĐIỂM ĐÓN</Text><TextInput value={pickup} onChangeText={setPickup} style={styles.input} /></View>
            <View style={styles.fieldBlock}><Text style={styles.fieldLabel}>ĐIỂM ĐẾN</Text><TextInput value={dropoff} onChangeText={setDropoff} style={styles.input} /></View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Chọn loại xe</Text>
        {contentError ? <Text style={styles.notice}>{contentError}</Text> : null}
        {rides.length === 0 ? <Text style={styles.notice}>Hiện chưa có lựa chọn xe. Vui lòng liên hệ quản trị viên.</Text> : null}
        {rides.map((item) => (
          <Pressable key={item.id} onPress={() => setSelected(item.id)} style={[styles.rideCard, selected === item.id && styles.rideCardActive]}>
            <View style={styles.rideIcon}>{item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.rideImage} /> : <Text style={styles.rideEmoji}>{item.emoji}</Text>}</View>
            <View style={styles.rideCopy}><Text style={styles.rideName}>{item.name}</Text><Text style={styles.rideDetail}>{item.detail}</Text></View>
            <View style={styles.ridePrice}><Text style={styles.priceValue}>{new Intl.NumberFormat('vi-VN').format(item.priceVnd)} ₫</Text><View style={[styles.radio, selected === item.id && styles.radioActive]}>{selected === item.id ? <View style={styles.radioDot} /> : null}</View></View>
          </Pressable>
        ))}

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        <View style={styles.summary}>
          <View><Text style={styles.summaryLabel}>TỔNG GIÁ THAM KHẢO</Text><Text style={styles.summaryPrice}>{ride ? `${new Intl.NumberFormat('vi-VN').format(ride.priceVnd)} ₫` : 'Chưa có xe'}</Text></View>
          <Pressable disabled={saving || !ride} onPress={() => { void bookRide(); }} style={[styles.bookingButton, (saving || !ride) && styles.disabled]}><Text style={styles.bookingText}>{saving ? 'Đang lưu…' : 'Lưu yêu cầu xe'}</Text></Pressable>
        </View>
        <Pressable onPress={() => router.push('/bookings')} style={styles.viewBookings}><Text style={styles.viewBookingsText}>Xem yêu cầu tại mục Đặt chỗ ›</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 12, paddingBottom: 40 },
  back: { color: '#008FD3', fontSize: 10, fontWeight: '800', marginBottom: 13 },
  eyebrow: { color: '#008FD3', fontSize: 8, letterSpacing: 1, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 25, lineHeight: 31, fontWeight: '900', marginTop: 5 },
  subtitle: { color: '#8193A3', fontSize: 10, lineHeight: 15, marginTop: 6, marginBottom: 15 },
  routeCard: { minHeight: 154, flexDirection: 'row', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 17, padding: 13, marginBottom: 16 },
  routeDotRow: { width: 24, alignItems: 'center', paddingTop: 19 },
  routeDot: { width: 12, height: 12, borderRadius: 6 },
  pickupDot: { backgroundColor: '#008FD3' },
  dropoffDot: { backgroundColor: '#E26C35' },
  routeLine: { width: 1, height: 67, backgroundColor: '#D1DEE7', marginVertical: 5 },
  routeFields: { flex: 1 },
  fieldBlock: { flex: 1, justifyContent: 'center' },
  fieldLabel: { color: '#718797', fontSize: 7, letterSpacing: 0.5, fontWeight: '900', marginBottom: 6 },
  input: { minHeight: 43, borderWidth: 1, borderColor: '#DEE7ED', borderRadius: 10, paddingHorizontal: 10, color: '#18334A', backgroundColor: '#FBFDFE' },
  sectionTitle: { color: '#18334A', fontSize: 14, fontWeight: '900', marginBottom: 9 },
  rideCard: { minHeight: 82, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, padding: 11, marginBottom: 9 },
  rideCardActive: { borderColor: '#008FD3', backgroundColor: '#F7FCFF' },
  rideIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: '#EDF7FC', alignItems: 'center', justifyContent: 'center' },
  rideImage: { width: '100%', height: '100%', borderRadius: 14 },
  rideEmoji: { fontSize: 28 },
  rideCopy: { flex: 1, marginLeft: 10 },
  rideName: { color: '#18334A', fontSize: 11, fontWeight: '900' },
  rideDetail: { color: '#8193A3', fontSize: 8, marginTop: 4 },
  ridePrice: { alignItems: 'flex-end', gap: 8 },
  priceValue: { color: '#E26C35', fontSize: 10, fontWeight: '900' },
  radio: { width: 17, height: 17, borderRadius: 9, borderWidth: 1, borderColor: '#B9C7D0', alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: '#008FD3' },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#008FD3' },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#18334A', borderRadius: 16, padding: 14, marginTop: 10 },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 10, padding: 10, fontSize: 9, lineHeight: 14, marginTop: 9 },
  summaryLabel: { color: '#AFC1CD', fontSize: 7, letterSpacing: 0.5, fontWeight: '900' },
  summaryPrice: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', marginTop: 3 },
  bookingButton: { minHeight: 42, borderRadius: 11, backgroundColor: '#008FD3', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 13 },
  bookingText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  viewBookings: { alignSelf: 'center', padding: 10 },
  viewBookingsText: { color: '#008FD3', fontSize: 9, fontWeight: '800' },
  disabled: { opacity: 0.6 },
});
