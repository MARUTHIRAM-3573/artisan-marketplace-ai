import { apiClient, getFullMediaUrl } from '@/services/api/client';
import { apiEndpoints } from '@/services/api/endpoints';
import { ApiClientError } from '@/services/api/errors';
import type { Category, Product } from '@/types/product';

export interface MarketplaceFilter {
  category?: string;
  query?: string;
}

export interface MarketplaceService {
  getProducts(filter?: MarketplaceFilter): Promise<Product[]>;
  getProductById(id: string): Promise<Product | null>;
  getCategories(): Promise<Category[]>;
}

export const MOCK_CATEGORIES: Category[] = [
  {
    id: 'textiles',
    name: { en: 'Textiles', hi: 'वस्त्र व हथकरघा' },
    description: {
      en: 'Handloom sarees, dupattas, and organic cotton weaves',
      hi: 'हथकरघा साड़ियां, दुपट्टे और जैविक सूती वस्त्र',
    },
    icon: '🧵',
  },
  {
    id: 'pottery',
    name: { en: 'Pottery', hi: 'मिट्टी के बर्तन' },
    description: {
      en: 'Terracotta cookware, glazed vases, and decorative earthenware',
      hi: 'टेराकोटा के बर्तन, फूलदान और सजावटी मिट्टी के शिल्प',
    },
    icon: '🏺',
  },
  {
    id: 'woodwork',
    name: { en: 'Woodwork', hi: 'काष्ठकला' },
    description: {
      en: 'Hand-carved sheesham and teak artifacts, boxes, and decor',
      hi: 'शीशम और सागौन की नक्काशीदार वस्तुएं और बक्से',
    },
    icon: '🪵',
  },
  {
    id: 'metalcraft',
    name: { en: 'Metalcraft', hi: 'धातुकला' },
    description: {
      en: 'Dhokra tribal art, brass diyas, and copper vessels',
      hi: 'ढोकरा जनजातीय कला, पीतल के दीये और तांबे के बर्तन',
    },
    icon: '🪔',
  },
  {
    id: 'jewelry',
    name: { en: 'Jewelry', hi: 'पारंपरिक आभूषण' },
    description: {
      en: 'Meenakari, beaded jewelry, and handcrafted silver ornaments',
      hi: 'मीनाकारी, मोतियों के आभूषण और पारंपरिक हस्तनिर्मित गहने',
    },
    icon: '💎',
  },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    title: {
      en: 'Handwoven Chanderi Silk Saree',
      hi: 'हथकरघा चंदेरी सिल्क साड़ी',
    },
    description: {
      en: 'Fine zari border Chanderi silk saree naturally dyed by master weavers of Madhya Pradesh. Lightweight and elegant for festive occasions.',
      hi: 'मध्य प्रदेश के कुशल बुनकरों द्वारा प्राकृतिक रंगों से तैयार महीन ज़री बॉर्डर चंदेरी सिल्क साड़ी। त्योहारों के लिए सुंदर और हल्की।',
    },
    price: 3499,
    category: 'textiles',
    materials: ['Silk', 'Zari', 'Natural Dyes'],
    artisanName: 'Kamla Devi',
    artisanLocation: 'Chanderi, MP',
    inStock: true,
  },
  {
    id: 'prod-2',
    title: {
      en: 'Blue Glazed Terracotta Vase',
      hi: 'नीला ग्लेज्ड टेराकोटा फूलदान',
    },
    description: {
      en: 'Wheel-thrown clay vase featuring traditional floral slip engraving and eco-friendly lead-free glazing.',
      hi: 'पारंपरिक फूलों की नक्काशी और पर्यावरण-अनुकूल सीसा-रहित पॉलिश से चाक पर गढ़ा गया मिट्टी का फूलदान।',
    },
    price: 899,
    category: 'pottery',
    materials: ['Clay', 'Terracotta', 'Mineral Glaze'],
    artisanName: 'Rameshwar Prajapati',
    artisanLocation: 'Khurja, UP',
    inStock: true,
  },
  {
    id: 'prod-3',
    title: {
      en: 'Carved Sheesham Wood Keepsake Box',
      hi: 'नक्काशीदार शीशम लकड़ी का स्मृति बक्सा',
    },
    description: {
      en: 'Intricately hand-carved solid Indian rosewood keepsake box with brass inlay latch and velvet interior lining.',
      hi: 'पीतल की कुंडी और मखमली अस्तर से सुसज्जित, ठोस शीशम की लकड़ी पर बारीक नक्काशीदार बक्सा।',
    },
    price: 1250,
    category: 'woodwork',
    materials: ['Sheesham Wood', 'Brass', 'Velvet'],
    artisanName: 'Mohammad Yusuf',
    artisanLocation: 'Saharanpur, UP',
    inStock: true,
  },
  {
    id: 'prod-4',
    title: {
      en: 'Handcrafted Dhokra Brass Elephant Figurine',
      hi: 'हस्तनिर्मित ढोकरा पीतल हाथी मूर्ति',
    },
    description: {
      en: 'Ancient lost-wax bell metal casting representing indigenous tribal wildlife artistry with intricate wire-thread motifs.',
      hi: 'हजारों साल पुरानी लॉस्ट-वैक्स पद्धति से निर्मित जनजातीय पीतल शिल्प, जिसमें महीन तारों के डिज़ाइन हैं।',
    },
    price: 1850,
    category: 'metalcraft',
    materials: ['Brass', 'Bell Metal'],
    artisanName: 'Budhram Baghel',
    artisanLocation: 'Bastar, Chhattisgarh',
    inStock: true,
  },
  {
    id: 'prod-5',
    title: {
      en: 'Meenakari Peacock Chandbali Earrings',
      hi: 'मीनाकारी मोर रूपांकित चांदबाली झुमके',
    },
    description: {
      en: 'Vibrant enamel hand-painted earrings finished with freshwater seed pearls and gold-toned brass filigree.',
      hi: 'ताजे पानी के मोतियों और सुनहरी जालीदार नक्काशी के साथ जीवंत मीनाकारी से रंगे पारंपरिक झुमके।',
    },
    price: 950,
    category: 'jewelry',
    materials: ['Brass', 'Enamel', 'Pearls'],
    artisanName: 'Gita Soni',
    artisanLocation: 'Jaipur, Rajasthan',
    inStock: true,
  },
  {
    id: 'prod-6',
    title: {
      en: 'Handloom Ikat Cotton Dupatta',
      hi: 'हथकरघा इकत सूती दुपट्टा',
    },
    description: {
      en: 'Geometric tie-dye woven cotton dupatta crafted by heritage weavers with breathable organic yarn.',
      hi: 'विरासत बुनकरों द्वारा सांस लेने योग्य जैविक धागों से बुना गया ज्यामितीय टाई-डाई सूती दुपट्टा।',
    },
    price: 1100,
    category: 'textiles',
    materials: ['Cotton', 'Vegetable Dyes'],
    artisanName: 'Narasimha Swamy',
    artisanLocation: 'Pochampally, Telangana',
    inStock: true,
  },
  {
    id: 'prod-7',
    title: {
      en: 'Earthen Traditional Cooking Handi',
      hi: 'पारंपरिक मिट्टी की पकाने वाली हांडी',
    },
    description: {
      en: 'Unglazed river clay cooking pot that preserves natural nutrients and imparts authentic earthy aroma to slow-cooked dishes.',
      hi: 'नदी की शुद्ध मिट्टी से बनी हांडी जो पोषक तत्वों को सुरक्षित रखती है और भोजन को सोंधी सुगंध देती है।',
    },
    price: 650,
    category: 'pottery',
    materials: ['River Clay', 'Terracotta'],
    artisanName: 'Rameshwar Prajapati',
    artisanLocation: 'Khurja, UP',
    inStock: true,
  },
  {
    id: 'prod-8',
    title: {
      en: 'Engraved Brass Diya with Peacock Arch',
      hi: 'नक्काशीदार पीतल का मोर मेहराब दीया',
    },
    description: {
      en: 'Solid brass ceremonial oil lamp featuring handcrafted floral engravings and auspicious peacock motif.',
      hi: 'शुभ मोर मेहराब और फूलों की नक्काशी से सजा हुआ ठोस पीतल का पूजन तेल दीया।',
    },
    price: 1400,
    category: 'metalcraft',
    materials: ['Brass'],
    artisanName: 'Deepak Verma',
    artisanLocation: 'Moradabad, UP',
    inStock: true,
  },
];

