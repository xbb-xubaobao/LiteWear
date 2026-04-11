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
  IconButton,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { scanProduct } from '@/api/sales';
import { useCartStore } from '@/hooks/useCartStore';
import { formatCurrency } from '@/utils/format';
import BarcodeInput from '@/components/BarcodeInput';
import TouchableGlass from '@/components/TouchableGlass';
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
        if (product.stock_quantity <= 0) {
          setSnackbarMessage(`库存不足: ${product.name}`);
          setSnackbarVisible(true);
          setTimeout(() => { setIsScanning(true); }, 1500);
          return;
        }
        const exists = cartItems.some(item => item.barcode === barcode);
        if (exists) {
          setSnackbarMessage(`商品已存在: ${product.name}`);
          setSnackbarVisible(true);
          setTimeout(() => { setIsScanning(true); }, 1500);
          return;
        }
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
    [lastScannedBarcode, cartItems]
  );

  const handleAddToCart = useCallback(() => {
    if (scannedProduct) {
      addItem(scannedProduct);
      setSnackbarMessage(`已添加: ${scannedProduct.name}`);
      setSnackbarVisible(true);
      setScannedProduct(null);
      setTimeout(() => { setIsScanning(true); }, 500);
    }
  }, [scannedProduct, addItem]);

  const handleAddToCartAndGoBack = useCallback(() => {
    if (scannedProduct) {
      addItem(scannedProduct);
      navigation.goBack();
    }
  }, [scannedProduct, addItem, navigation]);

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
        <Appbar.Content title="扫码" titleStyle={{ color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.3 }} />
        <Appbar.Action icon="keyboard" onPress={() => setShowManualInput(true)} color={LGColors.secondaryLight} />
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
              <Text style={styles.productName}>{scannedProduct.name}</Text>
              <View style={styles.productDetails}>
                <View style={[styles.productChip, { backgroundColor: LGColors.iridescentBlue }]}>
                  <Text style={[styles.productChipText, { color: LGColors.secondaryDark }]}>{scannedProduct.style_no}</Text>
                </View>
                {scannedProduct.color && (
                  <View style={[styles.productChip, { backgroundColor: LGColors.iridescentPink }]}>
                    <Text style={[styles.productChipText, { color: LGColors.accentDark }]}>{scannedProduct.color}</Text>
                  </View>
                )}
                {scannedProduct.size && (
                  <View style={[styles.productChip, { backgroundColor: LGColors.iridescentGreen }]}>
                    <Text style={[styles.productChipText, { color: LGColors.success }]}>{scannedProduct.size}</Text>
                  </View>
                )}
              </View>
              <View style={styles.productFooter}>
                <View>
                  <Text style={styles.productPrice}>{formatCurrency(scannedProduct.sale_price)}</Text>
                  <Text style={styles.productBarcode}>{scannedProduct.barcode}</Text>
                </View>
                <Text
                  style={[styles.stockStatus, scannedProduct.stock_quantity > 0 ? styles.stockIn : styles.stockOut]}
                >
                  {scannedProduct.stock_quantity > 0 ? `库存: ${scannedProduct.stock_quantity}` : '无库存'}
                </Text>
              </View>
              <View style={styles.addToCartButtons}>
                <TouchableGlass onPress={handleAddToCart} style={styles.addToCartButton}>
                  <View style={styles.addToCartInner}>
                    <IconButton icon="cart-plus" size={18} iconColor={LGColors.primary} style={{ margin: 0, padding: 0 }} />
                    <Text style={styles.addToCartText}>加入购物车</Text>
                  </View>
                </TouchableGlass>
                <TouchableGlass onPress={handleAddToCartAndGoBack} style={styles.addToCartAndGoButton}>
                  <View style={styles.addToCartInner}>
                    <IconButton icon="cart-check" size={18} iconColor="#FFFFFF" style={{ margin: 0, padding: 0 }} />
                    <Text style={styles.addToCartAndGoText}>加入并返回</Text>
                  </View>
                </TouchableGlass>
              </View>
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
  headerTitle: { color: LGColors.textPrimary, fontWeight: '800', letterSpacing: -0.3 },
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
  productCardContent: { padding: 16, paddingBottom: 20 },
  productName: { fontWeight: '800', fontSize: 20, color: LGColors.textPrimary, marginBottom: 10, letterSpacing: -0.2 },
  productDetails: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  productChip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: LGRadius.pill },
  productChipText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  productFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  productPrice: { fontWeight: '800', color: LGColors.primary, fontSize: 24, letterSpacing: -0.5 },
  productBarcode: { fontSize: 12, color: LGColors.textMuted, marginTop: 2 },
  stockStatus: { fontWeight: '700', fontSize: 14, letterSpacing: 0.3 },
  stockIn: { color: LGColors.success },
  stockOut: { color: LGColors.error },
  addToCartButtons: { flexDirection: 'row', gap: 8, marginTop: 12 },
  addToCartButton: {
    flex: 1,
    backgroundColor: LGColors.iridescentPurple,
    borderRadius: LGRadius.pill,
    borderWidth: 1.5,
    borderColor: LGColors.primaryLight,
  },
  addToCartInner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', paddingVertical: 10, gap: 4,
  },
  addToCartText: { color: LGColors.primary, fontWeight: '700', fontSize: 13 },
  addToCartAndGoButton: {
    flex: 1,
    backgroundColor: LGColors.primary,
    borderRadius: LGRadius.pill,
    ...LGShadows.elevated,
  },
  addToCartAndGoText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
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
