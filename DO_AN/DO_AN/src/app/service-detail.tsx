import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

import { createLocalTravelBooking, toggleSavedTravelItem, useSavedTravelItems } from '@/lib/travel-extras';
import { formatTravelDate } from '@/lib/travel-data';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { ServiceReviews } from '@/components/service-reviews';

type ServiceType = 'hotel' | 'transfer' | 'activity' | 'train' | 'bus' | 'cruise' | 'package';

const SERVICE_DETAILS: Record<ServiceType, { label: string; description: string; highlights: string[]; tone: string }> = {
  hotel: {
    label: 'Khách sạn',
    description: 'Xem trước thông tin lưu trú, ngày đi và số khách trước khi tạo yêu cầu.',
    highlights: ['Thông tin khu vực lưu trú', 'Giá tham khảo theo đêm', 'Yêu cầu được lưu trong ứng dụng'],
    tone: '#DDF4F7',
  },
  transfer: {
    label: 'Đưa đón',
    description: 'Xem thông tin tuyến xe và ngày sử dụng trước khi gửi yêu cầu.',
    highlights: ['Tuyến đưa đón tham khảo', 'Chọn ngày sử dụng', 'Chưa xác nhận xe thật'],
    tone: '#E5F3FA',
  },
  activity: {
    label: 'Hoạt động',
    description: 'Tìm hiểu điểm tham quan và chọn ngày dự kiến trước khi gửi yêu cầu.',
    highlights: ['Thông tin địa điểm', 'Chọn ngày dự kiến', 'Vé chỉ là dữ liệu mô phỏng'],
    tone: '#FCE8E8',
  },
  train: {
    label: 'Tàu hỏa',
    description: 'Kiểm tra tuyến tàu tham khảo và ngày dự kiến trước khi gửi yêu cầu.',
    highlights: ['Thông tin hành trình', 'Chọn ngày dự kiến', 'Chưa có xác nhận chỗ thật'],
    tone: '#FFF0D7',
  },
  bus: {
    label: 'Xe khách',
    description: 'Xem trước tuyến xe và ngày đi dự kiến trước khi gửi yêu cầu.',
    highlights: ['Thông tin tuyến xe', 'Chọn ngày dự kiến', 'Chưa có xác nhận chỗ thật'],
    tone: '#E8F6EA',
  },
  cruise: {
    label: 'Du thuyền',
    description: 'Tìm hiểu trải nghiệm và chọn ngày dự kiến trước khi gửi yêu cầu.',
    highlights: ['Thông tin trải nghiệm', 'Chọn ngày dự kiến', 'Lịch trình chỉ mang tính tham khảo'],
    tone: '#E4F6F7',
  },
  package: {
    label: 'Combo',
    description: 'Xem nội dung combo và giá tham khảo trước khi gửi yêu cầu.',
    highlights: ['Thông tin dịch vụ đi kèm', 'Chọn ngày dự kiến', 'Giá chưa phải giá bán cuối cùng'],
    tone: '#F2E9FA',
  },
};

function param(value: string | string[] | undefined, fallback = '') {
  return Array.isArray(value) ? value[0] || fallback : value || fallback;
}

function localDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(value: string, count: number) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + count);
  return localDate(date);
}

function formatPrice(value: number) {
  return `${new Intl.NumberFormat('vi-VN').format(value)} ₫`;
}

