import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';

import { ImagePickerField } from '@/components/image-picker-field';
import { ImageCredit } from '@/components/image-credit';
import { useAppSession, useSessionReady } from '@/lib/auth';
import { createCatalogContent, deleteCatalogContent, listAdminCatalogContent, updateCatalogContent, type CatalogContentInput, type CatalogContentItem, type CatalogContentType } from '@/lib/catalog-content-api';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

const BLUE = '#008FD3';
const INK = '#18334A';
const TYPES: { value: CatalogContentType; label: string }[] = [
  { value: 'hotel', label: 'Khách sạn' },
  { value: 'activity', label: 'Hoạt động' },
  { value: 'train', label: 'Tàu hỏa' },
  { value: 'bus', label: 'Xe khách' },
  { value: 'cruise', label: 'Du thuyền' },
  { value: 'package', label: 'Combo' },
  { value: 'transfer', label: 'Xe đưa đón' },
  { value: 'offer', label: 'Ưu đãi' },
  { value: 'banner', label: 'Banner' },
  { value: 'destination', label: 'Điểm đến' },
];

function emptyForm(type: CatalogContentType = 'hotel'): CatalogContentInput {
  return { id: '', type, name: '', location: '', detail: '', priceVnd: 0, emoji: '✦', imageUrl: '', imageAttribution: '', imageSourceUrl: '', imageLicense: '', category: '', code: '', featured: false, active: true };
}

function slug(value: string) {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100);
}

function typeLabel(type: CatalogContentType) {
  return TYPES.find((item) => item.value === type)?.label || type;
}

