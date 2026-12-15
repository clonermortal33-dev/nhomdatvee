import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { toggleSavedTravelItem, useSavedTravelItems } from '@/lib/travel-extras';
import { getServiceReviewSummaries, type ServiceReviewSummary } from '@/lib/reviews-api';
import { type CatalogContentItem } from '@/lib/catalog-content-api';
import { useCatalogContent } from '@/lib/use-catalog-content';

const DEFAULT_HOTELS: CatalogContentItem[] = [
  { id: '1', type: 'hotel', name: 'SeaLight Da Nang Hotel', location: 'Sơn Trà · Đà Nẵng', detail: 'Gần bãi biển', priceVnd: 890000, emoji: '🏖️', imageUrl: '', category: '', featured: true, active: true },
  { id: '2', type: 'hotel', name: 'Old Town Boutique Hanoi', location: 'Hoàn Kiếm · Hà Nội', detail: 'Trung tâm phố cổ', priceVnd: 720000, emoji: '🏮', imageUrl: '', category: '', featured: true, active: true },
  { id: '3', type: 'hotel', name: 'Saigon Riverside', location: 'Quận 1 · TP. Hồ Chí Minh', detail: 'Bên sông Sài Gòn', priceVnd: 1120000, emoji: '🌆', imageUrl: '', category: '', featured: false, active: true },
  { id: '4', type: 'hotel', name: 'Island Pearl Phu Quoc', location: 'Dương Đông · Phú Quốc', detail: 'Gần trung tâm', priceVnd: 980000, emoji: '🌴', imageUrl: '', category: '', featured: false, active: true },
];

