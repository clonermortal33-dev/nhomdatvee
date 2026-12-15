import { useWindowDimensions } from 'react-native';

export function useResponsiveLayout() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isWide = width >= 1000;
  const isDesktop = width >= 1280;

  return {
    width,
    isTablet,
    isWide,
    isDesktop,
    pageMaxWidth: isDesktop ? 1280 : isTablet ? 1100 : 720,
    pagePadding: width < 380 ? 14 : width < 768 ? 18 : width < 1100 ? 28 : 36,
  };
}
