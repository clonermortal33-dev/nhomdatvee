import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

type Props = { countryCode: string; size?: number };

export function CountryFlag({ countryCode, size = 25 }: Props) {
  const code = countryCode.toLowerCase();
  const [failedImage, setFailedImage] = useState('');
  const showFallback = failedImage === code;
  return (
    <View style={[styles.frame, { width: size, height: Math.round(size * 0.68) }]}>
      <Image
        source={{ uri: `https://flagcdn.com/w80/${code}.png` }}
        resizeMode="stretch"
        style={StyleSheet.absoluteFill}
        accessibilityLabel={`Cờ ${code.toUpperCase()}`}
        onError={() => setFailedImage(code)}
      />
      {showFallback ? <Text style={styles.fallback}>{code.toUpperCase()}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', borderRadius: 3, backgroundColor: '#EFF3F5' },
  fallback: { color: '#607685', fontSize: 7, fontWeight: '800', textAlign: 'center', textAlignVertical: 'center', flex: 1 },
});
