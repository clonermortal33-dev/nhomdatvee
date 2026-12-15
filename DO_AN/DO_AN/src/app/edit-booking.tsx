import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppSession } from '@/lib/auth';
import { getAccountBooking, updateAccountBooking } from '@/lib/bookings-api';
import { cleanVietnamesePhoneInput, normalizeSavedVietnamesePhone } from '@/lib/phone';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { BackButton } from '@/components/back-button';

export default function EditBookingScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id || '';
  const session = useAppSession(); const responsive = useResponsiveLayout();
  const [names, setNames] = useState(''); const [email, setEmail] = useState(''); const [phone, setPhone] = useState(''); const [date, setDate] = useState(''); const [returnDate, setReturnDate] = useState('');
  const [busy, setBusy] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  useEffect(() => { if (!session || !id) return;
    void getAccountBooking(id).then((booking) => { setNames(booking.passengerNames.join('\n')); setEmail(booking.passengerEmail); setPhone(normalizeSavedVietnamesePhone(booking.passengerPhone)); setDate(booking.travelDate); setReturnDate(booking.returnDate || ''); }).catch((e) => setError(e instanceof Error ? e.message : 'Không tải được đặt chỗ.')).finally(() => setBusy(false));
  }, [id, session]);
  const save = async () => { setSaving(true); setError(''); try { await updateAccountBooking(id, { passengerNames: names.split('\n').map((v) => v.trim()).filter(Boolean), passengerEmail: email, passengerPhone: phone, travelDate: date, returnDate }); router.replace({ pathname: '/confirmation', params: { bookingId: id } }); } catch (e) { setError(e instanceof Error ? e.message : 'Không thể cập nhật.'); } finally { setSaving(false); } };
  if (!session || !id) return <SafeAreaView style={styles.page}><BackButton fallback="/bookings" /><Text style={styles.title}>{session ? 'Không tìm thấy mã đặt chỗ.' : 'Đăng nhập để chỉnh sửa đặt chỗ'}</Text></SafeAreaView>;
  const fields: [string, string, (v: string) => void][] = [['Tên hành khách (mỗi người một dòng)', names, setNames], ['Email liên hệ', email, setEmail], ['Số điện thoại', phone, (value) => setPhone(cleanVietnamesePhoneInput(value))], ['Ngày đi (YYYY-MM-DD)', date, setDate], ['Ngày về (YYYY-MM-DD, nếu có)', returnDate, setReturnDate]];
  return <SafeAreaView style={styles.page}><ScrollView contentContainerStyle={[styles.form, { maxWidth: responsive.isDesktop ? 700 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}><BackButton fallback={{ pathname: '/confirmation', params: { bookingId: id } }} /><Text style={styles.title}>Chỉnh sửa đặt chỗ mẫu</Text>{busy ? <ActivityIndicator color="#008FD3" /> : fields.map(([label, value, setValue]) => <TextInput key={label} accessibilityLabel={label} placeholder={label === 'Số điện thoại' ? '0937881148' : label} value={value} onChangeText={setValue} style={styles.input} multiline={label.startsWith('Tên')} keyboardType={label === 'Số điện thoại' ? 'phone-pad' : 'default'} maxLength={label === 'Số điện thoại' ? 10 : undefined} />)}{error ? <Text style={styles.error}>{error}</Text> : null}<Pressable disabled={busy || saving} onPress={() => void save()} style={styles.button}>{saving ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Lưu thay đổi</Text>}</Pressable></ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: '#F4F8FC' }, form: { width: '100%', alignSelf: 'center', paddingVertical: 24 }, title: { color: '#18334A', fontSize: 21, fontWeight: '900', marginBottom: 16 }, input: { backgroundColor: 'white', borderWidth: 1, borderColor: '#DCE7EE', borderRadius: 11, padding: 12, minHeight: 46, marginBottom: 10, color: '#18334A' }, error: { color: '#B42318', marginVertical: 9 }, button: { backgroundColor: '#008FD3', borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, buttonText: { color: 'white', fontWeight: '900' } });
