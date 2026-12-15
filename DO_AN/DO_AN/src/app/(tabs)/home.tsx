import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { CITIES } from '@/lib/travel-data';
import { TourPreviewSection } from '@/components/tour-preview-section';
import { ImageCredit } from '@/components/image-credit';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { toggleSavedTravelItem, useSavedTravelItems, type SavedTravelItem } from '@/lib/travel-extras';
import { useCatalogContent } from '@/lib/use-catalog-content';

const BLUE = '#008FD3';
const INK = '#18334A';
const FEATURED_CITY_CODES = ['DAD', 'PQC', 'CXR', 'SIN', 'BKK'];
const DEFAULT_HOME_BANNER = {
  name: 'Chọn chuyến đi theo cách của bạn',
  location: 'HUYCO TRAVEL · CHUYẾN BAY',
  detail: 'Xem các chuyến, mở chi tiết rồi tiếp tục đặt vé.',
  emoji: '✈',
  imageUrl: '',
};
const DEFAULT_HOME_OFFERS = [
  { id: 'offer-activity-new', name: 'Ưu đãi trải nghiệm mới', location: 'Vé vui chơi', detail: 'Lưu ưu đãi demo vào mục Đã lưu', priceVnd: 0, emoji: '✦', imageUrl: '' },
  { id: 'offer-hotel-room', name: 'Tiết kiệm khi đặt phòng', location: 'Khách sạn', detail: 'Lưu ưu đãi demo vào mục Đã lưu', priceVnd: 0, emoji: '🏨', imageUrl: '' },
  { id: 'offer-flight-early', name: 'Lên kế hoạch bay sớm', location: 'Vé máy bay', detail: 'Lưu ưu đãi demo vào mục Đã lưu', priceVnd: 0, emoji: '✈', imageUrl: '' },
];

