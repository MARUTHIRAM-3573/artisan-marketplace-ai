import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { ProductCard } from '@/components/product/ProductCard';
import { CartProvider } from '@/state/cart/CartContext';
import { HomeScreen } from '../screens/HomeScreen';

import { CategoriesScreen } from '../screens/CategoriesScreen';
import { ProductDetailsScreen } from '../screens/ProductDetailsScreen';
import {
  marketplaceApi,
  mockMarketplaceApi,
  MOCK_PRODUCTS,
} from '../services/marketplaceApi';

describe('Marketplace API Service', () => {
  it('returns all mock products when no filter is provided', async () => {
    const products = await marketplaceApi.getProducts();
    expect(products.length).toBe(MOCK_PRODUCTS.length);
  });

  it('filters products by category', async () => {
    const textiles = await marketplaceApi.getProducts({ category: 'textiles' });
    expect(textiles.length).toBeGreaterThan(0);
    expect(textiles.every((p) => p.category === 'textiles')).toBe(true);
  });

  it('filters products by search query across fields', async () => {
    const results = await marketplaceApi.getProducts({ query: 'chanderi' });
    expect(results.length).toBe(1);
    expect(results[0].title.en).toContain('Chanderi');
  });

  it('retrieves single product by valid ID and null for invalid ID', async () => {
    const valid = await marketplaceApi.getProductById('prod-1');
    expect(valid?.id).toBe('prod-1');

    const invalid = await marketplaceApi.getProductById('non-existent-id');
    expect(invalid).toBeNull();
  });

  it('returns mock categories with bilingual names', async () => {
    const categories = await marketplaceApi.getCategories();
    expect(categories.length).toBeGreaterThanOrEqual(5);
    expect(categories[0].name.en).toBeTruthy();
    expect(categories[0].name.hi).toBeTruthy();
  });
});

describe('ProductCard Component', () => {
  const sampleProduct = MOCK_PRODUCTS[0];

  it('displays product name, price, artisan and category badge', async () => {
    const onPress = jest.fn();
    const view = await render(
      <ProductCard product={sampleProduct} lang="en" onPress={onPress} />
    );

    expect(view.getByText(sampleProduct.title.en)).toBeTruthy();
    expect(view.getByText(`By ${sampleProduct.artisanName} • ${sampleProduct.artisanLocation}`)).toBeTruthy();
    expect(view.getByText('₹3,499')).toBeTruthy();
    expect(view.getAllByText(sampleProduct.category).length).toBeGreaterThanOrEqual(1);

    fireEvent.press(view.getByRole('button', { name: `View ${sampleProduct.title.en}` }));
    expect(onPress).toHaveBeenCalledWith(sampleProduct);
  });

  it('displays Hindi title when lang is hi', async () => {
    const view = await render(
      <ProductCard product={sampleProduct} lang="hi" />
    );
    expect(view.getByText(sampleProduct.title.hi)).toBeTruthy();
  });
});

describe('Buyer HomeScreen', () => {
  it('renders products, title, and categories', async () => {
    const view = await render(<HomeScreen />);

    expect(view.getByText('Artisan Marketplace')).toBeTruthy();
    await waitFor(() => {
      expect(view.getByText('Handwoven Chanderi Silk Saree')).toBeTruthy();
    });
  });

  it('filters products via search query', async () => {
    const view = await render(<HomeScreen />);

    await waitFor(() => {
      expect(view.getByText('Handwoven Chanderi Silk Saree')).toBeTruthy();
    });

    const input = view.getByPlaceholderText('Search products, materials, or artisans...');
    fireEvent.changeText(input, 'brass');

    await waitFor(() => {
      expect(view.queryByText('Handwoven Chanderi Silk Saree')).toBeNull();
      expect(view.getByText('Handcrafted Dhokra Brass Elephant Figurine')).toBeTruthy();
    });
  });

  it('displays EmptyState when search produces no results and clears on action', async () => {
    const view = await render(<HomeScreen />);

    const input = view.getByPlaceholderText('Search products, materials, or artisans...');
    fireEvent.changeText(input, 'completely-unmatched-term-xyz');

    await waitFor(() => {
      expect(view.getByText('No Products Found')).toBeTruthy();
    });

    const clearButton = view.getByRole('button', { name: 'Clear Filters' });
    fireEvent.press(clearButton);

    await waitFor(() => {
      expect(view.getByText('Handwoven Chanderi Silk Saree')).toBeTruthy();
    });
  });

  it('toggles language between English and Hindi', async () => {
    const view = await render(<HomeScreen />);

    await waitFor(() => {
      expect(view.getByText('Handwoven Chanderi Silk Saree')).toBeTruthy();
    });

    const hindiBtn = view.getByRole('button', { name: 'Switch to Hindi' });
    fireEvent.press(hindiBtn);

    await waitFor(() => {
      expect(view.getByText('हथकरघा चंदेरी सिल्क साड़ी')).toBeTruthy();
    });
  });
});

describe('Buyer CategoriesScreen', () => {
  it('renders all craft categories', async () => {
    const view = await render(<CategoriesScreen />);

    expect(view.getByText('Craft Categories')).toBeTruthy();
    expect(view.getByText('Textiles')).toBeTruthy();
    expect(view.getByText('Pottery')).toBeTruthy();
    expect(view.getByText('Woodwork')).toBeTruthy();
    expect(view.getByText('Metalcraft')).toBeTruthy();
    expect(view.getByText('Jewelry')).toBeTruthy();
  });

  it('filters products when a category is selected', async () => {
    const view = await render(<CategoriesScreen />);

    await waitFor(() => {
      expect(view.getByText('Handwoven Chanderi Silk Saree')).toBeTruthy();
    });

    // Select Pottery
    const potteryBtn = view.getByRole('button', { name: 'Select Pottery' });
    fireEvent.press(potteryBtn);

    await waitFor(() => {
      expect(view.getByText('Blue Glazed Terracotta Vase')).toBeTruthy();
      expect(view.queryByText('Handwoven Chanderi Silk Saree')).toBeNull();
    });
  });
});

describe('Buyer ProductDetailsScreen', () => {
  const router = useRouter();

  it('displays complete product details for a valid product ID', async () => {
    const view = await render(
      <CartProvider>
        <ProductDetailsScreen />
      </CartProvider>
    );

    await waitFor(() => {
      expect(view.getByText('Handwoven Chanderi Silk Saree')).toBeTruthy();
      expect(view.getByText('₹3,499')).toBeTruthy();
      expect(view.getByText('Kamla Devi')).toBeTruthy();
      expect(view.getByText('📍 Chanderi, MP')).toBeTruthy();
      expect(view.getByText(/Fine zari border Chanderi silk saree/)).toBeTruthy();
      expect(view.getByText('Silk')).toBeTruthy();
      expect(view.getByText('Zari')).toBeTruthy();
      expect(view.getByText('Natural Dyes')).toBeTruthy();
    });
  });

  it('handles invalid product ID safely with EmptyState without crashing', async () => {
    jest.spyOn(marketplaceApi, 'getProductById').mockResolvedValueOnce(null);

    const view = await render(
      <CartProvider>
        <ProductDetailsScreen />
      </CartProvider>
    );

    await waitFor(() => {
      expect(view.getByText('Product Not Found')).toBeTruthy();
    });

    const returnBtn = view.getByRole('button', { name: 'Return to Marketplace' });
    expect(returnBtn).toBeTruthy();
    fireEvent.press(returnBtn);
    expect(router.back).toHaveBeenCalled();
  });
});

