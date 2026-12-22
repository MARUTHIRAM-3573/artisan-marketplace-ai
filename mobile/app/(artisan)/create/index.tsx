import {
  ProductDraftProvider,
  useProductDraft,
} from '@/features/product-create/state/ProductDraftContext';
import { ImageStudioScreen } from '@/features/product-create/screens/ImageStudioScreen';
import { VoiceCatalogScreen } from '@/features/product-create/screens/VoiceCatalogScreen';
import { DynamicPricingScreen } from '@/features/product-create/screens/DynamicPricingScreen';
import { ReviewPublishScreen } from '@/features/product-create/screens/ReviewPublishScreen';

function CreateProductWorkflow() {
  const { draft } = useProductDraft();

  switch (draft.step) {
    case 'voice':
      return <VoiceCatalogScreen />;
    case 'pricing':
      return <DynamicPricingScreen />;
    case 'review':
    case 'published':
      return <ReviewPublishScreen />;
    case 'image':
    default:
      return <ImageStudioScreen />;
  }
}

export default function ArtisanCreateRoute() {
  return (
    <ProductDraftProvider>
      <CreateProductWorkflow />
    </ProductDraftProvider>
  );
}
