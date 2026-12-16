import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { removeTour, showApiAlert, type Tour } from '@/lib/tours-api';
import { useAppSession } from '@/lib/auth';
import { useToursPolling } from '@/lib/use-tours-polling';

const INK = '#18334A';
const BLUE = '#008FD3';
const formatPrice = (price: number) => `${new Intl.NumberFormat('vi-VN').format(price)} ₫`;
function TourCard({ tour, isAdmin, deleting, onOpen, onEdit, onDelete }: { tour: Tour; isAdmin: boolean; deleting: boolean; onOpen: () => void; onEdit: () => void; onDelete: () => void }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <View style={styles.card}>
      <Pressable onPress={onOpen} style={styles.cardMain} accessibilityRole="button" accessibilityLabel={`Xem chi tiết tour ${tour.name}`}>
        {tour.image && !imageFailed ? (
          <Image source={{ uri: tour.image }} style={styles.image} onError={() => setImageFailed(true)} accessibilityLabel={`Ảnh tour ${tour.name}`} />
        ) : (
          <View style={[styles.image, styles.imageFallback]}><Text style={styles.imageFallbackText}>Ảnh tour</Text></View>
        )}
        <View style={styles.cardDetails}>
          <Text style={styles.tourType}>{tour.tourType === 'international' ? 'TOUR NƯỚC NGOÀI' : 'TOUR TRONG NƯỚC'}</Text>
          <Text numberOfLines={2} style={styles.tourName}>{tour.name}</Text>
          <Text numberOfLines={1} style={styles.location}>⌖  {tour.location}</Text>
          <Text style={styles.price}>{formatPrice(tour.price)}</Text>
        </View>
      </Pressable>
      {isAdmin ? (
        <View style={styles.actions}>
          <Pressable onPress={onEdit} style={({ pressed }) => [styles.editButton, pressed && styles.dimmed]} accessibilityRole="button" accessibilityLabel={`Sửa tour ${tour.name}`}>
            <Text style={styles.editText}>Sửa</Text>
          </Pressable>
          <Pressable disabled={deleting} onPress={onDelete} style={({ pressed }) => [styles.deleteButton, (pressed || deleting) && styles.dimmed]} accessibilityRole="button" accessibilityLabel={`Xóa tour ${tour.name}`}>
            <Text style={styles.deleteText}>{deleting ? 'Đang xóa…' : 'Xóa'}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export default function HomeScreen() {
  const session = useAppSession();
  const isAdmin = session?.user.role === 'admin';
  const { tours, loading, refreshing, loadError, refresh } = useToursPolling();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const deleteTour = async (tour: Tour) => {
    setDeletingId(tour.id);
    setNotice('');
    try {
      const result = await removeTour(tour.id);
      setNotice(`${result.message} ${tour.name}`);
      await refresh();
    } catch (error) {
      showApiAlert('Không thể xóa tour', error instanceof Error ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setDeletingId(null);
    }
  };

  const confirmDelete = (tour: Tour) => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Bạn có chắc muốn xóa “${tour.name}” không?`)) void deleteTour(tour);
      return;
    }
    Alert.alert('Xóa tour', `Bạn có chắc muốn xóa “${tour.name}” không?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => { void deleteTour(tour); },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={tours}
        keyExtractor={(tour) => tour.id}
        renderItem={({ item }) => <TourCard tour={item} isAdmin={isAdmin} deleting={deletingId === item.id} onOpen={() => router.push({ pathname: '/tour-detail', params: { id: item.id } })} onEdit={() => router.push({ pathname: '/add-tour', params: { id: item.id } })} onDelete={() => confirmDelete(item)} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void refresh(); }} tintColor={BLUE} />}
        ListHeaderComponent={(
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Quay lại">
              <Text style={styles.backLink}>‹  Quay lại</Text>
            </Pressable>
            <View style={styles.headingRow}>
              <View style={styles.headingCopy}>
                <Text style={styles.eyebrow}>HUYCO TRAVEL</Text>
                <Text style={styles.title}>Tour du lịch</Text>
                <Text style={styles.subtitle}>Điểm đến và giá tour mới nhất</Text>
              </View>
              {isAdmin ? <Pressable onPress={() => router.push('/add-tour' as Href)} style={({ pressed }) => [styles.addButton, pressed && styles.dimmed]} accessibilityRole="button"><Text style={styles.addButtonText}>＋  Thêm tour</Text></Pressable> : null}
            </View>
            {notice ? <Text style={styles.successNotice} accessibilityRole="text">{notice}</Text> : null}
          </View>
        )}
        ListEmptyComponent={loading ? (
          <View style={styles.stateBox}><ActivityIndicator color={BLUE} size="large" /><Text style={styles.stateText}>Đang tải danh sách tour…</Text></View>
        ) : loadError ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateTitle}>Chưa tải được danh sách</Text>
            <Text style={styles.stateText}>{loadError}</Text>
            <Pressable onPress={() => { void refresh(); }} style={styles.retryButton}><Text style={styles.retryText}>Thử lại</Text></Pressable>
          </View>
        ) : (
          <View style={styles.stateBox}>
            <Text style={styles.stateTitle}>Chưa có tour nào</Text>
            <Text style={styles.stateText}>{isAdmin ? 'Thêm tour đầu tiên để hiển thị tại đây.' : 'Hiện chưa có tour nào được đăng.'}</Text>
          </View>
        )}
        ListFooterComponent={<Text style={styles.footer}>{tours.length ? `${tours.length} tour` : ''}</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  listContent: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 36 },
  header: { marginBottom: 17 },
  backLink: { color: BLUE, fontSize: 13, fontWeight: '700', paddingVertical: 8 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 13 },
  headingCopy: { flex: 1 },
  eyebrow: { color: BLUE, fontSize: 9, letterSpacing: 1.2, fontWeight: '900' },
  title: { color: INK, fontSize: 25, fontWeight: '900', marginTop: 5 },
  subtitle: { color: '#8193A3', fontSize: 12, marginTop: 4 },
  addButton: { backgroundColor: BLUE, borderRadius: 13, paddingHorizontal: 13, paddingVertical: 12 },
  addButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  successNotice: { color: '#276D50', backgroundColor: '#E9F7EF', padding: 10, borderRadius: 11, fontSize: 11, lineHeight: 16, marginTop: 12 },
  card: { minHeight: 142, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 10, marginBottom: 12, borderWidth: 1, borderColor: '#E5EDF3' },
  cardMain: { flexDirection: 'row', gap: 12 },
  image: { width: 112, minHeight: 122, borderRadius: 13, backgroundColor: '#EAF2F7' },
  imageFallback: { alignItems: 'center', justifyContent: 'center' },
  imageFallbackText: { color: '#8094A4', fontSize: 11, fontWeight: '700' },
  cardDetails: { flex: 1, justifyContent: 'center', paddingVertical: 4 },
  tourType: { color: BLUE, fontSize: 8, fontWeight: '900', letterSpacing: 0.4, marginBottom: 4 },
  tourName: { color: INK, fontSize: 15, lineHeight: 20, fontWeight: '900' },
  location: { color: '#7B8D9B', fontSize: 11, marginTop: 7 },
  price: { color: BLUE, fontSize: 14, fontWeight: '900', marginTop: 6 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 7, marginTop: 8 },
  editButton: { alignSelf: 'flex-start', borderRadius: 9, borderWidth: 1, borderColor: '#CFE7F2', paddingHorizontal: 12, paddingVertical: 6 },
  editText: { color: BLUE, fontSize: 10, fontWeight: '800' },
  deleteButton: { alignSelf: 'flex-start', borderRadius: 9, borderWidth: 1, borderColor: '#F2C8C4', paddingHorizontal: 10, paddingVertical: 6 },
  deleteText: { color: '#C84F48', fontSize: 10, fontWeight: '800' },
  dimmed: { opacity: 0.65 },
  stateBox: { minHeight: 190, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 22, borderWidth: 1, borderColor: '#E5EDF3' },
  stateTitle: { color: INK, fontSize: 15, fontWeight: '900', textAlign: 'center' },
  stateText: { color: '#8193A3', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 8 },
  retryButton: { backgroundColor: '#EAF7FC', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 9, marginTop: 13 },
  retryText: { color: BLUE, fontSize: 12, fontWeight: '900' },
  footer: { color: '#8798A6', fontSize: 11, textAlign: 'center', paddingTop: 4 },
});
