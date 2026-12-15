import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { toggleSavedTravelItem, useSavedTravelItems, type LocalTravelBooking, type SavedTravelItem } from '@/lib/travel-extras';
import { type CatalogContentItem } from '@/lib/catalog-content-api';
import { useCatalogContent } from '@/lib/use-catalog-content';

type CatalogService = LocalTravelBooking['type'];
type CatalogCard = Omit<Pick<CatalogContentItem, 'id' | 'type' | 'name' | 'location' | 'detail' | 'priceVnd' | 'emoji' | 'imageUrl' | 'featured' | 'category'>, 'type'> & { type: CatalogService };
const SERVICE_CARD_TYPES: CatalogService[] = ['hotel', 'activity', 'train', 'bus', 'cruise', 'package', 'transfer'];
const SERVICE_INFO: Record<CatalogService, { title: string; emoji: string; detail: string; price: number }> = {
  activity: { title: 'Vé vui chơi & hoạt động', emoji: '🎡', detail: 'Vé điện tử demo · phù hợp cho cả gia đình', price: 180000 },
  train: { title: 'Tàu hỏa', emoji: '🚆', detail: 'Chọn hành trình đường sắt trong nước', price: 320000 },
  bus: { title: 'Vé xe khách', emoji: '🚌', detail: 'Tuyến liên tỉnh · nhiều khung giờ', price: 150000 },
  cruise: { title: 'Du thuyền', emoji: '🛳️', detail: 'Trải nghiệm ngắm cảnh trên biển', price: 650000 },
  package: { title: 'Combo tiết kiệm', emoji: '🧳', detail: 'Kết hợp lưu trú và trải nghiệm', price: 1200000 },
  hotel: { title: 'Khách sạn', emoji: '🏨', detail: 'Lưu trú linh hoạt cho chuyến đi', price: 890000 },
  transfer: { title: 'Xe đưa đón', emoji: '🚐', detail: 'Di chuyển giữa sân bay và nơi ở', price: 250000 },
};

const DEFAULT_SERVICE_CARDS: CatalogCard[] = [
  { id: '1', type: 'hotel', name: 'SeaLight Da Nang Hotel', location: 'Sơn Trà · Đà Nẵng', detail: 'Gần bãi biển', emoji: '🏖️', priceVnd: 890000, imageUrl: '', featured: true, category: '' },
  { id: '2', type: 'hotel', name: 'Old Town Boutique Hanoi', location: 'Hoàn Kiếm · Hà Nội', detail: 'Trung tâm phố cổ', emoji: '🏮', priceVnd: 720000, imageUrl: '', featured: true, category: '' },
  { id: 'activity-amusement-parks', type: 'activity', name: 'Công viên giải trí & vé tham quan', location: 'Đà Nẵng · TP. Hồ Chí Minh', detail: 'Vé điện tử demo · phù hợp cho cả gia đình', emoji: '🎡', priceVnd: 180000, imageUrl: '', featured: false, category: '' },
  { id: 'activity-ba-na-hills', type: 'activity', name: 'Vé tham quan Bà Nà Hills', location: 'Đà Nẵng', detail: 'Vé tham quan và trải nghiệm trong ngày', emoji: '🌉', priceVnd: 890000, imageUrl: '', featured: true, category: '' },
  { id: 'train-hanoi-sapa', type: 'train', name: 'Hà Nội → Sa Pa · tàu đêm', location: 'Tàu hỏa · vé demo', detail: 'Chọn hành trình đường sắt trong nước', emoji: '🚆', priceVnd: 320000, imageUrl: '', featured: false, category: '' },
  { id: 'bus-saigon-dalat', type: 'bus', name: 'TP. Hồ Chí Minh → Đà Lạt', location: 'Xe khách · vé demo', detail: 'Tuyến liên tỉnh · nhiều khung giờ', emoji: '🚌', priceVnd: 210000, imageUrl: '', featured: false, category: '' },
  { id: 'cruise-halong-bay', type: 'cruise', name: 'Du thuyền ngắm vịnh', location: 'Hạ Long', detail: 'Trải nghiệm ngắm cảnh trên biển', emoji: '🛳️', priceVnd: 650000, imageUrl: '', featured: false, category: '' },
  { id: 'package-danang-3d2n', type: 'package', name: 'Combo Đà Nẵng 3 ngày 2 đêm', location: 'Khách sạn + trải nghiệm', detail: 'Kết hợp lưu trú và trải nghiệm', emoji: '🧳', priceVnd: 2450000, imageUrl: '', featured: false, category: '' },
  { id: 'transfer-4', type: 'transfer', name: 'Xe 4 chỗ', location: 'Xe đưa đón', detail: 'Tiết kiệm · 1–3 hành khách', emoji: '🚙', priceVnd: 250000, imageUrl: '', featured: false, category: '' },
  { id: 'transfer-7', type: 'transfer', name: 'Xe 7 chỗ', location: 'Xe đưa đón', detail: 'Thoải mái · 4–6 hành khách', emoji: '🚐', priceVnd: 380000, imageUrl: '', featured: false, category: '' },
  { id: 'transfer-lux', type: 'transfer', name: 'Xe cao cấp', location: 'Xe đưa đón', detail: 'Riêng tư · dịch vụ VIP', emoji: '🚘', priceVnd: 680000, imageUrl: '', featured: false, category: '' },
];

