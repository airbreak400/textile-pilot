import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Navigation, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { cn } from '../../lib/utils';

/**
 * Embla Carousel for Product Cards & Exchange Listing Cards
 */
export function EmblaCardCarousel({
  images,
  alt,
  aspectClass = 'aspect-[16/10]',
}: {
  images: string[];
  alt: string;
  aspectClass?: string;
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: images.length > 1 });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  if (!images || images.length === 0) {
    return (
      <div
        className={cn(
          'w-full rounded-xl bg-gradient-to-br from-slate-800 to-indigo-950 flex items-center justify-center text-xs text-slate-300 font-medium',
          aspectClass
        )}
      >
        {alt}
      </div>
    );
  }

  return (
    <div className="group relative overflow-hidden rounded-xl">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {images.map((src, idx) => (
            <div key={idx} className={cn('relative flex-[0_0_100%] min-w-0', aspectClass)}>
              <img
                src={src}
                alt={`${alt} ${idx + 1}`}
                className="h-full w-full object-cover select-none"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </div>

      {images.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={(e) => {
              e.stopPropagation();
              emblaApi?.scrollPrev();
            }}
            className="opacity-0 group-hover:opacity-100 transition-opacity absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-slate-950/65 p-1 text-white hover:bg-slate-950 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={(e) => {
              e.stopPropagation();
              emblaApi?.scrollNext();
            }}
            className="opacity-0 group-hover:opacity-100 transition-opacity absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-slate-950/65 p-1 text-white hover:bg-slate-950 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-slate-950/55 px-2 py-0.5">
            {images.map((_, i) => (
              <span
                key={i}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  i === selectedIndex ? 'w-3.5 bg-white' : 'w-1.5 bg-white/45'
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Swiper Full-Detail Product Lookbook & Swatch Slider
 */
export function SwiperLookbookGallery({
  images,
  alt,
}: {
  images: string[];
  alt: string;
}) {
  if (!images || images.length === 0) return null;

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
      <Swiper
        modules={[Navigation, Pagination]}
        navigation
        pagination={{ clickable: true }}
        spaceBetween={12}
        slidesPerView={1}
        className="w-full aspect-[16/10]"
      >
        {images.map((src, idx) => (
          <SwiperSlide key={idx}>
            <img
              src={src}
              alt={`${alt} slide ${idx + 1}`}
              className="w-full h-full object-cover"
            />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