export default function HotelsScreen() {
  const responsive = useResponsiveLayout();
  const savedItems = useSavedTravelItems();
  const { items: managedItems, loading: contentLoading, error: contentError } = useCatalogContent();
  const [city, setCity] = useState('Đà Nẵng');
  const [guests, setGuests] = useState(2);
  const [nights, setNights] = useState(2);
  const [notice, setNotice] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSummaries, setReviewSummaries] = useState<Record<string, ServiceReviewSummary>>({});
  const availableHotels = useMemo(() => contentLoading || contentError
    ? DEFAULT_HOTELS
    : managedItems.filter((item) => item.type === 'hotel'), [contentLoading, contentError, managedItems]);
  const hotels = useMemo(() => availableHotels.filter((hotel) => !city.trim() || hotel.location.toLowerCase().includes(city.trim().toLowerCase()) || city.trim().toLowerCase() === 'all'), [availableHotels, city]);

  useEffect(() => {
    let active = true;
    void getServiceReviewSummaries(hotels.map((hotel) => `hotel-${hotel.id}`))
      .then((summaries) => {
        if (active) setReviewSummaries(summaries);
      })
      .catch((error: unknown) => {
        if (active) setReviewError(error instanceof Error ? error.message : 'Không thể tải điểm đánh giá.');
      });
    return () => { active = false; };
  }, [hotels]);

  const openDetails = (hotel: (typeof DEFAULT_HOTELS)[number]) => router.push({
    pathname: '/service-detail',
    params: {
      service: 'hotel',
      id: `hotel-${hotel.id}`,
      name: hotel.name,
      location: hotel.location,
      detail: hotel.detail,
      price: String(hotel.priceVnd),
      emoji: hotel.emoji,
      imageUrl: hotel.imageUrl,
      guests: String(guests),
      nights: String(nights),
    },
  });

  const toggleSaved = async (hotel: (typeof DEFAULT_HOTELS)[number]) => {
    try {
      const saved = await toggleSavedTravelItem({
        id: `hotel-${hotel.id}`, type: 'hotel', name: hotel.name, detail: hotel.location,
        priceVnd: hotel.priceVnd, emoji: hotel.emoji,
        route: `/service-detail?service=hotel&id=hotel-${hotel.id}&name=${encodeURIComponent(hotel.name)}&location=${encodeURIComponent(hotel.location)}&detail=${encodeURIComponent(hotel.detail)}&price=${hotel.priceVnd}&emoji=${encodeURIComponent(hotel.emoji)}&imageUrl=${encodeURIComponent(hotel.imageUrl)}`,
      });
      setNotice(saved ? 'Đã lưu khách sạn vào mục Đã lưu.' : 'Đã bỏ lưu khách sạn.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể cập nhật mục đã lưu.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1120 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={styles.back}>‹  Trang chủ</Text></Pressable>
          <Text style={styles.eyebrow}>HUYCO TRAVEL · KHÁCH SẠN</Text>
          <Text style={styles.title}>Lưu trú dễ dàng</Text>
          <Text style={styles.subtitle}>Tìm chỗ ở phù hợp cho kỳ nghỉ của bạn.</Text>
        </View>

        <View style={styles.searchCard}>
          <Text style={styles.label}>THÀNH PHỐ HOẶC KHU VỰC</Text>
          <TextInput value={city} onChangeText={setCity} placeholder="Ví dụ: Đà Nẵng" style={styles.input} />
          <View style={styles.counterRow}>
            <View style={styles.counter}>
              <Text style={styles.label}>KHÁCH</Text>
              <View style={styles.stepper}>
                <Pressable onPress={() => setGuests((value) => Math.max(1, value - 1))} style={styles.stepButton}><Text style={styles.stepText}>−</Text></Pressable>
                <Text style={styles.stepValue}>{guests}</Text>
                <Pressable onPress={() => setGuests((value) => Math.min(12, value + 1))} style={styles.stepButton}><Text style={styles.stepText}>+</Text></Pressable>
              </View>
            </View>
            <View style={styles.counter}>
              <Text style={styles.label}>SỐ ĐÊM</Text>
              <View style={styles.stepper}>
                <Pressable onPress={() => setNights((value) => Math.max(1, value - 1))} style={styles.stepButton}><Text style={styles.stepText}>−</Text></Pressable>
                <Text style={styles.stepValue}>{nights}</Text>
                <Pressable onPress={() => setNights((value) => Math.min(30, value + 1))} style={styles.stepButton}><Text style={styles.stepText}>+</Text></Pressable>
              </View>
            </View>
          </View>
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {reviewError ? <Text style={styles.notice}>{reviewError}</Text> : contentError ? <Text style={styles.notice}>{contentError}</Text> : null}

        <View style={styles.listHeader}><Text style={styles.sectionTitle}>{hotels.length ? 'Chỗ ở gợi ý' : 'Thử địa điểm khác'}</Text><Text style={styles.resultCount}>{hotels.length} lựa chọn</Text></View>
        <View style={styles.grid}>
          {hotels.map((hotel) => (
            <View key={hotel.id} style={styles.hotelCard}>
              <View style={styles.hotelArtwork}>
                {hotel.imageUrl ? <Image source={{ uri: hotel.imageUrl }} style={styles.hotelImage} /> : <Text style={styles.hotelEmoji}>{hotel.emoji}</Text>}
                <View style={styles.rating}><Text style={styles.ratingText}>★ {reviewSummaries[`hotel-${hotel.id}`]?.count ? `${reviewSummaries[`hotel-${hotel.id}`].average.toFixed(1)} / 5` : 'Chưa có đánh giá'}</Text></View>
                <Pressable onPress={() => { void toggleSaved(hotel); }} style={styles.saveButton} accessibilityRole="button" accessibilityLabel={savedItems.some((item) => item.id === `hotel-${hotel.id}`) ? `Bỏ lưu ${hotel.name}` : `Lưu ${hotel.name}`}>
                  <Text style={[styles.saveGlyph, savedItems.some((item) => item.id === `hotel-${hotel.id}`) && styles.savedGlyph]}>{savedItems.some((item) => item.id === `hotel-${hotel.id}`) ? '♥' : '♡'}</Text>
                </Pressable>
              </View>
              <View style={styles.hotelCopy}>
                <Text numberOfLines={2} style={styles.hotelName}>{hotel.name}</Text>
                <Text style={styles.hotelLocation}>{hotel.location}</Text>
                <Text style={styles.hotelArea}>{hotel.detail}</Text>
                <View style={styles.hotelFooter}>
                  <View><Text style={styles.priceLabel}>Giá từ / đêm</Text><Text style={styles.price}>{new Intl.NumberFormat('vi-VN').format(hotel.priceVnd)} ₫</Text></View>
                  <Pressable onPress={() => openDetails(hotel)} style={styles.bookButton} accessibilityRole="button"><Text style={styles.selectText}>Xem chi tiết</Text></Pressable>
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 12, paddingBottom: 40 },
  header: { marginBottom: 15 },
  back: { color: '#008FD3', fontSize: 10, fontWeight: '800', marginBottom: 12 },
  eyebrow: { color: '#008FD3', fontSize: 8, letterSpacing: 1, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 25, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8193A3', fontSize: 10, marginTop: 5 },
  searchCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 17, padding: 13, marginBottom: 12 },
  label: { color: '#677F90', fontSize: 7, letterSpacing: 0.6, fontWeight: '900', marginBottom: 6 },
  input: { minHeight: 43, borderWidth: 1, borderColor: '#DEE7ED', borderRadius: 10, paddingHorizontal: 11, color: '#18334A', backgroundColor: '#FBFDFE' },
  counterRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  counter: { flex: 1 },
  stepper: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#DEE7ED', borderRadius: 10, paddingHorizontal: 8 },
  stepButton: { width: 30, height: 30, borderRadius: 9, backgroundColor: '#EDF7FC', alignItems: 'center', justifyContent: 'center' },
  stepText: { color: '#008FD3', fontSize: 18, fontWeight: '900' },
  stepValue: { color: '#18334A', fontSize: 11, fontWeight: '900' },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 10, padding: 10, fontSize: 9, lineHeight: 14, marginBottom: 12 },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
  sectionTitle: { color: '#18334A', fontSize: 14, fontWeight: '900' },
  resultCount: { color: '#8193A3', fontSize: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  hotelCard: { flexGrow: 1, flexBasis: '48%', maxWidth: '48%', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 17, overflow: 'hidden' },
  hotelArtwork: { height: 118, alignItems: 'center', justifyContent: 'center', position: 'relative', backgroundColor: '#DDF4F7' },
  hotelImage: { width: '100%', height: '100%', position: 'absolute' },
  hotelEmoji: { fontSize: 52 },
  rating: { position: 'absolute', right: 8, top: 8, backgroundColor: '#FFFFFF', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4 },
  ratingText: { color: '#24566F', fontSize: 8, fontWeight: '900' },
  saveButton: { position: 'absolute', right: 8, top: 8, width: 31, height: 31, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  saveGlyph: { color: '#718595', fontSize: 19, fontWeight: '800' },
  savedGlyph: { color: '#E05A62' },
  hotelCopy: { padding: 10 },
  hotelName: { color: '#18334A', minHeight: 32, fontSize: 11, lineHeight: 16, fontWeight: '900' },
  hotelLocation: { color: '#718797', fontSize: 8, marginTop: 5 },
  hotelArea: { color: '#27835C', fontSize: 8, marginTop: 4 },
  hotelFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 10 },
  priceLabel: { color: '#93A0A9', fontSize: 7 },
  price: { color: '#E26C35', fontSize: 10, fontWeight: '900', marginTop: 2 },
  bookButton: { minHeight: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#008FD3', paddingHorizontal: 9 },
  selectText: { color: '#FFFFFF', fontSize: 8, fontWeight: '900' },
});