export default function AdminContentScreen() {
  const session = useAppSession();
  const sessionReady = useSessionReady();
  const responsive = useResponsiveLayout();
  const isAdmin = session?.user.role === 'admin';
  const [items, setItems] = useState<CatalogContentItem[]>([]);
  const [filter, setFilter] = useState<CatalogContentType | 'all'>('all');
  const [form, setForm] = useState<CatalogContentInput>(emptyForm());
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestSequence = useRef(0);

  const loadContent = useCallback(async () => {
    const requestId = ++requestSequence.current;
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const nextItems = await listAdminCatalogContent();
      if (requestId === requestSequence.current) {
        setItems(nextItems);
        setError('');
      }
    } catch (cause) {
      if (requestId === requestSequence.current) setError(cause instanceof Error ? cause.message : 'Không thể tải nội dung quản trị.');
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [isAdmin]);

  useFocusEffect(useCallback(() => {
    void loadContent();
    return () => { requestSequence.current += 1; };
  }, [loadContent]));

  const setField = <K extends keyof CatalogContentInput>(key: K, value: CatalogContentInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const resetForm = () => {
    setEditingId('');
    setForm(emptyForm(filter === 'all' ? 'hotel' : filter));
    setError('');
    setNotice('');
  };

  const saveItem = async () => {
    if (saving || imageUploading) return;
    const name = form.name.trim();
    if (name.length < 2) {
      setError('Tên nội dung cần có ít nhất 2 ký tự.');
      return;
    }
    if (!Number.isInteger(form.priceVnd) || form.priceVnd < 0) {
      setError('Giá cần là số nguyên không âm tính bằng VND.');
      return;
    }
    if (form.type === 'destination' && !form.imageUrl) {
      setError('Hãy chọn ảnh thật của điểm đến từ album trước khi lưu.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const baseId = `${form.type}-${slug(name) || 'noi-dung'}`;
      let id = editingId || baseId;
      let suffix = 2;
      while (!editingId && items.some((item) => item.id === id)) id = `${baseId}-${suffix++}`;
      const input = { ...form, id, name };
      const saved = editingId
        ? await updateCatalogContent(editingId, input)
        : await createCatalogContent(input);
      setItems((current) => editingId
        ? current.map((item) => item.id === editingId ? saved : item)
        : [saved, ...current]);
      setEditingId('');
      setForm(emptyForm(filter === 'all' ? saved.type : filter));
      setNotice(editingId ? `Đã cập nhật “${saved.name}”.` : `Đã thêm “${saved.name}”.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể lưu nội dung.');
    } finally {
      setSaving(false);
    }
  };

  const editItem = (item: CatalogContentItem) => {
    setEditingId(item.id);
    setForm({ ...item });
    setError('');
    setNotice('');
  };

  const removeItem = async (item: CatalogContentItem) => {
    setDeletingId(item.id);
    setError('');
    try {
      await deleteCatalogContent(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      if (editingId === item.id) resetForm();
      setNotice(`Đã xóa “${item.name}”.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể xóa nội dung.');
    } finally {
      setDeletingId('');
    }
  };

  const confirmRemove = (item: CatalogContentItem) => {
    const message = `Xóa “${item.name}” khỏi ứng dụng?`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(message)) void removeItem(item);
      return;
    }
    Alert.alert('Xóa nội dung', message, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => { void removeItem(item); } },
    ]);
  };

  const visibleItems = items.filter((item) => filter === 'all' || item.type === filter);

  if (!sessionReady || loading && !items.length && !isAdmin) {
    return <SafeAreaView style={styles.safe}><View style={styles.state}><ActivityIndicator color={BLUE} /><Text style={styles.muted}>Đang kiểm tra quyền quản trị…</Text></View></SafeAreaView>;
  }

  if (!isAdmin) {
    return <SafeAreaView style={styles.safe}><View style={styles.state}><Text style={styles.title}>Cần quyền admin</Text><Text style={styles.muted}>Chỉ tài khoản quản trị mới được sửa nội dung. Máy chủ cũng xác minh quyền trước khi lưu.</Text><Pressable onPress={() => router.replace('/admin')} style={styles.primaryButton}><Text style={styles.primaryText}>Quay về quản trị</Text></Pressable></View></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1180 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.replace('/admin')} accessibilityRole="button"><Text style={styles.back}>‹  Bảng quản trị</Text></Pressable>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>HUYCO TRAVEL · ADMIN</Text>
            <Text style={styles.title}>Dịch vụ & nội dung</Text>
            <Text style={styles.subtitle}>Thêm, sửa, bật/tắt hoặc xóa các dịch vụ, ưu đãi và banner trên ứng dụng.</Text>
          </View>
          <Pressable onPress={() => { void loadContent(); }} style={styles.refreshButton}><Text style={styles.refreshText}>Làm mới</Text></Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Pressable onPress={() => { setFilter('all'); if (!editingId) setForm(emptyForm()); }} style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}><Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>Tất cả</Text></Pressable>
          {TYPES.map((type) => <Pressable key={type.value} onPress={() => { setFilter(type.value); if (!editingId) setForm(emptyForm(type.value)); }} style={[styles.filterChip, filter === type.value && styles.filterChipActive]}><Text style={[styles.filterText, filter === type.value && styles.filterTextActive]}>{type.label}</Text></Pressable>)}
        </ScrollView>

        <View style={[styles.columns, responsive.isDesktop && styles.columnsDesktop]}>
          <View style={[styles.formCard, responsive.isDesktop && styles.formCardDesktop]}>
            <Text style={styles.formTitle}>{editingId ? 'Chỉnh sửa nội dung' : 'Thêm nội dung mới'}</Text>
            <Text style={styles.label}>LOẠI NỘI DUNG</Text>
            <View style={styles.typeGrid}>
              {TYPES.map((type) => <Pressable key={type.value} onPress={() => setField('type', type.value)} style={[styles.typeButton, form.type === type.value && styles.typeButtonActive]}><Text style={[styles.typeText, form.type === type.value && styles.typeTextActive]}>{type.label}</Text></Pressable>)}
            </View>
            {form.type === 'destination' ? <>
              <Text style={styles.label}>MÃ SÂN BAY (3 KÝ TỰ)</Text>
              <TextInput value={form.code || ''} onChangeText={(value) => setField('code', value.toUpperCase().slice(0, 3))} style={styles.input} placeholder="Ví dụ: DAD" autoCapitalize="characters" maxLength={3} />
            </> : null}
            <Text style={styles.label}>TÊN</Text>
            <TextInput value={form.name} onChangeText={(value) => setField('name', value)} style={styles.input} placeholder="Tên dịch vụ hoặc nội dung" maxLength={160} />
            <Text style={styles.label}>ĐỊA ĐIỂM / PHỤ ĐỀ</Text>
            <TextInput value={form.location} onChangeText={(value) => setField('location', value)} style={styles.input} placeholder="Ví dụ: Đà Nẵng" maxLength={200} />
            <Text style={styles.label}>MÔ TẢ</Text>
            <TextInput value={form.detail} onChangeText={(value) => setField('detail', value)} style={[styles.input, styles.multiline]} placeholder="Thông tin hiển thị dưới tên" multiline maxLength={500} />
            <View style={styles.inlineFields}>
              <View style={styles.flexField}><Text style={styles.label}>GIÁ (VND)</Text><TextInput value={String(form.priceVnd)} onChangeText={(value) => setField('priceVnd', value ? Number(value.replace(/\D/g, '')) : 0)} style={styles.input} keyboardType="number-pad" /></View>
              {form.type !== 'destination' ? <View style={styles.emojiField}><Text style={styles.label}>BIỂU TƯỢNG</Text><TextInput value={form.emoji} onChangeText={(value) => setField('emoji', value)} style={styles.input} maxLength={24} /></View> : null}
            </View>
            <Text style={styles.label}>NHÓM / VỊ TRÍ BANNER</Text>
            <TextInput value={form.category} onChangeText={(value) => setField('category', value)} style={styles.input} placeholder="Khách sạn, Vé vui chơi, home, explore..." maxLength={80} />
            <Text style={styles.label}>{form.type === 'destination' ? 'ẢNH THẬT CỦA ĐIỂM ĐẾN (BẮT BUỘC)' : 'ẢNH (KHÔNG BẮT BUỘC)'}</Text>
            <ImagePickerField value={form.imageUrl} disabled={saving} onChange={(value) => {
              setField('imageUrl', value);
              setField('imageAttribution', '');
              setField('imageSourceUrl', '');
              setField('imageLicense', '');
            }} onUploadingChange={setImageUploading} />
            <ImageCredit attribution={form.imageAttribution} sourceUrl={form.imageSourceUrl} />
            <View style={styles.toggles}>
              <Pressable onPress={() => setField('featured', !form.featured)} style={[styles.toggle, form.featured && styles.toggleActive]}><Text style={[styles.toggleText, form.featured && styles.toggleTextActive]}>{form.featured ? '★ Nổi bật' : '☆ Đánh dấu nổi bật'}</Text></Pressable>
              <Pressable onPress={() => setField('active', !form.active)} style={[styles.toggle, form.active && styles.toggleActive]}><Text style={[styles.toggleText, form.active && styles.toggleTextActive]}>{form.active ? 'Đang hiển thị' : 'Đang ẩn'}</Text></Pressable>
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            {notice ? <Text style={styles.notice}>{notice}</Text> : null}
            <View style={styles.actions}>
              <Pressable disabled={saving || imageUploading} onPress={() => { void saveItem(); }} style={[styles.primaryButton, (saving || imageUploading) && styles.disabled]}>{saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>{editingId ? 'Lưu thay đổi' : 'Thêm nội dung'}</Text>}</Pressable>
              {editingId ? <Pressable onPress={resetForm} style={styles.cancelButton}><Text style={styles.cancelText}>Hủy sửa</Text></Pressable> : null}
            </View>
          </View>

          <View style={[styles.listSection, responsive.isDesktop && styles.listSectionDesktop]}>
            <View style={styles.listHeader}><Text style={styles.formTitle}>Danh sách ({visibleItems.length})</Text><Text style={styles.muted}>{loading ? 'Đang tải…' : `${items.length} mục`}</Text></View>
            {loading && !items.length ? <View style={styles.state}><ActivityIndicator color={BLUE} /><Text style={styles.muted}>Đang tải nội dung…</Text></View> : null}
            {!loading && error && !items.length ? <View style={styles.state}><Text style={styles.error}>{error}</Text></View> : null}
            {visibleItems.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                {item.imageUrl ? (
                  <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
                ) : item.type === 'destination' ? (
                  <View style={styles.itemEmoji}><Text style={styles.destinationImageMissing}>Cần ảnh thật</Text></View>
                ) : (
                  <View style={styles.itemEmoji}><Text style={styles.itemEmojiText}>{item.emoji}</Text></View>
                )}
                <View style={styles.itemCopy}>
                  <View style={styles.itemTitleRow}><Text numberOfLines={1} style={styles.itemName}>{item.name}</Text><Text style={[styles.status, !item.active && styles.statusInactive]}>{item.active ? 'HIỆN' : 'ẨN'}</Text></View>
                  <Text style={styles.itemMeta}>{typeLabel(item.type)}{item.category ? ` · ${item.category}` : ''}{item.code ? ` · ${item.code}` : ''}</Text>
                  <Text numberOfLines={2} style={styles.itemMeta}>{item.location || item.detail || 'Chưa có mô tả'}</Text>
                  <ImageCredit attribution={item.imageAttribution} sourceUrl={item.imageSourceUrl} />
                  <View style={styles.itemActions}>
                    <Pressable onPress={() => editItem(item)}><Text style={styles.editText}>Sửa</Text></Pressable>
                    <Pressable disabled={deletingId === item.id} onPress={() => confirmRemove(item)}><Text style={styles.deleteText}>{deletingId === item.id ? 'Đang xóa…' : 'Xóa'}</Text></Pressable>
                  </View>
                </View>
              </View>
            ))}
            {!loading && !error && !visibleItems.length ? <View style={styles.state}><Text style={styles.muted}>Chưa có nội dung ở nhóm này. Dùng biểu mẫu để thêm mục đầu tiên.</Text></View> : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 12, paddingBottom: 40 },
  back: { color: BLUE, fontSize: 10, fontWeight: '800', paddingVertical: 6, marginBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  headerCopy: { flex: 1 },
  eyebrow: { color: BLUE, fontSize: 8, letterSpacing: 0.9, fontWeight: '900' },
  title: { color: INK, fontSize: 23, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8193A3', fontSize: 9, lineHeight: 14, marginTop: 4 },
  refreshButton: { backgroundColor: '#E8F6FC', paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10 },
  refreshText: { color: BLUE, fontSize: 9, fontWeight: '900' },
  filters: { gap: 6, paddingBottom: 12 },
  filterChip: { borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 15, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#FFFFFF' },
  filterChipActive: { backgroundColor: '#EAF6FC', borderColor: '#B9E6F6' },
  filterText: { color: '#758A98', fontSize: 8, fontWeight: '800' },
  filterTextActive: { color: BLUE },
  columns: { gap: 12 },
  columnsDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  formCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 16, padding: 14 },
  formCardDesktop: { width: 390 },
  formTitle: { color: INK, fontSize: 12, fontWeight: '900', marginBottom: 9 },
  label: { color: '#647D8E', fontSize: 7, letterSpacing: 0.5, fontWeight: '900', marginTop: 9, marginBottom: 5 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  typeButton: { borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 7 },
  typeButtonActive: { backgroundColor: '#EAF6FC', borderColor: '#B9E6F6' },
  typeText: { color: '#758A98', fontSize: 7, fontWeight: '800' },
  typeTextActive: { color: BLUE },
  input: { minHeight: 38, borderWidth: 1, borderColor: '#DFE8EE', borderRadius: 9, paddingHorizontal: 9, color: INK, fontSize: 9, backgroundColor: '#FBFDFE' },
  multiline: { minHeight: 62, paddingTop: 9, textAlignVertical: 'top' },
  inlineFields: { flexDirection: 'row', gap: 8 },
  flexField: { flex: 1 },
  emojiField: { width: 100 },
  toggles: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 11 },
  toggle: { borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 7 },
  toggleActive: { backgroundColor: '#EAF6FC', borderColor: '#B9E6F6' },
  toggleText: { color: '#758A98', fontSize: 8, fontWeight: '800' },
  toggleTextActive: { color: BLUE },
  error: { color: '#A33F37', backgroundColor: '#FFF0EE', borderRadius: 9, padding: 9, fontSize: 8, lineHeight: 13, marginTop: 9 },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 9, padding: 9, fontSize: 8, marginTop: 9 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  primaryButton: { minHeight: 39, flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE, borderRadius: 10, paddingHorizontal: 12 },
  primaryText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  cancelButton: { minHeight: 39, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#EEF2F4', paddingHorizontal: 12 },
  cancelText: { color: '#647D8E', fontSize: 9, fontWeight: '900' },
  disabled: { opacity: 0.6 },
  listSection: { gap: 8 },
  listSectionDesktop: { flex: 1 },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  muted: { color: '#8193A3', fontSize: 8, lineHeight: 13 },
  itemCard: { flexDirection: 'row', gap: 9, alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 13, padding: 9 },
  itemImage: { width: 55, height: 55, borderRadius: 10, backgroundColor: '#EAF2F7' },
  itemEmoji: { width: 55, height: 55, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF6FC' },
  itemEmojiText: { fontSize: 25 },
  destinationImageMissing: { color: '#8094A4', fontSize: 8, fontWeight: '700', textAlign: 'center' },
  itemCopy: { flex: 1 },
  itemTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemName: { flex: 1, color: INK, fontSize: 9, fontWeight: '900' },
  status: { color: '#31835D', backgroundColor: '#E8F7EF', borderRadius: 5, paddingHorizontal: 5, paddingVertical: 3, fontSize: 6, fontWeight: '900' },
  statusInactive: { color: '#8A7272', backgroundColor: '#F3EEEE' },
  itemMeta: { color: '#8193A3', fontSize: 7, marginTop: 3 },
  itemActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 13, marginTop: 6 },
  editText: { color: BLUE, fontSize: 8, fontWeight: '900' },
  deleteText: { color: '#C84F48', fontSize: 8, fontWeight: '900' },
  state: { minHeight: 90, alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: '#FFFFFF', borderRadius: 13, padding: 15 },
});
