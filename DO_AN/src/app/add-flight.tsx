import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppSession } from '@/lib/auth';
import { createFlight, getFlight, updateFlight, type FlightInput } from '@/lib/flights-api';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { BackButton } from '@/components/back-button';

const labels: [keyof FlightInput, string][] = [
  ['id', 'Mã chuyến bay'], ['airline', 'Tên hãng hiển thị trên thẻ'], ['airlineCode', 'Mã hãng (hiển thị trên logo)'], ['from', 'Điểm đi'], ['fromCode', 'Mã sân bay đi'],
  ['to', 'Điểm đến'], ['toCode', 'Mã sân bay đến'], ['departure', 'Giờ khởi hành (HH:mm)'], ['arrival', 'Giờ đến (HH:mm)'],
  ['duration', 'Thời lượng'], ['stops', 'Điểm dừng'], ['priceVnd', 'Giá vé (VND)'], ['seatsLeft', 'Số ghế còn'], ['baggage', 'Hành lý'], ['fare', 'Hạng vé'], ['color', 'Màu hãng (#RRGGBB)'], ['highlighted', 'Nhãn nổi bật (không bắt buộc)'],
];
const blank: FlightInput = { id: '', airline: '', airlineCode: '', from: '', fromCode: '', to: '', toCode: '', departure: '', arrival: '', duration: '', stops: 'Bay thẳng', priceVnd: 0, seatsLeft: 0, baggage: '7 kg', fare: 'Phổ thông', color: '#1673B8', highlighted: '' };

export default function AddFlightScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editingId = Array.isArray(id) ? id[0] : id;
  const isAdmin = useAppSession()?.user.role === 'admin';
  const responsive = useResponsiveLayout();
  const [form, setForm] = useState<FlightInput>(blank);
  const [loading, setLoading] = useState(Boolean(editingId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editingId || !isAdmin) return;
    void getFlight(editingId).then(setForm).catch((e) => setError(e instanceof Error ? e.message : 'Không tải được chuyến bay.')).finally(() => setLoading(false));
  }, [editingId, isAdmin]);

  const save = async () => {
    setSaving(true); setError('');
    try {
      const payload = { ...form, id: form.id.trim().toLowerCase(), airlineCode: form.airlineCode.trim().toUpperCase(), fromCode: form.fromCode.trim().toUpperCase(), toCode: form.toCode.trim().toUpperCase(), priceVnd: Number(form.priceVnd), seatsLeft: Number(form.seatsLeft) };
      if (editingId) await updateFlight(editingId, payload); else await createFlight(payload);
      router.back();
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể lưu chuyến bay.'); }
    finally { setSaving(false); }
  };
  if (!isAdmin) return <SafeAreaView style={styles.safe}><BackButton fallback="/home" /><Text style={styles.heading}>Chỉ tài khoản admin được quản lý chuyến bay.</Text></SafeAreaView>;
  return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 760 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
    <Pressable onPress={() => router.back()}><Text style={styles.back}>‹  Danh sách chuyến bay</Text></Pressable><Text style={styles.heading}>{editingId ? 'Chỉnh sửa chuyến bay' : 'Thêm chuyến bay'}</Text>
    {loading ? <ActivityIndicator color="#008FD3" /> : labels.map(([key, label]) => <View key={key} style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={String(form[key] ?? '')} editable={key !== 'id' || !editingId} onChangeText={(value) => setForm((current) => ({ ...current, [key]: key === 'priceVnd' || key === 'seatsLeft' ? Number(value.replace(/\D/g, '')) : value }))} keyboardType={key === 'priceVnd' || key === 'seatsLeft' ? 'number-pad' : 'default'} autoCapitalize="none" style={styles.input} /></View>)}
    {error ? <Text style={styles.error}>{error}</Text> : null}<Pressable disabled={saving || loading} onPress={() => void save()} style={styles.button}>{saving ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>{editingId ? 'Lưu thay đổi' : 'Thêm chuyến bay'}</Text>}</Pressable>
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#F4F8FC' }, page: { width: '100%', alignSelf: 'center', paddingVertical: 22 }, back: { color: '#008FD3', fontWeight: '800', marginBottom: 12 }, heading: { color: '#18334A', fontSize: 22, fontWeight: '900', marginBottom: 18 }, field: { marginBottom: 12 }, label: { color: '#557184', fontSize: 12, fontWeight: '800', marginBottom: 5 }, input: { backgroundColor: 'white', borderColor: '#DCE7EE', borderWidth: 1, borderRadius: 11, minHeight: 44, paddingHorizontal: 12, color: '#18334A' }, error: { color: '#B42318', marginBottom: 12 }, button: { minHeight: 48, borderRadius: 13, backgroundColor: '#008FD3', alignItems: 'center', justifyContent: 'center', marginTop: 8 }, buttonText: { color: 'white', fontWeight: '900' } });
