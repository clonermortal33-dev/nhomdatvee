import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ServiceReviews } from '@/components/service-reviews';
import { useAppSession } from '@/lib/auth';
import { getTour, type Tour } from '@/lib/tours-api';

const BLUE = '#008FD3';
const INK = '#18334A';
const formatPrice = (price: number) => `${new Intl.NumberFormat('vi-VN').format(price)} ₫`;

export default function TourDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const tourId = typeof id === 'string' ? id : '';
  const session = useAppSession();
  const [loadedTour, setLoadedTour] = useState<{ id: string; tour: Tour | null; error: string } | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const loading = !loadedTour || loadedTour.id !== tourId;
  const tour = loadedTour?.id === tourId ? loadedTour.tour : null;
  const error = loadedTour?.id === tourId ? loadedTour.error : '';

  useEffect(() => {
    let active = true;
    void getTour(tourId).then((result) => {
      if (active) setLoadedTour({ id: tourId, tour: result, error: '' });
    }).catch((cause: unknown) => {
      if (active) setLoadedTour({ id: tourId, tour: null, error: cause instanceof Error ? cause.message : 'Không thể tải thông tin tour.' });
    });
    return () => { active = false; };
  }, [tourId]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Quay lại">
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>
          <Text style={styles.topTitle}>Chi tiết tour</Text>
          {tour && session?.user.role === 'admin' ? (
            <Pressable onPress={() => router.push({ pathname: '/add-tour', params: { id: tour.id } })} style={styles.editButton} accessibilityRole="button">
              <Text style={styles.editText}>Sửa</Text>
            </Pressable>
          ) : <View style={styles.topSpacer} />}
        </View>

        {loading ? (
          <View style={styles.state}><ActivityIndicator color={BLUE} /><Text style={styles.muted}>Đang tải thông tin tour…</Text></View>
        ) : error || !tour ? (
          <View style={styles.state}>
            <Text style={styles.stateTitle}>Không mở được tour</Text>
            <Text style={styles.muted}>{error || 'Không tìm thấy tour này.'}</Text>
            <Pressable onPress={() => router.replace('/tours')} style={styles.primaryButton}><Text style={styles.primaryText}>Về danh sách tour</Text></Pressable>
          </View>
        ) : (
          <>
            <View style={styles.hero}>
              {tour.image && !imageFailed
                ? <Image source={{ uri: tour.image }} style={styles.heroImage} onError={() => setImageFailed(true)} accessibilityLabel={`Ảnh ${tour.name}`} />
                : <View style={styles.imageFallback}><Text style={styles.imageFallbackText}>Ảnh tour</Text></View>}
              <Text style={styles.typeBadge}>{tour.tourType === 'international' ? 'TOUR NƯỚC NGOÀI' : 'TOUR TRONG NƯỚC'}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.eyebrow}>HUYCO TRAVEL</Text>
              <Text style={styles.title}>{tour.name}</Text>
              <Text style={styles.location}>⌖  {tour.location}</Text>
              <Text style={styles.price}>{formatPrice(tour.price)} <Text style={styles.priceUnit}>/ khách</Text></Text>
              <Text style={styles.description}>{tour.description || 'Thông tin lịch trình sẽ được cập nhật bởi Huyco Travel.'}</Text>
            </View>
            <View style={styles.noticeCard}>
              <Text style={styles.noticeTitle}>Thông tin đặt tour</Text>
              <Text style={styles.muted}>Chọn ngày khởi hành và số khách để gửi yêu cầu. Admin sẽ xác nhận đơn; đây là đặt tour demo, chưa thu tiền.</Text>
              <Pressable onPress={() => router.push({ pathname: '/tour-booking', params: { id: tour.id } })} style={styles.primaryButton} accessibilityRole="button">
                <Text style={styles.primaryText}>Đặt tour</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/support')} style={styles.secondaryButton} accessibilityRole="button">
                <Text style={styles.secondaryText}>Liên hệ tư vấn</Text>
              </Pressable>
            </View>
            <ServiceReviews serviceId={`tour-${tour.id}`} serviceType="tour" />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 34 },
  topBar: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E3EBF0' },
  backGlyph: { color: INK, fontSize: 28, lineHeight: 31, marginTop: -3 },
  topTitle: { color: INK, fontSize: 13, fontWeight: '900' },
  editButton: { minWidth: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#EAF6FC', paddingHorizontal: 10 },
  editText: { color: BLUE, fontSize: 10, fontWeight: '900' },
  topSpacer: { width: 40 },
  hero: { height: 240, overflow: 'hidden', position: 'relative', alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: '#EAF2F7' },
  heroImage: { position: 'absolute', width: '100%', height: '100%' },
  imageFallback: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  imageFallbackText: { color: '#8094A4', fontSize: 12, fontWeight: '800' },
  typeBadge: { position: 'absolute', right: 12, bottom: 12, overflow: 'hidden', borderRadius: 9, backgroundColor: '#FFFFFF', color: BLUE, paddingHorizontal: 10, paddingVertical: 7, fontSize: 8, fontWeight: '900' },
  infoCard: { marginTop: 11, padding: 17, borderRadius: 18, borderWidth: 1, borderColor: '#E5EDF2', backgroundColor: '#FFFFFF' },
  eyebrow: { color: BLUE, fontSize: 8, letterSpacing: 1, fontWeight: '900' },
  title: { color: INK, fontSize: 21, lineHeight: 28, fontWeight: '900', marginTop: 6 },
  location: { color: '#627C8E', fontSize: 11, fontWeight: '700', marginTop: 8 },
  price: { color: '#E26C35', fontSize: 18, fontWeight: '900', marginTop: 12 },
  priceUnit: { color: '#91A0AA', fontSize: 9, fontWeight: '700' },
  description: { color: '#718796', fontSize: 11, lineHeight: 18, marginTop: 12 },
  noticeCard: { marginTop: 10, padding: 15, borderRadius: 16, borderWidth: 1, borderColor: '#E5EDF2', backgroundColor: '#FFFFFF' },
  noticeTitle: { color: INK, fontSize: 12, fontWeight: '900', marginBottom: 7 },
  muted: { color: '#8193A3', fontSize: 10, lineHeight: 16, textAlign: 'center' },
  primaryButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center', marginTop: 12, borderRadius: 12, backgroundColor: BLUE, paddingHorizontal: 16 },
  primaryText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  secondaryButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', marginTop: 8, borderRadius: 12, borderWidth: 1, borderColor: '#CFE7F2', paddingHorizontal: 16 },
  secondaryText: { color: BLUE, fontSize: 10, fontWeight: '900' },
  state: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 9, padding: 20, borderRadius: 18, backgroundColor: '#FFFFFF' },
  stateTitle: { color: INK, fontSize: 15, fontWeight: '900' },
});
