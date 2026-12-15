import { Alert, Linking, StyleSheet, Text } from 'react-native';

type Props = {
  attribution?: string;
  sourceUrl?: string;
};

export function ImageCredit({ attribution, sourceUrl }: Props) {
  if (!attribution) return null;

  const openSource = () => {
    if (!sourceUrl) return;
    void Linking.openURL(sourceUrl).catch(() => {
      Alert.alert('Không mở được nguồn ảnh', 'Bạn có thể xem nguồn ảnh và giấy phép trong Wikimedia Commons.');
    });
  };

  return (
    <Text
      accessibilityRole={sourceUrl ? 'link' : undefined}
      onPress={sourceUrl ? openSource : undefined}
      numberOfLines={2}
      style={styles.credit}
    >
      {attribution}
    </Text>
  );
}

const styles = StyleSheet.create({
  credit: { color: '#8193A3', fontSize: 7, lineHeight: 10, marginTop: 4 },
});