function price(value: number) {
  return `${new Intl.NumberFormat('vi-VN').format(value)} ₫`;
}

function savedItem(card: CatalogCard): SavedTravelItem {
  const serviceId = `${card.type}-${card.id}`;
  const params = new URLSearchParams({ service: card.type, id: serviceId, name: card.name, location: card.location, detail: card.detail, price: String(card.priceVnd), emoji: card.emoji, imageUrl: card.imageUrl });
  return { id: serviceId, type: card.type, name: card.name, detail: card.location, priceVnd: card.priceVnd, emoji: card.emoji, route: `/service-detail?${params.toString()}` };
}

export default function CatalogScreen() {
  const responsive = useResponsiveLayout();
  const params = useLocalSearchParams<{ service?: string; search?: string }>();
  const allSaved = useSavedTravelItems();
  const { items: managedItems, loading, error: catalogError } = useCatalogContent();
  const service = Array.isArray(params.service) ? params.service[0] : params.service || 'activity';
  const searchParam = Array.isArray(params.search) ? params.search[0] : params.search || '';
  const showAll = service === 'all';
  const [query, setQuery] = useState(searchParam);
  const [notice, setNotice] = useState('');
  const selectedService = (Object.keys(SERVICE_INFO) as CatalogService[]).includes(service as CatalogService) ? service as CatalogService : 'activity';
  const info = SERVICE_INFO[selectedService];
  const managedCards: CatalogCard[] = managedItems
    .filter((item): item is CatalogContentItem & { type: CatalogService } => SERVICE_CARD_TYPES.includes(item.type as CatalogService))
    .map(({ active: _active, ...item }) => item);
  const serviceCards = !loading && !catalogError ? managedCards : DEFAULT_SERVICE_CARDS;
  const visibleCards = useMemo(() => serviceCards.filter((card) =>
    (showAll || card.type === selectedService)
    && (!query.trim() || `${card.name} ${card.location}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())),
  ), [serviceCards, selectedService, showAll, query]);

  const toggleSaved = async (card: CatalogCard) => {
    try {
      const saved = await toggleSavedTravelItem(savedItem(card));
      setNotice(saved ? 'Đã lưu vào mục Đã lưu.' : 'Đã xóa khỏi mục Đã lưu.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể cập nhật mục đã lưu.');
    }
  };

  const switchService = (next: CatalogService) => router.replace({ pathname: '/catalog', params: { service: next } });

  const openDetails = (card: CatalogCard) => {
    router.push({
      pathname: '/service-detail',
      params: {
        service: card.type,
        id: `${card.type}-${card.id}`,
        name: card.name,
        location: card.location,
        detail: card.detail,
        price: String(card.priceVnd),
        emoji: card.emoji,
        imageUrl: card.imageUrl,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1120 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={styles.back}>‹  Quay lại</Text></Pressable>
        <Text style={styles.eyebrow}>HUYCO TRAVEL · KHÁM PHÁ DỊCH VỤ</Text>
        <Text style={styles.title}>{showAll ? 'Tất cả dịch vụ' : info.title}</Text>
        <Text style={styles.subtitle}>So sánh lựa chọn, lưu vào bộ sưu tập hoặc tạo yêu cầu demo.</Text>

        <View style={styles.serviceChips}>
          <Pressable onPress={() => router.replace({ pathname: '/catalog', params: { service: 'all' } })} style={[styles.chip, showAll && styles.chipActive]}>
            <Text style={[styles.chipText, showAll && styles.chipTextActive]}>Tất cả</Text>
          </Pressable>
          {([
            ['hotel', '🏨 Khách sạn'], ['activity', '🎟️ Hoạt động'], ['train', '🚆 Tàu hỏa'], ['bus', '🚌 Xe khách'],
            ['cruise', '🛳️ Du thuyền'], ['package', '🧳 Combo'], ['transfer', '🚐 Đưa đón'],
          ] as const).map(([key, label]) => (
            <Pressable key={key} onPress={() => switchService(key)} style={[styles.chip, selectedService === key && styles.chipActive]}>
              <Text style={[styles.chipText, selectedService === key && styles.chipTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        <TextInput value={query} onChangeText={setQuery} placeholder="Tìm điểm đến hoặc dịch vụ..." style={styles.search} accessibilityLabel="Tìm dịch vụ" />
        {notice ? <Text style={styles.notice}>{notice}</Text> : catalogError ? <Text style={styles.notice}>{catalogError}</Text> : null}
        <View style={styles.listHeader}><Text style={styles.sectionTitle}>Gợi ý dành cho bạn</Text><Text style={styles.count}>{visibleCards.length} lựa chọn</Text></View>

        {visibleCards.map((card, index) => {
          const item = savedItem(card);
          const isSaved = allSaved.some((saved) => saved.id === item.id);
          return (
            <View key={card.id} style={styles.card}>
              <View style={[styles.artwork, { backgroundColor: ['#E7F5FA', '#FFF0DE', '#EAF6EC', '#F3EAFE'][index % 4] }]}>
                {card.imageUrl ? <Image source={{ uri: card.imageUrl }} style={styles.cardImage} /> : <Text style={styles.emoji}>{card.emoji}</Text>}
                <Pressable onPress={() => { void toggleSaved(card); }} style={styles.saveButton} accessibilityRole="button" accessibilityLabel={isSaved ? `Bỏ lưu ${card.name}` : `Lưu ${card.name}`}>
                  <Text style={[styles.saveGlyph, isSaved && styles.savedGlyph]}>{isSaved ? '♥' : '♡'}</Text>
                </Pressable>
                <View style={styles.tag}><Text style={styles.tagText}>GỢI Ý</Text></View>
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{card.name}</Text>
                <Text style={styles.cardDetail}>{card.location}</Text>
                <Text style={styles.description}>{card.detail || SERVICE_INFO[card.type].detail}</Text>
                <View style={styles.cardFooter}>
                  <View><Text style={styles.priceLabel}>Giá tham khảo</Text><Text style={styles.price}>{price(card.priceVnd)}</Text></View>
                  <Pressable onPress={() => openDetails(card)} style={styles.bookButton} accessibilityRole="button"><Text style={styles.bookText}>Xem chi tiết</Text></Pressable>
                </View>
              </View>
            </View>
          );
        })}
        {visibleCards.length === 0 ? <View style={styles.empty}><Text style={styles.emptyTitle}>Chưa tìm thấy lựa chọn</Text><Text style={styles.emptyText}>Thử từ khóa khác hoặc chọn một nhóm dịch vụ.</Text></View> : null}
        <Text style={styles.disclaimer}>Giá và dịch vụ trong ứng dụng là dữ liệu mô phỏng; yêu cầu không phải đặt chỗ có hiệu lực.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 12, paddingBottom: 42 },
  back: { color: '#008FD3', fontSize: 10, fontWeight: '800', marginBottom: 12 },
  eyebrow: { color: '#008FD3', fontSize: 8, letterSpacing: 0.9, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 23, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8193A3', fontSize: 9, lineHeight: 14, marginTop: 5, marginBottom: 12 },
  serviceChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 10 },
  chip: { borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 18, backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 8 },
  chipActive: { backgroundColor: '#E8F6FC', borderColor: '#B9E6F6' },
  chipText: { color: '#758A98', fontSize: 8, fontWeight: '800' },
  chipTextActive: { color: '#008FD3' },
  search: { minHeight: 43, borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 12, backgroundColor: '#FFFFFF', paddingHorizontal: 12, color: '#18334A' },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 10, padding: 9, fontSize: 8, lineHeight: 13, marginTop: 9 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 17, marginBottom: 9 },
  sectionTitle: { color: '#18334A', fontSize: 13, fontWeight: '900' },
  count: { color: '#8797A3', fontSize: 8 },
  card: { overflow: 'hidden', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 16, marginBottom: 10 },
  artwork: { minHeight: 126, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  emoji: { fontSize: 55 },
  cardImage: { width: '100%', height: '100%', position: 'absolute' },
  saveButton: { position: 'absolute', right: 10, top: 10, width: 35, height: 35, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  saveGlyph: { color: '#6E8594', fontSize: 21, fontWeight: '700' },
  savedGlyph: { color: '#E05A62' },
  tag: { position: 'absolute', left: 10, bottom: 9, backgroundColor: '#FFFFFF', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4 },
  tagText: { color: '#008FD3', fontSize: 7, fontWeight: '900' },
  cardContent: { padding: 11 },
  cardTitle: { color: '#18334A', fontSize: 11, fontWeight: '900' },
  cardDetail: { color: '#718797', fontSize: 8, marginTop: 4 },
  description: { color: '#8797A3', fontSize: 8, marginTop: 4 },
  cardFooter: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 },
  priceLabel: { color: '#95A1A9', fontSize: 7 },
  price: { color: '#E26C35', fontSize: 11, fontWeight: '900', marginTop: 2 },
  bookButton: { minWidth: 75, minHeight: 35, borderRadius: 10, backgroundColor: '#008FD3', alignItems: 'center', justifyContent: 'center' },
  bookText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  empty: { alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 15, padding: 20 },
  emptyTitle: { color: '#18334A', fontSize: 12, fontWeight: '900' },
  emptyText: { color: '#8193A3', fontSize: 9, marginTop: 5 },
  disclaimer: { color: '#8797A3', fontSize: 8, lineHeight: 13, textAlign: 'center', marginTop: 12 },
});
