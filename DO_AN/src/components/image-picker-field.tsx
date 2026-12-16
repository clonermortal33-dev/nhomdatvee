import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { resolveApiAssetUrl } from '@/lib/auth';
import { uploadAdminImage } from '@/lib/image-upload';

type Props = {
  value: string;
  disabled?: boolean;
  onChange: (imageUrl: string) => void;
  onUploadingChange: (uploading: boolean) => void;
};

export function ImagePickerField({ value, disabled = false, onChange, onUploadingChange }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const chooseImage = async () => {
    if (uploading || disabled) return;
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Hãy cấp quyền truy cập album ảnh để chọn hình.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) {
        setError('Không đọc được ảnh đã chọn. Vui lòng thử lại.');
        return;
      }
      if (asset.fileSize != null && asset.fileSize > 10 * 1024 * 1024) {
        setError('Ảnh không được vượt quá 10 MB. Hãy chọn ảnh khác.');
        return;
      }

      setUploading(true);
      onUploadingChange(true);
      onChange(await uploadAdminImage(asset));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể chọn hoặc tải ảnh lên.');
    } finally {
      setUploading(false);
      onUploadingChange(false);
    }
  };

  return (
    <View>
      <View style={styles.row}>
        {value ? <Image source={{ uri: resolveApiAssetUrl(value) }} style={styles.preview} /> : <View style={styles.placeholder}><Text style={styles.placeholderText}>Chưa chọn ảnh</Text></View>}
        <View style={styles.copy}>
          <Pressable disabled={disabled || uploading} onPress={() => { void chooseImage(); }} style={[styles.button, (disabled || uploading) && styles.disabled]} accessibilityRole="button">
            {uploading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.buttonText}>{value ? 'Chọn ảnh khác' : 'Chọn ảnh từ album'}</Text>}
          </Pressable>
          <Text style={styles.hint}>{uploading ? 'Đang lưu ảnh vào MongoDB…' : 'Ảnh được lưu trong MongoDB để mọi người cùng xem.'}</Text>
        </View>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  preview: { width: 92, height: 72, borderRadius: 10, backgroundColor: '#EAF2F7' },
  placeholder: { width: 92, height: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#EAF2F7' },
  placeholderText: { color: '#8094A4', fontSize: 9, fontWeight: '700' },
  copy: { flex: 1, alignItems: 'flex-start', gap: 6 },
  button: { minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#008FD3', paddingHorizontal: 12 },
  buttonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  hint: { color: '#8193A3', fontSize: 8, lineHeight: 12 },
  error: { color: '#A33F37', backgroundColor: '#FFF0EE', borderRadius: 8, padding: 8, fontSize: 9, lineHeight: 14, marginTop: 7 },
  disabled: { opacity: 0.6 },
});
