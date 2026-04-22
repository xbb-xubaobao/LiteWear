import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
} from 'react-native';
import {
  Appbar,
  Text,
  FAB,
  ActivityIndicator,
  TextInput,
  Portal,
  Dialog,
  Button,
  Snackbar,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ProductsStackParamList } from '@/navigation/types';
import { getProductList, deleteProduct } from '@/api/index';
import ProductCard from '@/components/ProductCard';
import type { Product } from '@/types/product';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

export default function ProductListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProductsStackParamList>>();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchText, setSearchText] = useState('');
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [snackbarMsg, setSnackbarMsg] = useState('');

  const loadProducts = useCallback(async (reset = false) => {
    if (loading) return;
    setLoading(true);

    try {
      const currentPage = reset ? 1 : page;
      const result = await getProductList({
        page: currentPage,
        size: 20,
        keyword: searchKeyword,
      });

      const newProducts = result.items || [];
      if (reset) {
        setProducts(newProducts);
      } else {
        setProducts(prev => [...prev, ...newProducts]);
      }
      setTotal(result.total);
      setHasMore(newProducts.length === 20);
      if (reset) setPage(2);
      else setPage(currentPage + 1);
    } catch (err: any) {
      setSnackbarMsg(err.message || '加载商品列表失败');
    } finally {
      setLoading(false);
    }
  }, [loading, page, searchKeyword]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadProducts(true);
    setRefreshing(false);
  }, [loadProducts]);

  const onEndReached = useCallback(() => {
    if (hasMore && !loading) {
      loadProducts(false);
    }
  }, [hasMore, loading, loadProducts]);

  const handleSearch = useCallback(() => {
    setSearchKeyword(searchText.trim());
    loadProducts(true);
  }, [searchText, loadProducts]);

  const handleAddProduct = useCallback(() => {
    navigation.navigate('ProductForm', {});
  }, [navigation]);

  const handleEditProduct = useCallback((product: Product) => {
    navigation.navigate('ProductForm', { productId: product.id });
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
      setSnackbarMsg('商品删除成功');
    } catch (err: any) {
      setSnackbarMsg(err.message || '删除失败');
    } finally {
      setDeleting(false);
      setDeleteDialogVisible(false);
      setProductToDelete(null);
    }
  }, [productToDelete]);

  const renderItem = useCallback(({ item }: { item: Product }) => (
    <ProductCard
      product={item}
      onPress={handleEditProduct}
      onDelete={handleDeletePress}
    />
  ), [handleEditProduct, handleDeletePress]);

  const renderFooter = () => {
    if (!loading || products.length === 0) return null;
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
        <Text style={styles.emptyText}>暂无商品</Text>
        <Text style={styles.emptySubtext}>点击右下角 + 添加商品</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.appbar}>
        <Appbar.Content title="商品管理" titleStyle={styles.appbarTitle} />
      </Appbar.Header>

      <View style={styles.searchContainer}>
        <TextInput
          mode="outlined"
          placeholder="搜索商品名称/条码/款号"
          value={searchText}
          onChangeText={setSearchText}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          style={styles.searchInput}
          outlineColor={LGColors.border}
          activeOutlineColor={LGColors.primary}
          textColor={LGColors.textPrimary}
          right={<TextInput.Icon icon="magnify" onPress={handleSearch} />}
        />
      </View>

      <FlatList
        data={products}
        renderItem={renderItem}
        keyExtractor={item => String(item.id)}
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

      <FAB
        icon="plus"
        style={styles.fab}
        color={LGColors.textOnPrimary}
        onPress={handleAddProduct}
      />

      <Portal>
        <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)} style={{ borderRadius: 15 }}>
          <Dialog.Title>确认删除</Dialog.Title>
          <Dialog.Content>
            <Text>确定要删除商品 "{productToDelete?.name}" 吗？</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)} disabled={deleting}>取消</Button>
            <Button onPress={confirmDelete} loading={deleting} textColor={LGColors.error}>删除</Button>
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
  appbarTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: LGColors.textPrimary,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: LGColors.bgCardSolid,
    borderBottomWidth: 1,
    borderBottomColor: LGColors.border,
  },
  searchInput: {
    backgroundColor: LGColors.bgInput,
    fontSize: 14,
  },
  listContent: {
    paddingVertical: 8,
    flexGrow: 1,
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 16,
    color: LGColors.textMuted,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: LGColors.textMuted,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: LGColors.primary,
    borderRadius: 28,
  },
  snackbar: {
    backgroundColor: LGColors.textPrimary,
  },
});