import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { CITIES } from '@/lib/travel-data';
import { ImageCredit } from '@/components/image-credit';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { toggleSavedTravelItem, useSavedTravelItems, type SavedTravelItem } from '@/lib/travel-extras';
import { type CatalogContentItem } from '@/lib/catalog-content-api';
import { useCatalogContent } from '@/lib/use-catalog-content';

const FILTERS = ['Tất cả', 'Trong nước', 'Quốc tế'] as const;
const OFFER_FILTERS = ['Người dùng mới', 'Khách sạn', 'Vé máy bay', 'Vé vui chơi'] as const;
const RECOMMENDATION_FILTERS = ['Khách sạn', 'Hoạt động du lịch', 'Tất cả'] as const;
type DestinationCard = { name: string; code: string; airport: string; region: string; type: string; imageUrl: string; imageAttribution?: string; imageSourceUrl?: string };
const DEFAULT_DESTINATIONS: DestinationCard[] = CITIES.map((city) => ({
  name: city.name, code: city.code, airport: city.airport, region: city.region, type: city.type, imageUrl: '',
}));
const DEFAULT_RECOMMENDATIONS: CatalogContentItem[] = [
  { id: '1', type: 'hotel', name: 'SeaLight Da Nang Hotel', location: 'Sơn Trà · Đà Nẵng', detail: 'Gần bãi biển', priceVnd: 890000, emoji: '🏖️', imageUrl: '', category: '', featured: true, active: true },
  { id: 'activity-ba-na-hills', type: 'activity', name: 'Vé tham quan Bà Nà Hills', location: 'Đà Nẵng', detail: 'Vé tham quan và trải nghiệm trong ngày', priceVnd: 890000, emoji: '🌉', imageUrl: '', category: '', featured: true, active: true },
  { id: '2', type: 'hotel', name: 'Old Town Boutique Hanoi', location: 'Hoàn Kiếm · Hà Nội', detail: 'Trung tâm phố cổ', priceVnd: 720000, emoji: '🏮', imageUrl: '', category: '', featured: true, active: true },
];
const DEFAULT_OFFERS: CatalogContentItem[] = [
  { id: 'offer-new-user-welcome', type: 'offer', name: 'Chào mừng người dùng mới', location: 'Người dùng mới', detail: 'Lưu ưu đãi demo vào mục Đã lưu', priceVnd: 0, emoji: '✦', imageUrl: '', category: 'Người dùng mới', featured: false, active: true },
  { id: 'offer-hotel-room', type: 'offer', name: 'Tiết kiệm khi đặt phòng', location: 'Khách sạn', detail: 'Lưu ưu đãi demo vào mục Đã lưu', priceVnd: 0, emoji: '🏨', imageUrl: '', category: 'Khách sạn', featured: false, active: true },
  { id: 'offer-flight-early', type: 'offer', name: 'Lên kế hoạch bay sớm', location: 'Vé máy bay', detail: 'Lưu ưu đãi demo vào mục Đã lưu', priceVnd: 0, emoji: '✈', imageUrl: '', category: 'Vé máy bay', featured: false, active: true },
  { id: 'offer-activity-new', type: 'offer', name: 'Ưu đãi trải nghiệm mới', location: 'Vé vui chơi', detail: 'Lưu ưu đãi demo vào mục Đã lưu', priceVnd: 0, emoji: '✦', imageUrl: '', category: 'Vé vui chơi', featured: false, active: true },
];
const DEFAULT_EXPLORE_BANNER: CatalogContentItem = {
  id: 'banner-explore', type: 'banner', name: 'Đổi gió ở thành phố biển', location: 'Hà Nội → Đà Nẵng · vé mẫu từ 929.000 ₫',
  detail: 'GỢI Ý HÔM NAY', priceVnd: 0, emoji: '🌊', imageUrl: '', category: 'explore', featured: true, active: true,
};

function searchDestination(code: string) {
  router.push({ pathname: '/flight-catalog', params: { search: code } });
}