interface BackendProductSummary {
  id: string;
  title: { en: string; hi: string };
  description: { en: string; hi: string };
  price: number;
  category: string;
  categoryId?: string;
  artisanName?: string;
  imageUrl?: string;
  materials?: string[];
  publishedAt?: string;
}

interface BackendProductDetail {
  id: string;
  title: { en: string; hi: string };
  description: { en: string; hi: string };
  price: number;
  category: string;
  materials?: string[];
  keywords?: string[];
  artisanName?: string;
  artisanId?: string;
  imageUrl?: string;
  images?: Array<{ url: string }>;
  inStock?: boolean;
}

interface BackendCategory {
  id: string;
  slug?: string;
  name: { en: string; hi: string };
  description?: { en: string; hi: string };
  icon?: string;
}

function mapSummaryToProduct(item: BackendProductSummary): Product {
  return {
    id: String(item.id),
    title: item.title,
    description: item.description,
    price: Number(item.price),
    category: item.category || item.categoryId || 'craft',
    materials: item.materials,
    artisanName: item.artisanName || 'Artisan',
    imageUrl: getFullMediaUrl(item.imageUrl),
    inStock: true,
  };
}

function mapDetailToProduct(item: BackendProductDetail): Product {
  return {
    id: String(item.id),
    title: item.title,
    description: item.description,
    price: Number(item.price),
    category: item.category || 'craft',
    materials: item.materials,
    artisanName: item.artisanName || 'Artisan',
    imageUrl: getFullMediaUrl(item.imageUrl || (item.images && item.images[0]?.url)),
    inStock: item.inStock ?? true,
  };
}

