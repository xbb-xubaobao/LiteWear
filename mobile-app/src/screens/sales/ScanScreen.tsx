import React, { useState, useRef, useCallback, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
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
import type { Product as ProductType } from '@/types/product';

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

  // Request camera permission on mount
  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  const handleBarcodeScanned = useCallback(
    async ({ data: barcode }: { data: string }) => {
      // Debounce: ignore scans within 2 seconds of the same barcode
      const now = Date.now();
      if (barcode === lastScannedBarcode && now - lastScanTime.current < 2000) {
        return;
      }

      // Pause scanning while processing
      setIsScanning(false);
      setLastScannedBarcode(barcode);
      lastScanTime.current = now;
      setIsLoading(true);
      setScannedProduct(null);

      try {
        const product = await scanProduct(barcode);

        // Check stock
        if (product.stock_quantity <= 0) {
          setSnackbarMessage(`库存不足: ${product.name}`);
          setSnackbarVisible(true);
          setTimeout(() => { setIsScanning(true); }, 1500);
          return;
        }

        // Check duplicate in cart
        const exists = cartItems.some(item => item.barcode === barcode);
        if (exists) {
          setSnackbarMessage(`商品已存在: ${product.name}`);
          setSnackbarVisible(true);
          setTimeout(() => { setIsScanning(true); }, 1500);
          return;
        }

        setScannedProduct(product);
      } catch (error: any) {
        const message =
          error?.response?.data?.message || error?.message || '商品未找到';
        setSnackbarMessage(message);
        setSnackbarVisible(true);
        // Resume scanning after error
        setTimeout(() => {
          setIsScanning(true);
        }, 1500);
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
      // Resume scanning after adding
      setTimeout(() => {
        setIsScanning(true);
      }, 500);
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
        const message =
          error?.response?.data?.message || error?.message || '商品未找到';
        setSnackbarMessage(message);
        setSnackbarVisible(true);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const handleGoBack = () => {
    navigation.goBack();
  };

  // Permission not granted
  if (!permission) {
    return (
      <View style={styles.container}>
        <Appbar.Header>
          <Appbar.BackAction onPress={handleGoBack} />
          <Appbar.Content title="扫码" />
        </Appbar.Header>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" />
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Appbar.Header>
          <Appbar.BackAction onPress={handleGoBack} />
          <Appbar.Content title="扫码" />
        </Appbar.Header>
        <View style={styles.centerContent}>
          <Text variant="titleMedium" style={styles.permissionText}>
            需要相机权限才能扫码
          </Text>
          <Button mode="contained" onPress={requestPermission} style={styles.permissionButton}>
            授予权限
          </Button>
          <Button mode="text" onPress={() => setShowManualInput(true)} style={styles.manualButton}>
            手动输入条码
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <Appbar.Header>
        <Appbar.BackAction onPress={handleGoBack} />
        <Appbar.Content title="扫码" />
        <Appbar.Action
          icon="keyboard"
          onPress={() => setShowManualInput(true)}
        />
      </Appbar.Header>

      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{
            barcodeTypes: [
              'qr',
              'ean13',
              'ean8',
              'code128',
              'code39',
              'upc_e',
              'upc_a',
            ],
          }}
          onBarcodeScanned={isScanning ? handleBarcodeScanned : undefined}
        />
        {/* Scanning overlay */}
        <View style={styles.overlay}>
          <View style={styles.scanFrame} />
          <Text variant="bodyMedium" style={styles.scanHint}>
            将条码对准扫描框
          </Text>
        </View>
      </View>

      {/* Loading indicator */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#ffffff" />
          <Text variant="bodyMedium" style={styles.loadingText}>
            正在查询商品...
          </Text>
        </View>
      )}

      {/* Scanned Product Card */}
      {scannedProduct && (
        <View style={styles.productCardContainer}>
          <Card style={styles.productCard} elevation={4}>
            <Card.Content>
              <Text variant="titleLarge" style={styles.productName}>
                {scannedProduct.name}
              </Text>
              <View style={styles.productDetails}>
                <Text variant="bodyMedium">
                  款号: {scannedProduct.style_no}
                </Text>
                {scannedProduct.color && (
                  <Text variant="bodyMedium">
                    颜色: {scannedProduct.color}
                  </Text>
                )}
                {scannedProduct.size && (
                  <Text variant="bodyMedium">
                    尺码: {scannedProduct.size}
                  </Text>
                )}
                <Text variant="bodyMedium">
                  条码: {scannedProduct.barcode}
                </Text>
              </View>
              <View style={styles.productFooter}>
                <Text variant="headlineSmall" style={styles.productPrice}>
                  {formatCurrency(scannedProduct.sale_price)}
                </Text>
                <Text
                  variant="bodySmall"
                  style={[
                    styles.stockStatus,
                    scannedProduct.stock_quantity > 0
                      ? styles.stockIn
                      : styles.stockOut,
                  ]}
                >
                  {scannedProduct.stock_quantity > 0
                    ? `库存: ${scannedProduct.stock_quantity}`
                    : '无库存'}
                </Text>
              </View>
              <View style={styles.addToCartButtons}>
                <Button
                  mode="outlined"
                  onPress={handleAddToCart}
                  style={styles.addToCartButton}
                  icon="cart-plus"
                >
                  加入购物车
                </Button>
                <Button
                  mode="contained"
                  onPress={handleAddToCartAndGoBack}
                  style={styles.addToCartAndGoButton}
                  icon="cart-check"
                >
                  加入并返回
                </Button>
              </View>
            </Card.Content>
          </Card>
        </View>
      )}

      {/* Manual Input Modal */}
      <Portal>
        <Modal
          visible={showManualInput}
          onDismiss={() => setShowManualInput(false)}
          contentContainerStyle={styles.manualModal}
        >
          <Text variant="titleMedium" style={styles.manualModalTitle}>
            手动输入条码
          </Text>
          <BarcodeInput onSubmit={handleManualSubmit} />
          <Button mode="text" onPress={() => setShowManualInput(false)}>
            取消
          </Button>
        </Modal>
      </Portal>

      {/* Snackbar */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  permissionText: {
    textAlign: 'center',
    marginBottom: 16,
    color: '#fff',
  },
  permissionButton: {
    marginBottom: 8,
  },
  manualButton: {
    marginTop: 8,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  scanFrame: {
    width: 250,
    height: 150,
    borderWidth: 2,
    borderColor: '#22c55e',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  scanHint: {
    color: '#fff',
    marginTop: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  loadingText: {
    color: '#fff',
    marginTop: 12,
  },
  productCardContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  productCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 16,
  },
  productName: {
    fontWeight: '700',
    marginBottom: 8,
  },
  productDetails: {
    gap: 4,
    marginBottom: 12,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  productPrice: {
    fontWeight: '700',
    color: '#2563eb',
  },
  stockStatus: {
    fontWeight: '500',
  },
  stockIn: {
    color: '#22c55e',
  },
  stockOut: {
    color: '#ef4444',
  },
  addToCartButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  addToCartButton: {
    flex: 1,
    borderRadius: 8,
  },
  addToCartAndGoButton: {
    flex: 1,
    borderRadius: 8,
  },
  manualModal: {
    backgroundColor: 'white',
    margin: 24,
    padding: 20,
    borderRadius: 16,
  },
  manualModalTitle: {
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
});
