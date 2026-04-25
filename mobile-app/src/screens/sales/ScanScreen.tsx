import React, { useState, useRef, useCallback, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  Appbar,
  Card,
  Text,
  Button,
  Snackbar,
  ActivityIndicator,
  Portal,
  Modal,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { scanProduct } from '@/api/sales';
import { useCartStore } from '@/hooks/useCartStore';
import { formatCurrency } from '@/utils/format';
import BarcodeInput from '@/components/BarcodeInput';
import TouchableGlass from '@/components/TouchableGlass';
import LGIcon from '@/components/LGIcon';
import type { Product as ProductType } from '@/types/product';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

type SalesStackParamList = {
  SalesHome: undefined;
  SalesScan: undefined;
  SalesCheckout: undefined;
};

type SalesScanNavigationProp = NativeStackNavigationProp<SalesStackParamList, 'SalesScan'>;

export default function ScanScreen() {
  const navigation = useNavigation<SalesScanNavigationProp>();
  const [permission, requestPermission] = useCameraPermissions();
  const addItem = useCartStore((state) => state.addItem);
  const cartItems = useCartStore((state) => state.items);

  const [scannedProduct, setScannedProduct] = useState<ProductType | null>(null);
  const [isScanning, setIsScanning] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [lastScannedBarcode, setLastScannedBarcode] = useState('');
  const lastScanTime = useRef(0);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  const handleBarcodeScanned = useCallback(
    async ({ data: barcode }: { data: string }) => {
      const now = Date.now();
      if (barcode === lastScannedBarcode && now - lastScanTime.current < 2000) return;

      setIsScanning(false);
      setLastScannedBarcode(barcode);
      lastScanTime.current = now;
      setIsLoading(true);
      setScannedProduct(null);

      try {
        const product = await scanProduct(barcode);
        setScannedProduct(product);
      } catch (error: any) {
        const message = error?.response?.data?.message || error?.message || '商品未找到';
        setSnackbarMessage(message);
        setSnackbarVisible(true);
        setTimeout(() => { setIsScanning(true); }, 1500);
      } finally {
        setIsLoading(false);
      }
    },
    [lastScannedBarcode]
  );

  const handleCancel = useCallback(() => {
    setScannedProduct(null);
    setIsScanning(true);
  }, []);

  const handleAddToCart = useCallback(() => {
    if (scannedProduct) {
      if (scannedProduct.stock_quantity <= 0) {
        setSnackbarMessage('库存不足，无法添加');
        setSnackbarVisible(true);
        return;
      }
      const exists = cartItems.some(item => item.barcode === scannedProduct.barcode);
      if (exists) {
        setSnackbarMessage(`商品已存在: ${scannedProduct.name}`);
        setSnackbarVisible(true);
        return;
      }
      addItem(scannedProduct);
      setSnackbarMessage(`已添加: ${scannedProduct.name}`);
      setSnackbarVisible(true);
      setScannedProduct(null);
      setTimeout(() => { setIsScanning(true); }, 500);
    }
  }, [scannedProduct, addItem, cartItems]);

  const handleAddToCartAndGoBack = useCallback(() => {
    if (scannedProduct) {
      if (scannedProduct.stock_quantity <= 0) {
        setSnackbarMessage('库存不足，无法添加');
        setSnackbarVisible(true);
        return;
      }
      const exists = cartItems.some(item => item.barcode === scannedProduct.barcode);
      if (exists) {
        setSnackbarMessage(`商品已存在: ${scannedProduct.name}`);
        setSnackbarVisible(true);
        return;
      }
      addItem(scannedProduct);
      navigation.goBack();
    }
  }, [scannedProduct, addItem, navigation, cartItems]);

  const handleManualSubmit = useCallback(
    async (barcode: string) => {
      setShowManualInput(false);
      setIsLoading(true);
      setScannedProduct(null);
      try {
        const product = await scanProduct(barcode);
        setScannedProduct(product);
      } catch (error: any) {
        const message = error?.response?.data?.message || error?.message || '商品未找到';
        setSnackbarMessage(message);
        setSnackbarVisible(true);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const handleGoBack = () => { navigation.goBack(); };

  if (!permission) {
    return (
      <View style={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.BackAction onPress={handleGoBack} color={LGColors.textPrimary} />
          <Appbar.Content title="扫码" titleStyle={styles.headerTitle} />
        </Appbar.Header>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={LGColors.primary} />
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.BackAction onPress={handleGoBack} color={LGColors.textPrimary} />
          <Appbar.Content title="扫码" titleStyle={styles.headerTitle} />
        </Appbar.Header>
        <View style={styles.centerContent}>
          <View style={styles.permissionIconCircle}>
            <Text style={styles.permissionIconText}>!</Text>
          </View>
          <Text style={styles.permissionText}>需要相机权限才能扫码</Text>
          <TouchableGlass onPress={requestPermission} style={styles.permissionButton}>
            <Text style={styles.permissionButtonText}>授予权限</Text>
          </TouchableGlass>
          <Button mode="text" onPress={() => setShowManualInput(true)} textColor={LGColors.secondary}>
            手动输入条码
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.cameraHeader}>
        <Appbar.BackAction onPress={handleGoBack} color="#FFFFFF" />
        <Appbar.Content title="扫码" titleStyle={{ color: '#FFFFFF', fontWeight: '700', fontSize: 18, letterSpacing: 0.5 }} />
        <TouchableGlass onPress={() => setShowManualInput(true)} style={styles.headerActionBtn}>
          <LGIcon name="keyboard" size={26} color={LGColors.secondaryLight} />
        </TouchableGlass>
      </Appbar.Header>

      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{
            barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39', 'upc_e', 'upc_a'],
          }}
          onBarcodeScanned={isScanning ? handleBarcodeScanned : undefined}
        />
        <View style={styles.overlay}>
          <View style={styles.scanFrame}>
            <View style={[styles.scanCorner, styles.scanCornerTL]} />
            <View style={[styles.scanCorner, styles.scanCornerTR]} />
            <View style={[styles.scanCorner, styles.scanCornerBL]} />
            <View style={[styles.scanCorner, styles.scanCornerBR]} />
          </View>
          <Text style={styles.scanHint}>将条码对准扫描框</Text>
        </View>
      </View>

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={LGColors.primary} />
          <Text style={styles.loadingText}>正在查询商品...</Text>
        </View>
      )}

      {scannedProduct && (
        <View style={styles.productCardContainer}>
          <View style={styles.productCard}>
            <View style={styles.productCardHighlight} />
            <View style={styles.productCardContent}>
              <View style={styles.productHeader}>
                <Text style={styles.productName} numberOfLines={2}>{scannedProduct.name}</Text>
                <View style={styles.stockBadgeContainer}>
                  <View style={[styles.stockBadge, scannedProduct.stock_quantity > 0 ? styles.stockBadgeIn : styles.stockBadgeOut]}>
                    <Text style={[styles.stockBadgeText, scannedProduct.stock_quantity > 0 ? styles.stockBadgeTextIn : styles.stockBadgeTextOut]}>
                      {scannedProduct.stock_quantity > 0 ? `${scannedProduct.stock_quantity}件在售` : '无库存'}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={styles.productMetaRow}>
                <View style={[styles.metaTag, { backgroundColor: LGColors.chipPrimary }]}>
                  <Text style={styles.metaTagLabel}>款号</Text>
                  <Text style={[styles.metaTagValue, {fontSize: 15}]}>{scannedProduct.style_no}</Text>
                </View>
                {scannedProduct.color && (
                  <View style={[styles.metaTag, { backgroundColor: LGColors.chipAccent }]}>
                    <Text style={[styles.metaTagValue, { color: LGColors.accentDark }]}>{scannedProduct.color}</Text>
                  </View>
                )}
                {scannedProduct.size && (
                  <View style={[styles.metaTag, { backgroundColor: LGColors.chipSuccess }]}>
                    <Text style={[styles.metaTagValue, { color: LGColors.success }]}>{scannedProduct.size}</Text>
                  </View>
                )}
              </View>
              <View style={styles.priceSection}>
                <View style={styles.priceContainer}>
                  <Text style={styles.priceLabel}>售价</Text>
                  <Text style={styles.productPrice}>{formatCurrency(scannedProduct.sale_price)}</Text>
                </View>
                <View style={styles.barcodeContainer}>
                  <Text style={styles.barcodeLabel}>条码</Text>
                  <Text style={styles.productBarcode}>{scannedProduct.barcode}</Text>
                </View>
              </View>
              {scannedProduct.stock_quantity > 0 && !cartItems.some(item => item.barcode === scannedProduct.barcode) ? (
              <View style={styles.addToCartButtons}>
                <TouchableGlass onPress={handleAddToCart} style={styles.addToCartButton}>
                  <View style={styles.addToCartInner}>
                    <LGIcon name="cart-plus" size={22} color={LGColors.primary} />
                    <Text style={styles.addToCartText}>加入购物车</Text>
                  </View>
                </TouchableGlass>
                <TouchableGlass onPress={handleAddToCartAndGoBack} style={styles.addToCartAndGoButton}>
                  <View style={styles.addToCartInner}>
                    <LGIcon name="cart-check" size={22} color="#FFFFFF" />
                    <Text style={styles.addToCartAndGoText}>加入并返回</Text>
                  </View>
                </TouchableGlass>
                <TouchableGlass onPress={handleCancel} style={styles.cancelButton}>
                  <View style={styles.addToCartInner}>
                    <LGIcon name="close" size={20} color={LGColors.textSecondary} />
                  </View>
                </TouchableGlass>
              </View>
              ) : (
              <View style={styles.addToCartButtons}>
                <TouchableGlass onPress={handleCancel} style={styles.cancelOnlyButton}>
                  <View style={styles.addToCartInner}>
                    <LGIcon name="arrow-left" size={20} color={LGColors.textSecondary} />
                    <Text style={styles.cancelButtonText}>
                      {scannedProduct.stock_quantity <= 0 ? '返回扫码，无库存' : '返回扫码，已存在购物车'}
                    </Text>
                  </View>
                </TouchableGlass>
              </View>
              )}
            </View>
          </View>
        </View>
      )}

      <Portal>
        <Modal
          visible={showManualInput}
          onDismiss={() => setShowManualInput(false)}
          contentContainerStyle={styles.manualModal}
        >
          <Text style={styles.manualModalTitle}>手动输入条码</Text>
          <BarcodeInput onSubmit={handleManualSubmit} />
          <Button mode="text" onPress={() => setShowManualInput(false)} textColor={LGColors.textMuted}>
            取消
          </Button>
        </Modal>
      </Portal>

      <Snackbar visible={snackbarVisible} onDismiss={() => setSnackbarVisible(false)} duration={3000}>
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: LGColors.bgBase },
  header: {
    backgroundColor: LGColors.bgCardSolid,
    borderBottomWidth: 1,
    borderBottomColor: LGColors.borderSubtle,
    elevation: 0,
  },
  cameraHeader: {
    backgroundColor: 'rgba(26, 26, 46, 0.95)',
    elevation: 0,
  },
  headerActionBtn: {
    padding: 8,
    marginRight: 4,
    borderRadius: LGRadius.md,
  },
  headerTitle: { color: LGColors.textPrimary, fontWeight: '700', fontSize: 18, letterSpacing: 0.5 },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  permissionIconCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: LGColors.iridescentPurple,
    borderWidth: 2, borderColor: LGColors.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  permissionIconText: { fontSize: 28, color: LGColors.primary, fontWeight: '900' },
  permissionText: { textAlign: 'center', marginBottom: 16, color: LGColors.textSecondary, fontSize: 16 },
  permissionButton: {
    backgroundColor: LGColors.primary,
    borderRadius: LGRadius.pill,
    marginBottom: 8,
    ...LGShadows.elevated,
  },
  permissionButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15, paddingVertical: 12, paddingHorizontal: 24, textAlign: 'center' },
  cameraContainer: { flex: 1, position: 'relative' },
  camera: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(26, 26, 46, 0.4)',
  },
  scanFrame: { width: 260, height: 160, borderRadius: 16, backgroundColor: 'transparent', position: 'relative' },
  scanCorner: { position: 'absolute', width: 24, height: 24, borderColor: LGColors.secondaryLight },
  scanCornerTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 16, borderTopColor: LGColors.primaryLight, borderLeftColor: LGColors.primaryLight },
  scanCornerTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 16, borderTopColor: LGColors.secondary, borderRightColor: LGColors.secondary },
  scanCornerBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 16, borderBottomColor: LGColors.secondary, borderLeftColor: LGColors.secondary },
  scanCornerBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 16, borderBottomColor: LGColors.primaryLight, borderRightColor: LGColors.primaryLight },
  scanHint: {
    color: LGColors.secondaryLight, marginTop: 16,
    backgroundColor: 'rgba(26, 26, 46, 0.7)', paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: LGRadius.pill, fontSize: 13, fontWeight: '600', letterSpacing: 0.3,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(240, 242, 248, 0.85)',
  },
  loadingText: { color: LGColors.textSecondary, marginTop: 12, fontSize: 14 },
  productCardContainer: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  productCard: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    backgroundColor: LGColors.bgCard,
    borderWidth: 1, borderBottomWidth: 0,
    borderColor: LGColors.glassBorder,
    ...LGShadows.card, overflow: 'hidden',
  },
  productCardHighlight: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: 1, backgroundColor: LGColors.glassHighlight,
  },
  productCardContent: { padding: 16, paddingBottom: 16 },
  productHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  productName: { fontWeight: '800', fontSize: 22, color: LGColors.textPrimary, letterSpacing: -0.3, flex: 1, marginRight: 12, lineHeight: 28 },
  stockBadgeContainer: { alignItems: 'flex-end' },
  stockBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: LGRadius.pill },
  stockBadgeIn: { backgroundColor: LGColors.successLight },
  stockBadgeOut: { backgroundColor: LGColors.errorLight },
  stockBadgeText: { fontSize: 15, fontWeight: '700' },
  stockBadgeTextIn: { color: LGColors.success },
  stockBadgeTextOut: { color: LGColors.error },
  productMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10,marginStart: -5 },
  metaTag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 3, borderRadius: LGRadius.md },
  metaTagLabel: { fontSize: 11, fontWeight: '600', color: LGColors.textMuted, marginRight: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  metaTagValue: { fontSize: 13, fontWeight: '700', color: LGColors.primary },
  priceSection: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12, paddingTop: 6, borderTopWidth: 1, borderTopColor: LGColors.borderSubtle },
  priceContainer: { flex: 1 },
  priceLabel: { fontSize: 11, fontWeight: '600', color: LGColors.textMuted, marginBottom: 0, textTransform: 'uppercase', letterSpacing: 0.5 },
  productPrice: { fontWeight: '800', color: LGColors.primary, fontSize: 28, letterSpacing: -0.5 },
  barcodeContainer: { alignItems: 'flex-end' },
  barcodeLabel: { fontSize: 11, fontWeight: '600', color: LGColors.textMuted, marginBottom: 2, textTransform: 'uppercase', letterSpacing: 0.5 },
  productBarcode: { fontSize: 12, color: LGColors.textSecondary, fontFamily: 'monospace', fontWeight: '600' },
  addToCartButtons: { flexDirection: 'row', gap: 8, marginStart: -8, marginEnd: -8 },
  cancelButton: {
    width: 48,
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.pill,
    borderWidth: 1.5,
    borderColor: LGColors.borderSubtle,
  },
  cancelOnlyButton: {
    flex: 1,
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.pill,
    borderWidth: 1.5,
    borderColor: LGColors.borderSubtle,
  },
  cancelButtonText: { color: LGColors.textSecondary, fontWeight: '700', fontSize: 14, marginEnd: 8 },
  addToCartButton: {
    flex: 1,
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.pill,
    borderWidth: 1.5,
    borderColor: LGColors.border,
  },
  addToCartInner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', paddingVertical: 12, gap: 6,
  },
  addToCartText: { color: LGColors.primary, fontWeight: '700', fontSize: 14, marginEnd: 4 },
  addToCartAndGoButton: {
    flex: 1,
    backgroundColor: LGColors.primary,
    borderRadius: LGRadius.pill,
    ...LGShadows.elevated,
    borderWidth: 1.5,
    borderColor: LGColors.border,
  },
  addToCartAndGoText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14, marginEnd: 4 },
  manualModal: {
    backgroundColor: LGColors.bgCardSolid,
    margin: 24, padding: 20,
    borderRadius: LGRadius.lg,
    borderWidth: 1, borderColor: LGColors.borderSubtle,
  },
  manualModalTitle: {
    fontWeight: '700', marginBottom: 16,
    textAlign: 'center', color: LGColors.textPrimary,
  },
});