export default function HomeScreen() {
  const responsive = useResponsiveLayout();
  const savedItems = useSavedTravelItems();
  const { items: managedItems, loading: contentLoading, error: contentError } = useCatalogContent();
  const [globalSearch, setGlobalSearch] = useState('');
  const [offerNotice, setOfferNotice] = useState('');
  const homeBanner = managedItems.find((item) => item.type === 'banner' && item.category === 'home')
    || (contentLoading || contentError ? DEFAULT_HOME_BANNER : undefined);
  const destinations = contentLoading || contentError
    ? FEATURED_CITY_CODES.map((code) => CITIES.find((city) => city.code === code)).filter((city) => city !== undefined).map((city) => ({ ...city, imageUrl: '', imageAttribution: '', imageSourceUrl: '', imageLicense: '' }))
    : managedItems.filter((item) => item.type === 'destination' && item.featured).map((item) => ({
      name: item.name, code: item.code || '', airport: item.detail, region: item.location, type: item.category, emoji: item.emoji, imageUrl: item.imageUrl,
      imageAttribution: item.imageAttribution, imageSourceUrl: item.imageSourceUrl, imageLicense: item.imageLicense,
    }));
  const managedOffers = contentLoading || contentError
    ? DEFAULT_HOME_OFFERS
    : managedItems.filter((item) => item.type === 'offer').slice(0, 3);
  const openFlightCatalog = () => router.push('/flight-catalog');

  const saveOffer = async (item: SavedTravelItem) => {
    try {
      const saved = await toggleSavedTravelItem(item);
      setOfferNotice(saved ? `Đã lưu ưu đãi ${item.name} vào mục Đã lưu.` : `Đã bỏ lưu ưu đãi ${item.name}.`);
    } catch (error) {
      setOfferNotice(error instanceof Error ? error.message : 'Không thể cập nhật ưu đãi.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.logo}><Text style={styles.logoGlyph}>✈</Text></View>
            <View><Text style={styles.brandName}>Huyco Travel</Text><Text style={styles.brandMeta}>ĐI ĐÂU CŨNG DỄ</Text></View>
          </View>
          <Pressable onPress={() => router.push('/bookings')} style={styles.notification} accessibilityRole="button" accessibilityLabel="Vé đã đặt">
            <Text style={styles.notificationGlyph}>♧</Text><View style={styles.notificationDot} />
          </Pressable>
        </View>

        {homeBanner ? (
          <View style={styles.hero}>
            <View style={styles.heroDecorOne} /><View style={styles.heroDecorTwo} />
            <View style={styles.heroContent}>
              <Text style={styles.heroTag}>{homeBanner.location}</Text>
              <Text style={styles.heroTitle}>{homeBanner.name}</Text>
              <Text style={styles.heroCaption}>{homeBanner.detail}</Text>
              <Pressable onPress={openFlightCatalog} style={styles.heroButton} accessibilityRole="button">
                <Text style={styles.heroButtonText}>Khám phá chuyến bay  ›</Text>
              </Pressable>
            </View>
            {homeBanner.imageUrl ? <Image source={{ uri: homeBanner.imageUrl }} style={styles.heroImage} /> : <Text style={styles.heroPlane}>{homeBanner.emoji}</Text>}
            <View style={styles.heroCloud}><Text style={styles.cloudEmoji}>☁</Text></View>
          </View>
        ) : null}

        <View style={styles.serviceGrid}>
          {[
            { icon: '▦', title: 'Khách sạn', caption: 'Lưu trú', route: '/hotels', tone: '#E8F6FC' },
            { icon: '✈', title: 'Máy bay', caption: 'Trong nước & quốc tế', route: '/flight-catalog', tone: '#DDF5FA' },
            { icon: '✂', title: 'Hoạt động', caption: 'Vé vui chơi', route: '/catalog?service=activity', tone: '#FCE8E8' },
            { icon: '🚆', title: 'Tàu hỏa', caption: 'Vé tàu', route: '/catalog?service=train', tone: '#FFF0D7' },
            { icon: '🚌', title: 'Xe khách', caption: 'Vé liên tỉnh', route: '/catalog?service=bus', tone: '#E8F6EA' },
            { icon: '🛳', title: 'Du thuyền', caption: 'Tour trên biển', route: '/catalog?service=cruise', tone: '#E4F6F7' },
            { icon: '🧳', title: 'Combo', caption: 'Tiết kiệm hơn', route: '/catalog?service=package', tone: '#F2E9FA' },
            { icon: '⌖', title: 'Tour', caption: 'Trải nghiệm trọn gói', route: '/tours', tone: '#EAF7EF' },
            { icon: '🚐', title: 'Đưa đón', caption: 'Xe sân bay', route: '/transport', tone: '#E5F3FA' },
            { icon: '›', title: 'Xem thêm', caption: 'Tất cả dịch vụ', route: '/catalog?service=all', tone: '#F0F2F4' },
          ].map((service) => (
            <Pressable
              key={service.title}
              onPress={() => router.push(service.route as never)}
              style={styles.serviceItem}
              accessibilityRole="button"
            >
              <View style={[styles.serviceIcon, { backgroundColor: service.tone }]}><Text style={styles.serviceIconText}>{service.icon}</Text></View>
              <Text style={styles.serviceTitle}>{service.title}</Text>
              <Text style={styles.serviceCaption}>{service.caption}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.globalSearch}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput value={globalSearch} onChangeText={setGlobalSearch} onSubmitEditing={() => router.push({ pathname: '/catalog', params: { service: 'all', search: globalSearch } })} placeholder="Tìm khách sạn, hoạt động, điểm đến..." placeholderTextColor="#8B9AA5" style={styles.globalSearchInput} returnKeyType="search" accessibilityLabel="Tìm kiếm dịch vụ du lịch" />
          <Pressable onPress={() => router.push({ pathname: '/catalog', params: { service: 'all', search: globalSearch } })} style={styles.globalSearchButton}><Text style={styles.globalSearchButtonText}>Tìm</Text></Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionTitle}>Ưu đãi có hạn</Text><Text style={styles.sectionSub}>Lưu ưu đãi demo để xem lại sau</Text></View>
          <Pressable onPress={() => router.push('/deals')} accessibilityRole="button"><Text style={styles.seeAll}>Tất cả ›</Text></Pressable>
        </View>
        {offerNotice ? <Text style={styles.offerNotice}>{offerNotice}</Text> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.offerRow}>
          {managedOffers.map((offer, index) => {
            const isSaved = savedItems.some((item) => item.id === offer.id);
            return (
              <View key={offer.id} style={styles.offerCard}>
                <View style={[styles.offerIcon, { backgroundColor: ['#FCE9E8', '#E4F6F4', '#E8F3FC'][index] }]}>{offer.imageUrl ? <Image source={{ uri: offer.imageUrl }} style={styles.offerImage} /> : <Text style={styles.offerGlyph}>{offer.emoji}</Text>}</View>
                <View style={styles.offerCopy}>
                  <Text style={styles.offerCategory}>{offer.location || 'Ưu đãi'}</Text>
                  <Text style={styles.offerValue}>{offer.name}</Text>
                  <Text style={styles.offerDetail}>{offer.detail}</Text>
                  <Pressable onPress={() => { void saveOffer({ id: offer.id, type: 'offer', name: offer.name, detail: `${offer.location} · ${offer.detail}`, priceVnd: offer.priceVnd, emoji: offer.emoji, route: '/deals' }); }} style={styles.claimButton} accessibilityRole="button">
                    <Text style={styles.claimText}>{isSaved ? 'Đã lưu ✓' : 'Lưu ưu đãi'}</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionTitle}>Điểm đến được yêu thích</Text><Text style={styles.sectionSub}>Một chút cảm hứng cho chuyến đi tiếp theo</Text></View>
          <Pressable onPress={() => router.push('/deals')}><Text style={styles.seeAll}>Xem tất cả</Text></Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.destinations}>
          {destinations.map((destination) => {
            const savedId = `destination-${destination.code}`;
            const isSaved = savedItems.some((item) => item.id === savedId);
            return (
              <View key={destination.code} style={[styles.destinationWrap, responsive.isTablet && styles.destinationCardWide]}>
                <Pressable onPress={() => router.push({ pathname: '/flight-catalog', params: { search: destination.code } })} style={styles.destinationCard}>
                  <View style={styles.destinationArtwork}>
                    {destination.imageUrl
                      ? <Image source={{ uri: destination.imageUrl }} style={styles.destinationPhoto} resizeMode="cover" accessibilityLabel={`Ảnh ${destination.name}`} />
                      : <Text style={styles.destinationPlaceholder}>Chưa có ảnh địa điểm</Text>}
                  </View>
                  <ImageCredit attribution={destination.imageAttribution} sourceUrl={destination.imageSourceUrl} />
                  <Text style={styles.destinationName}>{destination.name}</Text><Text style={styles.destinationCaption}>{destination.airport}</Text>
                  <Text style={styles.destinationPrice}>{destination.type} · vé mẫu</Text>
                </Pressable>
                <Pressable onPress={() => { void saveOffer({ id: savedId, type: 'destination', name: destination.name, detail: destination.airport, priceVnd: 0, emoji: '📍', imageUrl: destination.imageUrl, imageAttribution: destination.imageAttribution, imageSourceUrl: destination.imageSourceUrl, imageLicense: destination.imageLicense, route: `/flight-catalog?search=${encodeURIComponent(destination.code)}` }); }} style={styles.destinationSave} accessibilityRole="button" accessibilityLabel={isSaved ? `Bỏ lưu ${destination.name}` : `Lưu ${destination.name}`}>
                  <Text style={[styles.destinationSaveText, isSaved && styles.destinationSavedText]}>{isSaved ? '♥' : '♡'}</Text>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>

        <TourPreviewSection />

        <View style={styles.perkCard}>
          <View style={styles.perkIcon}><Text style={styles.perkIconText}>✦</Text></View>
          <View style={styles.perkCopy}><Text style={styles.perkTitle}>Mỗi chuyến đi, thêm một điều hay</Text><Text style={styles.perkDescription}>Lưu hành trình và xem lại mã đặt chỗ ngay trên điện thoại.</Text></View>
          <Text style={styles.perkArrow}>›</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 8, paddingBottom: 46 },
  serviceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  serviceItem: { flexGrow: 1, flexBasis: '18%', minWidth: 56, minHeight: 86, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF3', borderRadius: 16, paddingHorizontal: 4, paddingVertical: 8 },
  serviceIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  serviceIconText: { color: '#087FB7', fontSize: 20, fontWeight: '900' },
  serviceTitle: { color: INK, fontSize: 10, fontWeight: '900', textAlign: 'center' },
  serviceCaption: { color: '#8797A3', fontSize: 7, lineHeight: 10, marginTop: 3, textAlign: 'center' },
  globalSearch: { minHeight: 47, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 16, paddingHorizontal: 11, marginBottom: 13 },
  searchIcon: { color: '#8B9AA5', fontSize: 21 },
  globalSearchInput: { flex: 1, minHeight: 42, color: INK, fontSize: 10 },
  globalSearchButton: { backgroundColor: '#E8F6FC', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  globalSearchButtonText: { color: BLUE, fontSize: 9, fontWeight: '900' },
  heroBookingLayout: { gap: 0 },
  heroBookingLayoutWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 18, marginBottom: 18 },
  topBar: { minHeight: 58, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE },
  logoGlyph: { color: '#FFFFFF', fontSize: 22, transform: [{ rotate: '-15deg' }] },
  brandName: { color: INK, fontSize: 18, fontWeight: '900', letterSpacing: -0.3 },
  brandMeta: { color: '#8194A5', fontSize: 8, fontWeight: '900', letterSpacing: 1.3, marginTop: 2 },
  notification: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6EDF3', alignItems: 'center', justifyContent: 'center' },
  notificationGlyph: { color: INK, fontSize: 22 },
  notificationDot: { position: 'absolute', right: 10, top: 9, width: 7, height: 7, borderRadius: 4, backgroundColor: '#FF8660' },
  hero: { minHeight: 174, borderRadius: 24, backgroundColor: '#087EB6', overflow: 'hidden', justifyContent: 'center', padding: 22, marginBottom: 16 },
  heroWide: { flex: 0.82, minHeight: 320, marginBottom: 0 },
  heroDecorOne: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: '#FFFFFF', opacity: 0.06, right: -35, top: -110 },
  heroDecorTwo: { position: 'absolute', width: 150, height: 150, borderRadius: 80, backgroundColor: '#37B5E5', opacity: 0.28, right: 18, bottom: -92 },
  heroContent: { zIndex: 2, maxWidth: '73%' },
  heroTag: { color: '#C7F1FF', fontSize: 9, letterSpacing: 1.05, fontWeight: '900' },
  heroTitle: { color: '#FFFFFF', fontSize: 25, lineHeight: 31, letterSpacing: -0.5, fontWeight: '900', marginTop: 8 },
  heroCaption: { color: '#D8F4FE', fontSize: 11, fontWeight: '600', marginTop: 7 },
  heroButton: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 9, marginTop: 13 },
  heroButtonText: { color: '#087FB7', fontSize: 9, fontWeight: '900' },
  heroPlane: { position: 'absolute', right: 26, top: 49, color: '#FFFFFF', fontSize: 50, transform: [{ rotate: '-12deg' }] },
  heroImage: { width: 100, height: 100, borderRadius: 16, position: 'absolute', right: 12, top: 26 },
  heroCloud: { position: 'absolute', right: 63, bottom: 22 },
  cloudEmoji: { color: '#BFEAFF', fontSize: 33 },
  bookingCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 17, borderWidth: 1, borderColor: '#E7EDF3', shadowColor: '#18334A', shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  bookingCardWide: { flex: 1.18 },
  bookingTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 },
  bookingTitle: { color: INK, fontSize: 19, fontWeight: '900', letterSpacing: -0.35 },
  bookingSub: { color: '#8393A1', fontSize: 11, marginTop: 4 },
  ticketIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#EAF7FC', alignItems: 'center', justifyContent: 'center' },
  ticketGlyph: { color: BLUE, fontSize: 29, fontWeight: '900', transform: [{ rotate: '-30deg' }] },
  tripToggle: { alignSelf: 'flex-start', flexDirection: 'row', backgroundColor: '#F1F6F9', padding: 4, borderRadius: 12, marginBottom: 14 },
  tripOption: { minHeight: 34, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 9 },
  tripOptionActive: { backgroundColor: '#FFFFFF', shadowColor: INK, shadowOpacity: 0.08, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  tripOptionText: { color: '#748797', fontSize: 11, fontWeight: '700' },
  tripOptionTextActive: { color: BLUE, fontWeight: '900' },
  routeBox: { borderRadius: 15, borderWidth: 1, borderColor: '#DFE8EE', paddingHorizontal: 13, marginBottom: 9, position: 'relative' },
  routeField: { paddingTop: 11, paddingBottom: 9, paddingRight: 42 },
  routeFieldBottom: { borderTopWidth: 1, borderTopColor: '#E7EDF2' },
  fieldLabel: { color: '#899AA8', fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  cityInput: { color: INK, fontSize: 15, fontWeight: '800', paddingVertical: 4, paddingHorizontal: 0, minHeight: 28 },
  airportHint: { color: '#97A6B2', fontSize: 10 },
  swapButton: { position: 'absolute', right: 12, top: '50%', marginTop: -19, zIndex: 3, width: 37, height: 37, borderRadius: 13, borderWidth: 1, borderColor: '#DCE9F0', backgroundColor: '#F6FBFD', alignItems: 'center', justifyContent: 'center' },
  swapGlyph: { color: BLUE, fontSize: 22, fontWeight: '700' },
  citySuggestions: { gap: 7, paddingBottom: 13, paddingTop: 2 },
  suggestionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 9, marginBottom: 6 },
  suggestionTitle: { color: '#496477', fontSize: 9, fontWeight: '900' },
  suggestionCount: { color: '#91A1AD', fontSize: 8 },
  suggestionClose: { color: BLUE, fontSize: 9, fontWeight: '900', padding: 5 },
  suggestionEmpty: { color: '#A36C38', fontSize: 9, paddingBottom: 12 },
  cityChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#E5EDF3', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#FFFFFF' },
  cityChipActive: { backgroundColor: '#E9F7FC', borderColor: '#B9E6F6' },
  cityChipText: { color: '#657C8D', fontSize: 10, fontWeight: '700' },
  cityChipEmoji: { fontSize: 15 },
  cityChipTextActive: { color: '#087FB7' },
  dateGrid: { flexDirection: 'row', gap: 9, marginBottom: 11 },
  dateControl: { flex: 1, minHeight: 60, borderWidth: 1, borderColor: '#DFE8EE', borderRadius: 13, paddingHorizontal: 11, paddingVertical: 9, justifyContent: 'space-between' },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateArrow: { color: BLUE, fontSize: 21, fontWeight: '800', paddingHorizontal: 5, lineHeight: 23 },
  dateArrowDisabled: { color: '#CBD6DD' },
  dateValue: { color: INK, fontSize: 12, fontWeight: '800' },
  travelersRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#E8EEF2', borderBottomWidth: 1, borderBottomColor: '#E8EEF2' },
  travelerInfo: { gap: 4 },
  travelerValue: { color: INK, fontSize: 12, fontWeight: '800' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepperButton: { width: 29, height: 29, borderRadius: 10, borderColor: '#BFE4F1', borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3FAFD' },
  stepperDisabled: { opacity: 0.4 },
  stepperGlyph: { color: BLUE, fontSize: 18, fontWeight: '700', lineHeight: 21 },
  stepperCount: { color: INK, fontSize: 13, fontWeight: '900', minWidth: 12, textAlign: 'center' },
  travelOptionsSummary: { minHeight: 53, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#E8EEF2', marginTop: 4, paddingVertical: 8 },
  travelOptionsTitle: { color: '#496477', fontSize: 9, fontWeight: '900' },
  travelOptionsValue: { color: INK, fontSize: 11, fontWeight: '800', marginTop: 4 },
  travelOptionsToggle: { color: BLUE, fontSize: 8, fontWeight: '900' },
  travelOptionsBody: { backgroundColor: '#F8FBFD', borderRadius: 12, paddingHorizontal: 10, paddingBottom: 8 },
  cabinRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7, paddingTop: 12, paddingBottom: 4 },
  cabinLabel: { color: '#718595', fontSize: 10, fontWeight: '800', marginRight: 3 },
  cabinPill: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10, borderWidth: 1, borderColor: '#E1E9EF' },
  cabinPillActive: { backgroundColor: '#EAF7FC', borderColor: '#B7E3F4' },
  cabinPillText: { color: '#718595', fontSize: 10, fontWeight: '700' },
  cabinPillTextActive: { color: '#087FB7', fontWeight: '900' },
  notice: { color: '#B6443C', backgroundColor: '#FFF0EE', borderRadius: 10, padding: 10, marginTop: 8, fontSize: 11, lineHeight: 17 },
  searchButton: { minHeight: 49, backgroundColor: BLUE, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, marginTop: 13 },
  searchGlyph: { color: '#FFFFFF', fontSize: 21, fontWeight: '500' },
  searchButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  buttonPressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
  demoHint: { color: '#91A0AC', fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 9 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 12 },
  sectionTitle: { color: INK, fontSize: 16, fontWeight: '900', letterSpacing: -0.25 },
  sectionSub: { color: '#8A9AA7', fontSize: 10, marginTop: 4 },
  seeAll: { color: BLUE, fontSize: 10, fontWeight: '900' },
  offerNotice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 9, padding: 8, fontSize: 8, lineHeight: 12, marginBottom: 8 },
  offerRow: { gap: 9, paddingBottom: 2 },
  offerCard: { width: 264, minHeight: 117, flexDirection: 'row', alignItems: 'flex-start', gap: 9, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6EDF2', borderRadius: 15, padding: 10 },
  offerIcon: { width: 37, height: 37, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  offerGlyph: { color: BLUE, fontSize: 18, fontWeight: '900' },
  offerImage: { width: '100%', height: '100%', borderRadius: 12 },
  offerCopy: { flex: 1 },
  offerCategory: { color: '#718595', fontSize: 7, fontWeight: '800' },
  offerValue: { color: INK, fontSize: 11, fontWeight: '900', marginTop: 4 },
  offerDetail: { color: '#8193A3', fontSize: 7, marginTop: 3 },
  claimButton: { alignSelf: 'flex-start', backgroundColor: '#E7F5FC', borderRadius: 9, paddingHorizontal: 11, paddingVertical: 6, marginTop: 8 },
  claimText: { color: BLUE, fontSize: 8, fontWeight: '900' },
  destinations: { gap: 11, paddingBottom: 3 },
  destinationWrap: { width: 175, position: 'relative' },
  destinationCard: { width: '100%', borderRadius: 18, padding: 9, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8EEF3' },
  destinationCardWide: { width: 210 },
  destinationSave: { position: 'absolute', top: 16, right: 16, width: 29, height: 29, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  destinationSaveText: { color: '#718595', fontSize: 18, fontWeight: '800' },
  destinationSavedText: { color: '#E05A62' },
  destinationArtwork: { height: 102, borderRadius: 13, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#EAF2F7' },
  destinationPhoto: { width: '100%', height: '100%' },
  destinationPlaceholder: { color: '#8094A4', fontSize: 9, fontWeight: '700', textAlign: 'center' },
  destinationName: { color: INK, fontSize: 13, fontWeight: '900', marginTop: 9 },
  destinationCaption: { color: '#8393A1', fontSize: 10, marginTop: 3 },
  destinationPrice: { color: BLUE, fontSize: 10, fontWeight: '900', marginTop: 8, marginBottom: 2 },
  perkCard: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: '#EAF6FC', borderRadius: 17, marginTop: 17, gap: 11 },
  perkIcon: { width: 36, height: 36, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  perkIconText: { color: BLUE, fontSize: 20, fontWeight: '900' },
  perkCopy: { flex: 1 },
  perkTitle: { color: INK, fontSize: 11, fontWeight: '900' },
  perkDescription: { color: '#71899A', fontSize: 9, lineHeight: 14, marginTop: 4 },
  perkArrow: { color: BLUE, fontSize: 25, fontWeight: '500' },
});
