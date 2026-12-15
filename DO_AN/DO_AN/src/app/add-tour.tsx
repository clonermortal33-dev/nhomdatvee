import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ImagePickerField } from '@/components/image-picker-field';
import { useAppSession, useSessionReady } from '@/lib/auth';
import { createTour, getTour, showApiAlert, updateTour, type Tour } from '@/lib/tours-api';

const INK = '#18334A';
const BLUE = '#008FD3';
const formatPrice = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)} ₫`;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}

export default function AddTourScreen() {
  const session = useAppSession();
  const sessionReady = useSessionReady();
  const isAdmin = session?.user.role === 'admin';
  const { id } = useLocalSearchParams<{ id?: string }>();
  const tourId = typeof id === 'string' ? id : '';
  const editing = Boolean(tourId);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [tourType, setTourType] = useState<Tour['tourType']>('domestic');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState('');
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [loadingTour, setLoadingTour] = useState(Boolean(tourId));
  const [formError, setFormError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [savedTour, setSavedTour] = useState<Tour | null>(null);
  const savingRef = useRef(false);

  useEffect(() => {
    if (!tourId || !isAdmin) return;
    let active = true;
    void getTour(tourId).then((tour) => {
      if (!active) return;
      setName(tour.name);
      setLocation(tour.location);
      setTourType(tour.tourType);
      setDescription(tour.description);
      setPrice(String(tour.price));
      setImage(tour.image);
    }).catch((error) => {
      if (active) setLoadError(getErrorMessage(error));
    }).finally(() => {
      if (active) setLoadingTour(false);
    });
    return () => { active = false; };
  }, [tourId, isAdmin, loadAttempt]);

  const submit = async () => {
    if (savingRef.current || imageUploading || loadingTour || (editing && Boolean(loadError))) return;
    const amount = Number(price.trim().replace(',', '.'));
    if (name.trim().length < 2 || location.trim().length < 2) {
      setFormError('Nhập tên tour và địa điểm (ít nhất 2 ký tự).');
      return;
    }
    if (!price.trim() || !Number.isInteger(amount) || amount < 0) {
      setFormError('Giá tour cần là số nguyên không âm, tính bằng VND.');
      return;
    }
    if (!image.trim()) {
      setFormError('Chọn ảnh tour từ album trước khi lưu.');
      return;
    }

    setFormError('');
    savingRef.current = true;
    setSaving(true);
    try {
      const input = { name: name.trim(), location: location.trim(), tourType, description: description.trim(), price: amount, image: image.trim() };
      const persistedTour = editing ? await updateTour(tourId, input) : await createTour(input);
      setSavedTour(persistedTour);
    } catch (error) {
      showApiAlert(editing ? 'Không thể cập nhật tour' : 'Không thể thêm tour', getErrorMessage(error));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (!sessionReady) {
    return <SafeAreaView style={styles.safe}><View style={styles.guard}><ActivityIndicator color={BLUE} /><Text style={styles.guardText}>Đang kiểm tra quyền quản trị…</Text></View></SafeAreaView>;
  }

  if (!isAdmin) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.guard}>
          <Text style={styles.title}>Cần quyền admin</Text>
          <Text style={styles.guardText}>Chỉ tài khoản admin mới được thêm hoặc sửa tour. Máy chủ cũng kiểm tra quyền này trước khi ghi vào MongoDB.</Text>
          <Pressable onPress={() => router.replace('/admin')} style={styles.submitButton} accessibilityRole="button"><Text style={styles.submitText}>Quay về quản trị</Text></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={styles.form}>
            <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Quay lại danh sách tour">
              <Text style={styles.backLink}>‹  Danh sách tour</Text>
            </Pressable>
            <Text style={styles.eyebrow}>HUYCO TRAVEL</Text>
            <Text style={styles.title}>{editing ? 'Sửa thông tin tour' : 'Thêm tour mới'}</Text>
            <Text style={styles.subtitle}>{editing ? 'Cập nhật điểm đến, lịch trình, hình ảnh và giá tour.' : 'Nhập thông tin để hiển thị tour trong danh sách.'}</Text>

            {savedTour ? (
              <View style={styles.successCard}>
                <Text style={styles.successTitle}>{editing ? 'Đã cập nhật tour trong MongoDB' : 'Đã thêm tour vào MongoDB'}</Text>
                <Text style={styles.successName}>{savedTour.name}</Text>
                <Text style={styles.loadingText}>{savedTour.location} · {formatPrice(savedTour.price)}</Text>
                <Pressable onPress={() => router.replace('/tours')} style={styles.submitButton} accessibilityRole="button"><Text style={styles.submitText}>Về danh sách tour</Text></Pressable>
              </View>
            ) : null}

            {!savedTour && loadingTour ? <View style={styles.loading}><ActivityIndicator color={BLUE} /><Text style={styles.loadingText}>Đang tải thông tin tour…</Text></View> : null}
            {!savedTour && loadError ? (
              <View style={styles.loadError}>
                <Text style={styles.error}>{loadError}</Text>
                <Pressable onPress={() => { setLoadError(''); setLoadingTour(true); setLoadAttempt((attempt) => attempt + 1); }} style={styles.retryButton} accessibilityRole="button"><Text style={styles.retryText}>Tải lại thông tin</Text></Pressable>
              </View>
            ) : null}

            {!savedTour && !loadError ? <>
            <View style={styles.field}>
              <Text style={styles.label}>Tên tour</Text>
              <TextInput value={name} onChangeText={setName} placeholder="Ví dụ: Khám phá Đà Nẵng" placeholderTextColor="#9AA9B5" style={styles.input} maxLength={120} returnKeyType="next" accessibilityLabel="Tên tour" />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Địa điểm</Text>
              <TextInput value={location} onChangeText={setLocation} placeholder="Ví dụ: Đà Nẵng" placeholderTextColor="#9AA9B5" style={styles.input} maxLength={120} returnKeyType="next" accessibilityLabel="Địa điểm tour" />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Loại tour</Text>
              <View style={styles.typeOptions}>
                <Pressable onPress={() => setTourType('domestic')} style={[styles.typeOption, tourType === 'domestic' && styles.typeOptionActive]} accessibilityRole="button">
                  <Text style={[styles.typeOptionText, tourType === 'domestic' && styles.typeOptionTextActive]}>Trong nước</Text>
                </Pressable>
                <Pressable onPress={() => setTourType('international')} style={[styles.typeOption, tourType === 'international' && styles.typeOptionActive]} accessibilityRole="button">
                  <Text style={[styles.typeOptionText, tourType === 'international' && styles.typeOptionTextActive]}>Nước ngoài</Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Giá (VND)</Text>
              <TextInput value={price} onChangeText={setPrice} placeholder="Ví dụ: 2500000" placeholderTextColor="#9AA9B5" style={styles.input} keyboardType="number-pad" maxLength={16} returnKeyType="next" accessibilityLabel="Giá tour bằng VND" />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Mô tả / lịch trình</Text>
              <TextInput value={description} onChangeText={setDescription} placeholder="Mô tả điểm nổi bật và lịch trình tour" placeholderTextColor="#9AA9B5" style={[styles.input, styles.multiline]} maxLength={2000} multiline accessibilityLabel="Mô tả và lịch trình tour" />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Ảnh tour</Text>
              <ImagePickerField value={image} disabled={saving} onChange={setImage} onUploadingChange={setImageUploading} />
            </View>

            {formError ? <Text style={styles.error}>{formError}</Text> : null}
            <Pressable disabled={saving || imageUploading || loadingTour} onPress={() => { void submit(); }} style={({ pressed }) => [styles.submitButton, (pressed || saving || imageUploading || loadingTour) && styles.dimmed]} accessibilityRole="button">
              {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>{editing ? 'Cập nhật tour' : 'Lưu tour'}</Text>}
            </Pressable>
            </> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  flex: { flex: 1 },
  page: { flexGrow: 1, width: '100%', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 32, alignItems: 'center' },
  form: { width: '100%', maxWidth: 560, backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20, borderWidth: 1, borderColor: '#E5EDF3' },
  backLink: { color: BLUE, fontSize: 13, fontWeight: '700', paddingVertical: 7, marginBottom: 18 },
  eyebrow: { color: BLUE, fontSize: 9, letterSpacing: 1.2, fontWeight: '900' },
  title: { color: INK, fontSize: 25, fontWeight: '900', marginTop: 6 },
  subtitle: { color: '#8193A3', fontSize: 12, marginTop: 5, marginBottom: 20 },
  field: { marginBottom: 14 },
  typeOptions: { flexDirection: 'row', gap: 8 },
  typeOption: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 42, borderRadius: 11, borderWidth: 1, borderColor: '#DFE8EE', backgroundColor: '#FBFDFE' },
  typeOptionActive: { backgroundColor: '#EAF6FC', borderColor: '#8DD4EE' },
  typeOptionText: { color: '#758A98', fontSize: 11, fontWeight: '800' },
  typeOptionTextActive: { color: BLUE },
  label: { color: '#526B7D', fontSize: 11, fontWeight: '800', marginBottom: 7 },
  input: { minHeight: 48, borderWidth: 1, borderColor: '#DFE8EE', borderRadius: 12, paddingHorizontal: 13, color: INK, fontSize: 13, backgroundColor: '#FBFDFE' },
  multiline: { minHeight: 100, paddingTop: 12, textAlignVertical: 'top' },
  error: { color: '#B6443C', backgroundColor: '#FFF0EE', borderRadius: 10, padding: 10, fontSize: 11, lineHeight: 16, marginTop: 2 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 15 },
  loadingText: { color: '#8193A3', fontSize: 11 },
  guard: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 12 },
  guardText: { color: '#8193A3', fontSize: 12, lineHeight: 18, textAlign: 'center' },
  successCard: { borderRadius: 14, padding: 16, backgroundColor: '#EAF7EF', marginTop: 8 },
  successTitle: { color: '#276D50', fontSize: 13, fontWeight: '900' },
  successName: { color: INK, fontSize: 16, fontWeight: '900', marginTop: 12 },
  loadError: { marginTop: 10 },
  retryButton: { alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 10, marginTop: 6 },
  retryText: { color: BLUE, fontSize: 12, fontWeight: '900' },
  submitButton: { minHeight: 49, alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE, borderRadius: 13, marginTop: 16 },
  submitText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  dimmed: { opacity: 0.7 },
});