export const mockMarketplaceApi: MarketplaceService = {
  async getProducts(filter) {
    let result = [...MOCK_PRODUCTS];

    if (filter?.category && filter.category.toLowerCase() !== 'all') {
      const targetCategory = filter.category.toLowerCase();
      result = result.filter((p) => p.category.toLowerCase() === targetCategory);
    }

    if (filter?.query && filter.query.trim().length > 0) {
      const q = filter.query.trim().toLowerCase();
      result = result.filter((p) => {
        const titleEn = p.title.en.toLowerCase();
        const titleHi = p.title.hi.toLowerCase();
        const descEn = p.description.en.toLowerCase();
        const descHi = p.description.hi.toLowerCase();
        const category = p.category.toLowerCase();
        const artisan = p.artisanName.toLowerCase();
        const materials = p.materials?.map((m) => m.toLowerCase()).join(' ') ?? '';

        return (
          titleEn.includes(q) ||
          titleHi.includes(q) ||
          descEn.includes(q) ||
          descHi.includes(q) ||
          category.includes(q) ||
          artisan.includes(q) ||
          materials.includes(q)
        );
      });
    }

    return result;
  },

  async getProductById(id) {
    const found = MOCK_PRODUCTS.find((p) => p.id === id);
    return found ?? null;
  },

  async getCategories() {
    return [...MOCK_CATEGORIES];
  },
};

export const realMarketplaceApi: MarketplaceService = {
  async getProducts(filter) {
    try {
      const params = new URLSearchParams();
      if (filter?.category && filter.category.toLowerCase() !== 'all') {
        params.append('categoryId', filter.category);
      }
      if (filter?.query && filter.query.trim().length > 0) {
        params.append('q', filter.query.trim());
      }
      const queryStr = params.toString();
      const path = queryStr ? `${apiEndpoints.marketplace.products}?${queryStr}` : apiEndpoints.marketplace.products;

      const summaries = await apiClient<BackendProductSummary[]>(path, { method: 'GET' });
      return summaries.map(mapSummaryToProduct);
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockMarketplaceApi.getProducts(filter);
      }
      throw err;
    }
  },

  async getProductById(id) {
    try {
      const detail = await apiClient<BackendProductDetail>(apiEndpoints.marketplace.productById(id), { method: 'GET' });
      return mapDetailToProduct(detail);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) {
        return null;
      }
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockMarketplaceApi.getProductById(id);
      }
      throw err;
    }
  },

  async getCategories() {
    try {
      const categories = await apiClient<BackendCategory[]>(apiEndpoints.marketplace.categories, { method: 'GET' });
      return categories.map((c) => ({
        id: c.slug || c.id,
        name: c.name,
        description: c.description,
        icon: c.icon,
      }));
    } catch (err) {
      if (err instanceof ApiClientError && (err.code === 'network' || err.code === 'configuration')) {
        return mockMarketplaceApi.getCategories();
      }
      throw err;
    }
  },
};

export const marketplaceApi: MarketplaceService = realMarketplaceApi;
