import { useEffect, useState, useCallback } from 'react';
import type { Category, Product, SupportedLanguage } from '@/types/product';
import { marketplaceApi, type MarketplaceService } from '../services/marketplaceApi';

export function useProducts(
  initialCategory = 'all',
  service: MarketplaceService = marketplaceApi
) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [lang, setLang] = useState<SupportedLanguage>('en');

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, prods] = await Promise.all([
        service.getCategories(),
        service.getProducts({
          category: selectedCategory,
          query: searchQuery,
        }),
      ]);
      setCategories(cats);
      setProducts(prods);
    } catch {
      setError('Unable to load products. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedCategory, service]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return {
    products,
    categories,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    lang,
    setLang,
    refresh: loadData,
  };
}

export function useProductDetails(
  id: string,
  service: MarketplaceService = marketplaceApi
) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [lang, setLang] = useState<SupportedLanguage>('en');

  const loadProduct = useCallback(async () => {
    if (!id) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const result = await service.getProductById(id);
      if (!result) {
        setNotFound(true);
      } else {
        setProduct(result);
      }
    } catch {
      setError('Failed to load product details.');
    } finally {
      setLoading(false);
    }
  }, [id, service]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  return {
    product,
    loading,
    error,
    notFound,
    lang,
    setLang,
    refresh: loadProduct,
  };
}
