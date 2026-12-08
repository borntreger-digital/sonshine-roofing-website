import ReviewsSlider from './ReviewsSlider';
import type { CarouselReview } from './types';

/** Shared, fetch-free view. Empty input stays empty and caller order is preserved. */
export default function ReviewsCarouselView({ reviews }: { reviews: CarouselReview[] }) {
  if (!reviews.length) return null;
  return (
    <div className="relative w-full text-left not-prose" data-reviews-carousel>
      <ReviewsSlider key={reviews.map(review => review.id).join('|')} reviews={reviews} />
    </div>
  );
}
