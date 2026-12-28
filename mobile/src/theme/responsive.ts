import { useWindowDimensions } from 'react-native';

export interface ResponsiveLayout {
  width: number;
  height: number;
  isCompact: boolean;
  isShort: boolean;
  isTablet: boolean;
  horizontalPadding: number;
  headerPaddingBottom: number;
  headerTitleSize: number;
  contentMaxWidth: number | undefined;
}

/**
 * Lightweight responsive layout helper driven by live window dimensions.
 */
export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const isCompact = width < 375;
  const isShort = height < 720;
  const isTablet = width >= 600;

  return {
    width,
    height,
    isCompact,
    isShort,
    isTablet,
    horizontalPadding: isCompact ? 14 : isTablet ? 28 : 20,
    headerPaddingBottom: isShort ? 14 : 20,
    headerTitleSize: isCompact ? 21 : 24,
    contentMaxWidth: isTablet ? 640 : undefined,
  };
}