export default function ExploreScreen() {
  const responsive = useResponsiveLayout();
  const { items: managedItems, loading: contentLoading, error: contentError } = useCatalogContent();
  const [activeFilter, setActiveFilter] = useState<(typeof FILTERS)[number]>('Tất cả');
  const [activeOffer, setActiveOffer] = useState<(typeof OFFER_FILTERS)[number]>('Người dùng mới');
  const [activeRecommendation, setActiveRecommendation] = useState<(typeof RECOMMENDATION_FILTERS)[number]>('Khách sạn');
  const savedItems = useSavedTravelItems();
  const [notice, setNotice] = useState('');
  const banner = managedItems.find((item) => item.type === 'banner' && item.category === 'explore') || (contentLoading || contentError ? DEFAULT_EXPLORE_BANNER : null);
  const offers = useMemo(() => {
    const managedOffers = managedItems.filter((item) => item.type === 'offer');
    return contentLoading || contentError ? DEFAULT_OFFERS : managedOffers;
  }, [managedItems, contentLoading, contentError]);
  const recommendations = useMemo(() => {
    const managedRecommendations = managedItems.filter((item) => item.featured && (item.type === 'hotel' || item.type === 'activity'));
    return contentLoading || contentError ? DEFAULT_RECOMMENDATIONS : managedRecommendations;
  }, [managedItems, contentLoading, contentError]);
  const destinations = useMemo<DestinationCard[]>(() => contentLoading || contentError
    ? DEFAULT_DESTINATIONS
    : managedItems.filter((item) => item.type === 'destination').map((item) => ({
      name: item.name, code: item.code || '', airport: item.detail, region: item.location, type: item.category, imageUrl: item.imageUrl,
      imageAttribution: item.imageAttribution, imageSourceUrl: item.imageSourceUrl,
    })), [contentLoading, contentError, managedItems]);
  const visibleDestinations = destinations.filter((city) => activeFilter === 'Tất cả' || (activeFilter === 'Trong nước' ? city.type === 'Nội địa' : city.type === 'Quốc tế'));
  const visibleRecommendations = recommendations.filter((item) => activeRecommendation === 'Tất cả' || (item.type === 'hotel' ? 'Khách sạn' : 'Hoạt động du lịch') === activeRecommendation);
  const visibleOffers = offers.filter((item) => item.category === activeOffer);

  const saveItem = async (item: SavedTravelItem) => {
    try {
      const saved = await toggleSavedTravelItem(item);
      setNotice(saved ? `Đã lưu ${item.name}.` : `Đã bỏ lưu ${item.name}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể cập nhật mục đã lưu.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.kicker}>HUYCO TRAVEL · ĐI ĐÂU HÔM NAY?</Text>
          <Text style={styles.title}>Cảm hứng{ '\n' }cho chuyến đi mới</Text>
          <Text style={styles.subtitle}>Chọn sân bay trong nước hoặc khám phá các thành phố quốc tế.</Text>
        </View>

        {banner ? (
          <Pressable onPress={() => searchDestination('DAD')} style={styles.featureCard}>
            <View style={styles.featureCircleA} /><View style={styles.featureCircleB} />
            <View style={styles.featureCopy}><Text style={styles.featureTag}>{banner.detail}</Text><Text style={styles.featureTitle}>{banner.name}</Text><Text style={styles.featureBody}>{banner.location}</Text><View style={styles.featureButton}><Text style={styles.featureButtonText}>Khám phá chuyến bay  ›</Text></View></View>
            {banner.imageUrl ? <Image source={{ uri: banner.imageUrl }} style={styles.featureImage} /> : <Text style={styles.featureEmoji}>{banner.emoji}</Text>}
          </Pressable>
        ) : null}

        <View style={styles.contentHeading}><View><Text style={styles.sectionTitle}>Ưu đãi có hạn</Text><Text style={styles.sectionSubtitle}>Các chương trình mô phỏng trong ứng dụng</Text></View><Text style={styles.seeAll}>›</Text></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.offerFilters}>
          {OFFER_FILTERS.map((filter) => <Pressable key={filter} onPress={() => setActiveOffer(filter)} style={[styles.offerFilter, activeOffer === filter && styles.offerFilterActive]}><Text style={[styles.offerFilterText, activeOffer === filter && styles.offerFilterTextActive]}>{filter}</Text></Pressable>)}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.offerCards}>
          {visibleOffers.map((offer, index) => {
            const isSaved = savedItems.some((item) => item.id === offer.id);
            return (
              <View key={offer.id} style={styles.offerCard}>
                <View style={[styles.offerIcon, { backgroundColor: index % 2 ? '#FFF0DC' : '#E8F6FC' }]}><Text style={styles.offerEmoji}>{offer.emoji}</Text></View>
                <Text style={styles.offerTitle}>{offer.name}</Text>
                <Text style={styles.offerValue}>{offer.location || 'Ưu đãi minh họa'}</Text>
                <Text style={styles.offerDetail}>{offer.detail}</Text>
                <Pressable onPress={() => { void saveItem({ id: offer.id, type: 'offer', name: offer.name, detail: `${offer.location} · ${offer.detail}`, priceVnd: offer.priceVnd, emoji: offer.emoji, route: '/deals' }); }} style={styles.claimButton}><Text style={styles.claimText}>{isSaved ? 'Đã lưu ✓' : 'Lưu ưu đãi'}</Text></Pressable>
              </View>
            );
          })}
        </ScrollView>
        {notice ? <Text style={styles.notice}>{notice}</Text> : contentError ? <Text style={styles.notice}>{contentError}</Text> : null}

        <View style={styles.contentHeading}><View><Text style={styles.sectionTitle}>🔥 Đề xuất tuyệt vời</Text><Text style={styles.sectionSubtitle}>Gợi ý hoàn hảo cho chuyến đi trọn vẹn</Text></View></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {RECOMMENDATION_FILTERS.map((filter) => <Pressable key={filter} onPress={() => setActiveRecommendation(filter)} style={[styles.filterChip, activeRecommendation === filter && styles.filterChipActive]}><Text style={[styles.filterText, activeRecommendation === filter && styles.filterTextActive]}>{filter}</Text></Pressable>)}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recommendationCards}>
          {visibleRecommendations.map((item) => {
            const type = item.type === 'hotel' ? 'hotel' : 'activity';
            const itemId = `${type}-${item.id}`;
            const route = type === 'hotel' ? '/hotels' : '/catalog?service=activity';
            const isSaved = savedItems.some((saved) => saved.id === itemId);
            return (
              <View key={item.id} style={styles.recommendationCard}>
                <Pressable onPress={() => router.push(route as never)} style={[styles.recommendationArt, { backgroundColor: item.type === 'hotel' ? '#DDF4F7' : '#FFF0D7' }]}>{item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.recommendationImage} /> : <Text style={styles.recommendationEmoji}>{item.emoji}</Text>}</Pressable>
                <Pressable onPress={() => { void saveItem({ id: itemId, type, name: item.name, detail: item.location, priceVnd: item.priceVnd, emoji: item.emoji, route }); }} style={styles.recommendationSave} accessibilityRole="button"><Text style={[styles.recommendationSaveText, isSaved && styles.recommendationSavedText]}>{isSaved ? '♥' : '♡'}</Text></Pressable>
                <Text numberOfLines={2} style={styles.recommendationTitle}>{item.name}</Text>
                <Text style={styles.recommendationDetail}>{item.location}</Text>
                <Text style={styles.recommendationPrice}>{new Intl.NumberFormat('vi-VN').format(item.priceVnd)} ₫</Text>
              </View>
            );
          })}
        </ScrollView>
        <Pressable onPress={() => router.push('/catalog?service=all')} style={styles.moreButton}><Text style={styles.moreButtonText}>Xem thêm dịch vụ</Text></Pressable>

        <View style={styles.contentHeading}><View><Text style={styles.sectionTitle}>Điểm đến & sân bay</Text><Text style={styles.sectionSubtitle}>{visibleDestinations.length} điểm · chọn để tìm chuyến bay mẫu</Text></View><View style={styles.sampleTag}><Text style={styles.sampleTagText}>VÉ MẪU</Text></View></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((filter) => <Pressable key={filter} onPress={() => setActiveFilter(filter)} style={[styles.filterChip, activeFilter === filter && styles.filterChipActive]}><Text style={[styles.filterText, activeFilter === filter && styles.filterTextActive]}>{filter}</Text></Pressable>)}
        </ScrollView>
        <View style={styles.destinationGrid}>
          {visibleDestinations.map((destination) => (
            <Pressable key={destination.code} onPress={() => searchDestination(destination.code)} style={[styles.destinationCard, { width: responsive.isDesktop ? '23.5%' : responsive.isTablet ? '31.5%' : '48%', flexBasis: responsive.isDesktop ? '23.5%' : responsive.isTablet ? '31.5%' : '48%' }]}>
              <View style={styles.artwork}>
                {destination.imageUrl ? <Image source={{ uri: destination.imageUrl }} style={styles.destinationImage} resizeMode="cover" accessibilityLabel={`Ảnh ${destination.name}`} /> : <Text style={styles.destinationImageMissing}>Chưa có ảnh địa điểm</Text>}
              </View>
              <ImageCredit attribution={destination.imageAttribution} sourceUrl={destination.imageSourceUrl} />
              <View style={styles.destinationCopy}><Text style={styles.destinationName}>{destination.name}</Text><Text style={styles.destinationCaption}>{destination.airport}</Text><View style={styles.fareRow}><Text style={styles.fareLabel}>{destination.type}</Text><Text style={styles.fare}>{destination.code}</Text></View></View>
            </Pressable>
          ))}
        </View>

        <View style={styles.tipCard}>
          <View style={styles.tipIcon}><Text style={styles.tipGlyph}>✦</Text></View>
          <View style={styles.tipCopy}><Text style={styles.tipTitle}>Chọn ngày linh hoạt</Text><Text style={styles.tipDescription}>Thử đổi ngày đi để so sánh khung giờ và mức giá của các chuyến bay mẫu.</Text></View>
        </View>
        <Text style={styles.disclaimer}>Danh sách điểm đến dùng để tham khảo. Chuyến bay, hãng và giá trong app là dữ liệu mô phỏng, không phải lịch bán vé trực tiếp.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 17, paddingBottom: 42 },
  header: { marginBottom: 17 },
  kicker: { color: '#008FD3', fontSize: 8, letterSpacing: 1.05, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 29, lineHeight: 34, letterSpacing: -0.7, fontWeight: '900', marginTop: 7 },
  subtitle: { color: '#8394A1', fontSize: 10, lineHeight: 16, marginTop: 7, maxWidth: 310 },
  featureCard: { minHeight: 182, borderRadius: 22, backgroundColor: '#087DB4', padding: 17, overflow: 'hidden', justifyContent: 'center' },
  featureCircleA: { position: 'absolute', right: -35, top: -80, width: 210, height: 210, borderRadius: 110, backgroundColor: '#FFFFFF', opacity: 0.08 },
  featureCircleB: { position: 'absolute', right: 43, bottom: -98, width: 170, height: 170, borderRadius: 90, backgroundColor: '#39B8D5', opacity: 0.35 },
  featureCopy: { zIndex: 2, maxWidth: '72%' },
  featureTag: { color: '#C9F3FF', fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  featureTitle: { color: '#FFFFFF', fontSize: 23, lineHeight: 27, fontWeight: '900', marginTop: 7 },
  featureBody: { color: '#D8F3FD', fontSize: 9, lineHeight: 14, marginTop: 6 },
  featureButton: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8, marginTop: 11 },
  featureButtonText: { color: '#087EB6', fontSize: 9, fontWeight: '900' },
  featureEmoji: { position: 'absolute', right: 16, top: 48, fontSize: 66 },
  featureImage: { position: 'absolute', right: 12, top: 15, width: 110, height: 145, borderRadius: 16 },
  contentHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 23, marginBottom: 11 },
  filters: { gap: 8, paddingBottom: 12 },
  filterChip: { borderRadius: 10, borderWidth: 1, borderColor: '#E3EBF0', backgroundColor: '#FFFFFF', paddingHorizontal: 11, paddingVertical: 8 },
  filterChipActive: { backgroundColor: '#E7F6FC', borderColor: '#B9E6F6' },
  filterText: { color: '#788A98', fontSize: 9, fontWeight: '800' },
  filterTextActive: { color: '#087FB7' },
  sectionTitle: { color: '#18334A', fontSize: 15, fontWeight: '900' },
  sectionSubtitle: { color: '#8999A5', fontSize: 9, marginTop: 3 },
  sampleTag: { backgroundColor: '#FFF0DC', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5 },
  sampleTagText: { color: '#AD751C', fontSize: 7, letterSpacing: 0.5, fontWeight: '900' },
  seeAll: { color: '#008FD3', fontSize: 17, fontWeight: '900' },
  offerFilters: { gap: 8, paddingBottom: 10 },
  offerFilter: { borderRadius: 18, backgroundColor: '#F3F6F8', paddingHorizontal: 12, paddingVertical: 8 },
  offerFilterActive: { backgroundColor: '#008FD3' },
  offerFilterText: { color: '#718797', fontSize: 9, fontWeight: '800' },
  offerFilterTextActive: { color: '#FFFFFF' },
  offerCards: { gap: 9, paddingBottom: 2 },
  offerCard: { width: 218, minHeight: 157, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, padding: 11 },
  offerIcon: { width: 35, height: 35, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  offerEmoji: { color: '#008FD3', fontSize: 18, fontWeight: '900' },
  offerTitle: { color: '#203D53', fontSize: 10, fontWeight: '900', marginTop: 8 },
  offerValue: { color: '#E26C35', fontSize: 9, fontWeight: '900', marginTop: 4 },
  offerDetail: { color: '#8797A3', fontSize: 8, marginTop: 4 },
  claimButton: { alignSelf: 'flex-start', borderRadius: 9, backgroundColor: '#E8F6FC', paddingHorizontal: 10, paddingVertical: 7, marginTop: 8 },
  claimText: { color: '#008FD3', fontSize: 8, fontWeight: '900' },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 9, padding: 8, fontSize: 8, lineHeight: 12, marginTop: 8 },
  recommendationCards: { gap: 10, paddingBottom: 2 },
  recommendationCard: { position: 'relative', width: 172, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 15, overflow: 'hidden', paddingBottom: 9 },
  recommendationArt: { height: 101, alignItems: 'center', justifyContent: 'center' },
  recommendationEmoji: { fontSize: 45 },
  recommendationImage: { width: '100%', height: '100%', position: 'absolute' },
  recommendationSave: { position: 'absolute', top: 8, right: 8, width: 29, height: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderRadius: 9 },
  recommendationSaveText: { color: '#718595', fontSize: 18, fontWeight: '800' },
  recommendationSavedText: { color: '#E05A62' },
  recommendationTitle: { color: '#203D53', fontSize: 10, lineHeight: 14, fontWeight: '900', marginHorizontal: 9, marginTop: 8, minHeight: 28 },
  recommendationDetail: { color: '#8797A3', fontSize: 8, marginHorizontal: 9, marginTop: 4 },
  recommendationPrice: { color: '#E26C35', fontSize: 10, fontWeight: '900', marginHorizontal: 9, marginTop: 7 },
  moreButton: { minHeight: 42, borderRadius: 11, backgroundColor: '#087EB6', alignItems: 'center', justifyContent: 'center', marginTop: 11 },
  moreButtonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  destinationGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  destinationCard: { flexGrow: 0, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6EDF2', padding: 8 },
  artwork: { height: 116, borderRadius: 11, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative', backgroundColor: '#EAF2F7' },
  destinationImage: { width: '100%', height: '100%' },
  destinationImageMissing: { color: '#8094A4', fontSize: 9, fontWeight: '700', textAlign: 'center' },
  destinationCopy: { paddingHorizontal: 3, paddingBottom: 3 },
  destinationName: { color: '#203D53', fontSize: 12, fontWeight: '900', marginTop: 8 },
  destinationCaption: { color: '#8596A3', fontSize: 8, marginTop: 3 },
  fareRow: { flexDirection: 'row', gap: 4, alignItems: 'baseline', marginTop: 8 },
  fareLabel: { color: '#8797A3', fontSize: 8 },
  fare: { color: '#E16D38', fontSize: 10, fontWeight: '900' },
  tipCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#EAF6FC', borderRadius: 15, padding: 12, marginTop: 17 },
  tipIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  tipGlyph: { color: '#008FD3', fontSize: 19, fontWeight: '900' },
  tipCopy: { flex: 1 },
  tipTitle: { color: '#20465E', fontSize: 10, fontWeight: '900' },
  tipDescription: { color: '#708999', fontSize: 8, lineHeight: 13, marginTop: 4 },
  disclaimer: { color: '#8D9BA5', fontSize: 8, lineHeight: 13, textAlign: 'center', marginTop: 14 },
});