export default function ServiceDetailScreen() {
  const responsive = useResponsiveLayout();
  const savedItems = useSavedTravelItems();
  const params = useLocalSearchParams<{
    service?: string;
    id?: string;
    name?: string;
    location?: string;
    detail?: string;
    price?: string;
    emoji?: string;
    imageUrl?: string;
    guests?: string;
    nights?: string;
  }>();
  const serviceValue = param(params.service, 'activity');
  const service = (Object.keys(SERVICE_DETAILS) as ServiceType[]).includes(serviceValue as ServiceType)
    ? serviceValue as ServiceType
    : 'activity';
  const details = SERVICE_DETAILS[service];
  const id = param(params.id);
  const name = param(params.name, 'Dịch vụ du lịch');
  const location = param(params.location, 'Thông tin địa điểm chưa có');
  const description = param(params.detail, details.description);
  const priceVnd = Math.max(0, Number(param(params.price, '0')) || 0);
  const emoji = param(params.emoji, service === 'hotel' ? '🏨' : '✦');
  const imageUrl = param(params.imageUrl);
  const isHotel = service === 'hotel';
  const [date, setDate] = useState(localDate(new Date()));
  const [quantity, setQuantity] = useState(Math.max(1, Math.min(12, Number(param(params.guests, '1')) || 1)));
  const [nights, setNights] = useState(Math.max(1, Math.min(30, Number(param(params.nights, '1')) || 1)));
  const [notice, setNotice] = useState('');
  const [created, setCreated] = useState(false);
  const savedId = id || `${service}-${name}`;
  const isSaved = savedItems.some((item) => item.id === savedId);
  const total = priceVnd * (isHotel ? nights : quantity);

  const toggleSaved = async () => {
    try {
      const saved = await toggleSavedTravelItem({
        id: savedId,
        type: service,
        name,
        detail: location,
        priceVnd,
        emoji,
        route: `/service-detail?service=${service}&id=${encodeURIComponent(savedId)}&name=${encodeURIComponent(name)}&location=${encodeURIComponent(location)}&detail=${encodeURIComponent(description)}&price=${priceVnd}&emoji=${encodeURIComponent(emoji)}&imageUrl=${encodeURIComponent(imageUrl)}`,
      });
      setNotice(saved ? 'Đã lưu vào mục Đã lưu.' : 'Đã bỏ lưu.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể cập nhật mục đã lưu.');
    }
  };

  const submitRequest = async () => {
    if (created) {
      router.push('/bookings');
      return;
    }
    try {
      const booking = await createLocalTravelBooking({
        type: service,
        title: name,
        detail: `${location} · ${formatTravelDate(date)} · ${isHotel ? `${nights} đêm · ${quantity} khách` : `${quantity} vé`}`,
        priceVnd: total,
      });
      setCreated(true);
      setNotice(`Đã tạo yêu cầu demo ${booking.id}. Chưa có giao dịch hoặc xác nhận dịch vụ thật.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể tạo yêu cầu demo.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.shell}>
        <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 920 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]} showsVerticalScrollIndicator={false}>
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Quay lại"><Text style={styles.backGlyph}>‹</Text></Pressable>
            <Text style={styles.topTitle}>Chi tiết dịch vụ</Text>
            <Pressable onPress={() => { void toggleSaved(); }} style={styles.iconButton} accessibilityRole="button" accessibilityLabel={isSaved ? 'Bỏ lưu dịch vụ' : 'Lưu dịch vụ'}>
              <Text style={[styles.saveGlyph, isSaved && styles.saveGlyphActive]}>{isSaved ? '♥' : '♡'}</Text>
            </Pressable>
          </View>

          <View style={[styles.hero, { backgroundColor: details.tone }]}>
            {imageUrl ? <Image source={{ uri: imageUrl }} style={styles.heroImage} /> : <Text style={styles.heroEmoji}>{emoji}</Text>}
            <View style={styles.galleryTag}><Text style={styles.galleryText}>Thông tin tham khảo</Text></View>
          </View>

          <View style={styles.titleCard}>
            <Text style={styles.category}>{details.label.toUpperCase()}</Text>
            <Text style={styles.title}>{name}</Text>
            <View style={styles.locationRow}><Text style={styles.locationIcon}>⌖</Text><Text style={styles.location}>{location}</Text></View>
            <Text style={styles.description}>{description}</Text>
          </View>

          <View style={styles.priceCard}>
            <View><Text style={styles.mutedLabel}>{isHotel ? 'GIÁ THAM KHẢO / ĐÊM' : 'GIÁ THAM KHẢO'}</Text><Text style={styles.price}>{formatPrice(priceVnd)}</Text></View>
            <Text style={styles.demoBadge}>DỊCH VỤ DEMO</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Điểm nổi bật</Text>
            {details.highlights.map((highlight) => (
              <View key={highlight} style={styles.highlightRow}><Text style={styles.check}>✓</Text><Text style={styles.highlightText}>{highlight}</Text></View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{isHotel ? 'Ngày ở và số khách' : 'Ngày và số lượng'}</Text>
            <View style={styles.datePicker}>
              <View style={styles.dateCopy}><Text style={styles.mutedLabel}>{isHotel ? 'NGÀY NHẬN PHÒNG' : 'NGÀY SỬ DỤNG'}</Text><Text style={styles.dateValue}>{formatTravelDate(date)}</Text></View>
              <View style={styles.dateActions}>
                <Pressable onPress={() => setDate((current) => current > localDate(new Date()) ? addDays(current, -1) : current)} style={styles.dateButton} accessibilityRole="button" accessibilityLabel="Ngày trước"><Text style={styles.stepGlyph}>−</Text></Pressable>
                <Pressable onPress={() => setDate((current) => addDays(current, 1))} style={styles.dateButton} accessibilityRole="button" accessibilityLabel="Ngày sau"><Text style={styles.stepGlyph}>+</Text></Pressable>
              </View>
            </View>
            <View style={styles.quantityRow}>
              <View><Text style={styles.quantityTitle}>{isHotel ? 'Số khách' : 'Số lượng'}</Text><Text style={styles.quantityHint}>{isHotel ? `${nights} đêm` : 'Có thể điều chỉnh trước khi gửi'}</Text></View>
              <View style={styles.stepper}>
                <Pressable onPress={() => setQuantity((value) => Math.max(1, value - 1))} style={styles.stepButton} accessibilityRole="button" accessibilityLabel="Giảm số lượng"><Text style={styles.stepGlyph}>−</Text></Pressable>
                <Text style={styles.quantityValue}>{quantity}</Text>
                <Pressable onPress={() => setQuantity((value) => Math.min(12, value + 1))} style={styles.stepButton} accessibilityRole="button" accessibilityLabel="Tăng số lượng"><Text style={styles.stepGlyph}>+</Text></Pressable>
              </View>
            </View>
            {isHotel ? (
              <View style={styles.quantityRow}>
                <View><Text style={styles.quantityTitle}>Số đêm</Text><Text style={styles.quantityHint}>Tối đa 30 đêm</Text></View>
                <View style={styles.stepper}>
                  <Pressable onPress={() => setNights((value) => Math.max(1, value - 1))} style={styles.stepButton} accessibilityRole="button" accessibilityLabel="Giảm số đêm"><Text style={styles.stepGlyph}>−</Text></Pressable>
                  <Text style={styles.quantityValue}>{nights}</Text>
                  <Pressable onPress={() => setNights((value) => Math.min(30, value + 1))} style={styles.stepButton} accessibilityRole="button" accessibilityLabel="Tăng số đêm"><Text style={styles.stepGlyph}>+</Text></Pressable>
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Lưu ý</Text>
            <Text style={styles.note}>Giá và thông tin trên màn hình chỉ dùng để trải nghiệm. Yêu cầu được lưu vào tài khoản khi đăng nhập, hoặc trên thiết bị cho khách; không xác nhận chỗ và không thu tiền.</Text>
          </View>
          <ServiceReviews serviceId={savedId} serviceType={service} />
          <Pressable onPress={() => router.push('/support')} style={styles.helpCard} accessibilityRole="button">
            <View style={styles.helpIcon}><Text style={styles.helpGlyph}>ⓘ</Text></View>
            <View style={styles.helpCopy}><Text style={styles.helpTitle}>Trung tâm trợ giúp</Text><Text style={styles.helpText}>Tìm câu trả lời về dịch vụ và yêu cầu demo.</Text></View>
            <Text style={styles.helpArrow}>›</Text>
          </Pressable>
          {notice ? <Text style={[styles.notice, created && styles.noticeSuccess]}>{notice}</Text> : null}
        </ScrollView>

        <View style={styles.bottomBar}>
          <View style={styles.totalCopy}><Text style={styles.mutedLabel}>TỔNG THAM KHẢO</Text><Text style={styles.total}>{formatPrice(total)}</Text></View>
          <Pressable onPress={() => { void submitRequest(); }} style={styles.primaryButton} accessibilityRole="button">
            <Text style={styles.primaryText}>{created ? 'Xem yêu cầu' : 'Gửi yêu cầu demo'}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  shell: { flex: 1 },
  page: { width: '100%', alignSelf: 'center', paddingTop: 8, paddingBottom: 20 },
  topBar: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  iconButton: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E3EBF0' },
  backGlyph: { color: '#18334A', fontSize: 28, lineHeight: 31, marginTop: -3 },
  topTitle: { color: '#18334A', fontSize: 13, fontWeight: '900' },
  saveGlyph: { color: '#6E8594', fontSize: 21, fontWeight: '800' },
  saveGlyphActive: { color: '#E05A62' },
  hero: { minHeight: 205, borderRadius: 21, alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  heroImage: { position: 'absolute', width: '100%', height: '100%' },
  heroEmoji: { fontSize: 86 },
  galleryTag: { position: 'absolute', right: 12, bottom: 12, backgroundColor: '#FFFFFF', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 6 },
  galleryText: { color: '#506B7D', fontSize: 8, fontWeight: '900' },
  titleCard: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#E5EDF2', padding: 15, marginTop: 11 },
  category: { color: '#008FD3', fontSize: 8, letterSpacing: 0.8, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 20, lineHeight: 27, fontWeight: '900', marginTop: 5 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  locationIcon: { color: '#008FD3', fontSize: 15 },
  location: { color: '#627C8E', fontSize: 10, fontWeight: '700', flex: 1 },
  description: { color: '#7C8F9D', fontSize: 10, lineHeight: 16, marginTop: 9 },
  priceCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#E5EDF2', padding: 13, marginTop: 10 },
  mutedLabel: { color: '#91A0AA', fontSize: 7, letterSpacing: 0.5, fontWeight: '900' },
  price: { color: '#E26C35', fontSize: 17, fontWeight: '900', marginTop: 3 },
  demoBadge: { color: '#56798D', backgroundColor: '#EAF6FC', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, fontSize: 7, fontWeight: '900' },
  section: { backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#E5EDF2', padding: 14, marginTop: 10 },
  sectionTitle: { color: '#18334A', fontSize: 13, fontWeight: '900', marginBottom: 10 },
  highlightRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 8 },
  check: { width: 20, height: 20, borderRadius: 7, color: '#27835C', backgroundColor: '#E9F7EF', fontSize: 12, fontWeight: '900', textAlign: 'center', textAlignVertical: 'center', overflow: 'hidden' },
  highlightText: { color: '#637B8A', fontSize: 9, flex: 1 },
  datePicker: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#E2EAF0', borderRadius: 12, padding: 10 },
  dateCopy: { gap: 4 },
  dateValue: { color: '#18334A', fontSize: 12, fontWeight: '900' },
  dateActions: { flexDirection: 'row', gap: 7 },
  dateButton: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#EAF7FC', alignItems: 'center', justifyContent: 'center' },
  stepGlyph: { color: '#008FD3', fontSize: 18, fontWeight: '900' },
  quantityRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#EDF1F4', marginTop: 3 },
  quantityTitle: { color: '#314F63', fontSize: 10, fontWeight: '900' },
  quantityHint: { color: '#90A0AB', fontSize: 8, marginTop: 3 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepButton: { width: 31, height: 31, borderRadius: 10, borderWidth: 1, borderColor: '#CFE7F2', backgroundColor: '#F6FBFD', alignItems: 'center', justifyContent: 'center' },
  quantityValue: { minWidth: 16, color: '#18334A', fontSize: 12, fontWeight: '900', textAlign: 'center' },
  note: { color: '#758A98', fontSize: 9, lineHeight: 15 },
  helpCard: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2', borderRadius: 14, paddingHorizontal: 12, marginTop: 10 },
  helpIcon: { width: 31, height: 31, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF6FC' },
  helpGlyph: { color: '#008FD3', fontSize: 16 },
  helpCopy: { flex: 1 },
  helpTitle: { color: '#314F63', fontSize: 9, fontWeight: '900' },
  helpText: { color: '#8797A3', fontSize: 8, marginTop: 3 },
  helpArrow: { color: '#008FD3', fontSize: 21 },
  notice: { color: '#A36C38', backgroundColor: '#FFF7E8', borderRadius: 11, padding: 10, fontSize: 9, lineHeight: 14, marginTop: 10 },
  noticeSuccess: { color: '#276D50', backgroundColor: '#E9F7EF' },
  bottomBar: { minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E6EDF2', paddingHorizontal: 18, paddingVertical: 10 },
  totalCopy: { flex: 1 },
  total: { color: '#E26C35', fontSize: 15, fontWeight: '900', marginTop: 3 },
  primaryButton: { minHeight: 45, alignItems: 'center', justifyContent: 'center', backgroundColor: '#008FD3', borderRadius: 13, paddingHorizontal: 17 },
  primaryText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
});
