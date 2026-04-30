import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  ScrollView,
} from 'react-native';
import {
  Appbar,
  Text,
  ActivityIndicator,
  TextInput,
  Portal,
  Dialog,
  Button,
  Snackbar,
  Icon,
} from 'react-native-paper';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ProductsStackParamList } from '@/navigation/types';
import { getProductList, deleteProduct, getProductSummary } from '@/api/index';
import ProductCard from '@/components/ProductCard';
import TouchableGlass from '@/components/TouchableGlass';
import type { Product } from '@/types/product';
import LGIcon from '@/components/LGIcon';
import { LGColors, LGRadius, LGShadows, LGSpacing } from '@/theme/liquidGlass';

export default function ProductListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProductsStackParamList>>();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchText, setSearchText] = useState('');
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [searching, setSearching] = useState(false);
  const [snackbarMsg, setSnackbarMsg] = useState('');
  const [summary, setSummary] = useState({
    total_style_count: 0,
    total_piece_count: 0,
    in_stock_style_count: 0,
    in_stock_piece_count: 0,
  });
  const pageRef = useRef(1);
  const loadingRef = useRef(false);

  const loadProducts = useCallback(async (reset = false, keywordOverride?: string) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);

    try {
      const currentPage = reset ? 1 : pageRef.current;
      const keyword = keywordOverride ?? searchKeyword;
      const result = await getProductList({
        page: currentPage,
        size: 20,
        keyword,
      });

      const newProducts = result.items || [];
      if (reset) {
        setProducts(newProducts);
      } else {
        setProducts(prev => [...prev, ...newProducts]);
      }
      setTotal(result.total);
      if (reset) {
        pageRef.current = 2;
      } else {
        pageRef.current = currentPage + 1;
      }

      const loadedCount = reset
        ? newProducts.length
        : (currentPage - 1) * 20 + newProducts.length;
      setHasMore(loadedCount < result.total);
    } catch (err: any) {
      setSnackbarMsg(err.message || '加载商品列表失败');
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [searchKeyword]);

  const loadSummary = useCallback(async () => {
    try {
      const result = await getProductSummary();
      setSummary(result);
    } catch (err: any) {
      setSnackbarMsg(err.message || '加载商品统计失败');
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadProducts(true), loadSummary()]);
    setRefreshing(false);
  }, [loadProducts, loadSummary]);

  const onEndReached = useCallback(() => {
    if (hasMore && !loading && !refreshing && products.length < total) {
      loadProducts(false);
    }
  }, [hasMore, loading, refreshing, products.length, total, loadProducts]);

  const handleSearch = useCallback(async () => {
    const keyword = searchText.trim();
    setSearchKeyword(keyword);
    pageRef.current = 1;
    setHasMore(true);
    setSearching(true);
    await loadProducts(true, keyword);
    setSearching(false);
  }, [searchText, loadProducts]);

  const handleAddProduct = useCallback(() => {
    navigation.navigate('ProductForm', {});
  }, [navigation]);

  const handleEditProduct = useCallback((product: Product) => {
    navigation.navigate('ProductForm', { productId: product.id });
  }, [navigation]);

  const handleCopyProduct = useCallback((product: Product) => {
    navigation.navigate('ProductForm', { copyFromProductId: product.id });
  }, [navigation]);

  const handleDeletePress = useCallback((product: Product) => {
    setProductToDelete(product);
    setDeleteDialogVisible(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!productToDelete) return;
    setDeleting(true);
    try {
      await deleteProduct(productToDelete.id);
      setProducts(prev => prev.filter(p => p.id !== productToDelete.id));
      setTotal(prev => (prev > 0 ? prev - 1 : 0));
      await loadSummary();
      setSnackbarMsg('商品删除成功');
    } catch (err: any) {
      setSnackbarMsg(err.message || '删除失败');
    } finally {
      setDeleting(false);
      setDeleteDialogVisible(false);
      setProductToDelete(null);
    }
  }, [productToDelete, loadSummary]);

  useFocusEffect(
    useCallback(() => {
      pageRef.current = 1;
      setHasMore(true);
      loadProducts(true, searchKeyword);
      loadSummary();
    }, [loadProducts, loadSummary, searchKeyword])
  );

  const renderItem = useCallback(({ item }: { item: Product }) => (
    <ProductCard
      product={item}
      onPress={handleEditProduct}
      onCopy={handleCopyProduct}
      onDelete={handleDeletePress}
    />
  ), [handleEditProduct, handleCopyProduct, handleDeletePress]);

  const renderFooter = () => {
    if (!loading || products.length === 0 || !hasMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={LGColors.primary} />
      </View>
    );
  };

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconWrap}>
          <Icon source="package-variant-closed" size={44} color={LGColors.primaryLight} />
        </View>
        <Text style={styles.emptyText}>暂无商品</Text>
        <Text style={styles.emptySubtext}>点击右下角「+」添加第一个商品</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.appbar}>
        <Appbar.Content title="商品管理" titleStyle={styles.appbarTitle} />
        <TouchableGlass onPress={handleAddProduct} style={styles.appbarAction}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 0 }}>
            <LGIcon name="plus-circle" size={30} color={LGColors.primary} />
            <LGIcon name="add-circle" size={18} color={LGColors.primary} style={{ marginStart: -4, marginBottom: 0 }} />
          </View>
        </TouchableGlass>
      </Appbar.Header>

      <View style={styles.summarySection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.summaryRow}
        >
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>总商品款数</Text>
            <Text style={[styles.summaryValue, styles.summaryValuePurple]}>{summary.total_style_count}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>总商品件数</Text>
            <Text style={[styles.summaryValue, styles.summaryValueBlue]}>{summary.total_piece_count}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>总在库款数</Text>
            <Text style={[styles.summaryValue, styles.summaryValuePink]}>{summary.in_stock_style_count}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>总在库件数</Text>
            <Text style={[styles.summaryValue, styles.summaryValueGreen]}>{summary.in_stock_piece_count}</Text>
          </View>
        </ScrollView>
      </View>

      <View style={styles.searchSection}>
        <TextInput
          mode="outlined"
          dense
          placeholder="搜索名称、条码或款号"
          value={searchText}
          onChangeText={setSearchText}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          style={styles.searchInput}
          outlineStyle={styles.searchOutline}
          outlineColor={LGColors.border}
          activeOutlineColor={LGColors.primary}
          textColor={LGColors.textPrimary}
          placeholderTextColor={LGColors.textMuted}
          right={<TextInput.Icon icon={() => searching ? <ActivityIndicator size="small" color={LGColors.primary} /> : <LGIcon name="magnify" size={22} color={LGColors.primary} />} onPress={handleSearch} rippleColor="transparent" />}
        />
      </View>

      <View style={styles.listHeaderOuter}>
        <Text style={styles.listHeaderLabel}>全部商品</Text>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>{total > 0 ? total : products.length} 件</Text>
        </View>
      </View>

      <FlatList
        data={products}
        renderItem={renderItem}
        keyExtractor={item => String(item.id)}
        ListHeaderComponent={null}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[LGColors.primary]}
            tintColor={LGColors.primary}
          />
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
      />

      <Portal>
        <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)} style={{ backgroundColor: LGColors.bgCardSolid, borderRadius: LGRadius.lg }}>
          <Dialog.Title style={{ color: LGColors.textPrimary }}>确认删除</Dialog.Title>
          <Dialog.Content>
            <Text style={{ color: LGColors.textSecondary, fontSize: 14 }}>确定要删除商品 "{productToDelete?.name}" 吗？</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)} disabled={deleting} textColor={LGColors.textMuted} labelStyle={{ marginHorizontal: 10 }}>取消</Button>
            <Button 
              onPress={confirmDelete} 
              loading={deleting} 
              textColor={LGColors.white} 
              buttonColor={LGColors.error}
              labelStyle={{ marginHorizontal: 25 }}
            >删除</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={!!snackbarMsg}
        onDismiss={() => setSnackbarMsg('')}
        duration={3000}
        style={styles.snackbar}
      >
        {snackbarMsg}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LGColors.bgBase,
  },
  appbar: {
    backgroundColor: LGColors.bgCardSolid,
    ...LGShadows.tab,
  },
  appbarAction: {
    padding: 8,
    marginRight: 0,
    borderRadius: LGRadius.md,
  },
  appbarTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: LGColors.textPrimary,
    letterSpacing: 0.5,
  },
  searchSection: {
    paddingHorizontal: LGSpacing.lg,
    paddingTop: 2,
    paddingBottom: 1,
    backgroundColor: LGColors.bgBase,
  },
  summarySection: {
    paddingTop: LGSpacing.sm,
    backgroundColor: LGColors.bgBase,
  },
  summaryRow: {
    paddingHorizontal: LGSpacing.lg,
    paddingBottom: LGSpacing.xs,
    flexDirection: 'row',
    gap: LGSpacing.sm,
  },
  summaryCard: {
    minWidth: 90,
    backgroundColor: LGColors.bgCardSolid,
    borderRadius: LGRadius.sm,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
    paddingVertical: 6,
    paddingHorizontal: 10,
    ...LGShadows.subtle,
  },
  summaryLabel: {
    fontSize: 11,
    color: LGColors.textMuted,
    marginBottom: 1,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '800',
    color: LGColors.primary,
    marginStart: 2,
    letterSpacing: 0,
  },
  summaryValuePurple: {
    color: '#7C4DFF',
  },
  summaryValueBlue: {
    color: '#00A6FB',
  },
  summaryValuePink: {
    color: '#FF4D9D',
  },
  summaryValueGreen: {
    color: '#00C48C',
  },
  searchInput: {
    backgroundColor: LGColors.bgCardSolid,
    fontSize: 15,
  },
  searchOutline: {
    borderRadius: LGRadius.md,
  },
  listContent: {
    paddingTop: 1,
    paddingBottom: 96,
    flexGrow: 1,
  },
  listHeaderOuter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: LGSpacing.lg,
    paddingBottom: 5,
    paddingTop: LGSpacing.xs,
    backgroundColor: LGColors.bgBase,
    marginHorizontal: 10,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: LGSpacing.lg,
    paddingBottom: 6,
    paddingTop: LGSpacing.xs,
  },
  listHeaderLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: LGColors.textSecondary,
    letterSpacing: 0.2,
  },
  countPill: {
    backgroundColor: LGColors.chipPrimary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: LGRadius.pill,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: LGColors.primary,
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: LGSpacing.xl,
    paddingTop: 72,
    minHeight: 320,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: LGColors.bgCardSolid,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: LGSpacing.lg,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
    ...LGShadows.subtle,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: '700',
    color: LGColors.textSecondary,
    marginBottom: LGSpacing.sm,
  },
  emptySubtext: {
    fontSize: 14,
    color: LGColors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  snackbar: {
    backgroundColor: LGColors.textPrimary,
  },
});