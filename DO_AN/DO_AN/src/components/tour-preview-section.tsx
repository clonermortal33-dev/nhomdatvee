import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';

import { useToursPolling } from '@/lib/use-tours-polling';

const BLUE = '#008FD3';
const INK = '#18334A';
const formatPrice = (price: number) => `${new Intl.NumberFormat('vi-VN').format(price)} ₫`;

export function TourPreviewSection() {
  const { tours, loading, loadError, refresh } = useToursPolling();

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <View style={styles.headingCopy}>
          <Text style={styles.title}>Tour du lịch</Text>
          <Text style={styles.subtitle}>Khám phá điểm đến tiếp theo của bạn</Text>
        </View>
        <Pressable onPress={() => router.push('/tours' as Href)} accessibilityRole="button">
          <Text style={styles.seeAll}>Xem tất cả</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.state}><ActivityIndicator color={BLUE} /><Text style={styles.stateText}>Đang tải tour…</Text></View>
      ) : loadError && tours.length === 0 ? (
        <View style={[styles.state, styles.errorState]}>
          <Text style={[styles.stateText, styles.errorMessage]}>{loadError}</Text>
          <Pressable onPress={() => { void refresh(); }} style={styles.retryButton}><Text style={styles.retry}>Thử lại</Text></Pressable>
        </View>
      ) : tours.length === 0 ? (
        <Pressable onPress={() => router.push('/tours' as Href)} style={styles.state} accessibilityRole="button">
          <Text style={styles.stateText}>Chưa có tour. Mở danh sách để thêm tour mới.</Text>
        </Pressable>
      ) : (
        <FlatList
          horizontal
          data={tours.slice(0, 6)}
          keyExtractor={(tour) => tour.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cards}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push({ pathname: '/tour-detail', params: { id: item.id } })} style={styles.card} accessibilityRole="button" accessibilityLabel={`Xem chi tiết tour ${item.name}`}>
              <Image source={{ uri: item.image }} style={styles.image} />
              <Text numberOfLines={1} style={styles.name}>{item.name}</Text>
              <Text numberOfLines={1} style={styles.location}>⌖  {item.location}</Text>
              <Text style={styles.price}>{formatPrice(item.price)}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 23 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 },
  headingCopy: { flex: 1 },
  title: { color: INK, fontSize: 16, fontWeight: '900', letterSpacing: -0.25 },
  subtitle: { color: '#8A9AA7', fontSize: 10, marginTop: 4 },
  seeAll: { color: BLUE, fontSize: 10, fontWeight: '900' },
  state: { minHeight: 88, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 15 },
  stateText: { color: '#8193A3', fontSize: 11 },
  errorState: { flexDirection: 'column', alignItems: 'stretch' },
  errorMessage: { textAlign: 'center', lineHeight: 17 },
  retryButton: { alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 3 },
  retry: { color: BLUE, fontSize: 11, fontWeight: '900' },
  cards: { gap: 11, paddingBottom: 3 },
  card: { width: 174, borderRadius: 17, padding: 9, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8EEF3' },
  image: { width: '100%', height: 98, borderRadius: 12, backgroundColor: '#EAF2F7' },
  name: { color: INK, fontSize: 12, fontWeight: '900', marginTop: 8 },
  location: { color: '#8393A1', fontSize: 10, marginTop: 4 },
  price: { color: BLUE, fontSize: 11, fontWeight: '900', marginTop: 7, marginBottom: 2 },
});
