import { Pressable, StyleSheet, Text } from 'react-native';
import { router, type Href } from 'expo-router';

type BackButtonProps = {
  fallback?: Href;
  label?: string;
};

export function BackButton({ fallback = '/home', label = 'Quay lại' }: BackButtonProps) {
  return (
    <Pressable
      onPress={() => {
        if (router.canGoBack()) router.back();
        else router.replace(fallback);
      }}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={styles.text}>‹  {label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignSelf: 'flex-start', paddingVertical: 8, paddingRight: 12, marginBottom: 8 },
  text: { color: '#008FD3', fontSize: 10, fontWeight: '800' },
});
