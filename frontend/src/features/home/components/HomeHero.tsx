import { Button } from '../../../shared/ui/button';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StorefrontIcon } from '../../../shared/components/StorefrontIcon';
import { ImageWithFallback } from '../../../shared/components/ImageWithFallback';

const slides = [
  {
    image: 'hero-tailoring',
    alt: 'Hai người mẫu diện áo khoác xanh rừng và bộ suit màu kem',
    label: 'Phom dáng tối giản',
  },
  {
    image: 'hero-palette',
    alt: 'Người mẫu diện váy xanh ô liu với áo khoác màu kem',
    label: 'Bảng màu có chủ đích',
  },
  {
    image: 'hero-details',
    alt: 'Người mẫu chỉnh cổ tay áo khoác xanh rừng',
    label: 'Chú trọng từng chi tiết',
  },
] as const;

const ROTATION_INTERVAL_MS = 6000;

export function HomeHero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [playbackOverride, setPlaybackOverride] = useState<boolean | null>(null);
  const isPlaying = playbackOverride ?? !reducedMotion;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState === 'visible');
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  // Reschedule after every slide change, including manual navigation, so a
  // pending rotation cannot immediately override the shopper's selection.
  useEffect(() => {
    if (!isPlaying || !pageVisible) return;
    const timeout = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, ROTATION_INTERVAL_MS);
    return () => window.clearTimeout(timeout);
  }, [activeIndex, isPlaying, pageVisible]);

  const moveSlide = (direction: -1 | 1) => {
    setActiveIndex((current) => (current + direction + slides.length) % slides.length);
  };

  return (
    <section
      className="w-full overflow-hidden bg-[#FFFDF5]"
      aria-label="Giới thiệu bộ sưu tập FIDO"
    >
      <div className="grid w-full grid-cols-1 md:min-h-[420px] md:grid-cols-12 lg:h-[min(520px,calc(100svh-180px))]">
        <div className="relative z-10 flex flex-col justify-between gap-5 px-4 py-6 sm:px-8 sm:py-8 md:col-span-6 lg:col-span-5 lg:px-12 xl:px-14">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#E8C75B]" />
              <span className="small-text font-bold uppercase tracking-[0.22em] text-[#0B2419]">
                FIDO • READY-TO-WEAR
              </span>
            </div>
            <h1 className="font-serif text-[40px] font-normal leading-[1.02] tracking-tight text-[#0B2419] sm:text-5xl xl:text-[60px]">
              BẢN THỂ
              <br />
              <span className="italic text-[#123A29]">TỐI GIẢN.</span>
            </h1>
            <p className="max-w-md text-sm leading-6 text-[#424844] sm:text-[15px]">
              Khám phá thiết kế tối giản, chọn phom dáng và màu sắc thể hiện phong cách của bạn.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Link
                to="/products"
                className="inline-flex min-h-11 items-center justify-center gap-2 action-elevated bg-forest-deep px-4 py-3 text-center small-text font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#1B5038]"
              >
                Khám phá bộ sưu tập
                <StorefrontIcon name="arrow_forward" className="h-5 w-5" />
              </Link>
              <a
                href="#san-pham-noi-bat"
                className="inline-flex min-h-11 items-center justify-center px-3 py-3 text-center small-text font-semibold text-[#0B2419] underline underline-offset-4 transition-colors hover:bg-[#FAF4DF]"
              >
                Xem sản phẩm
              </a>
            </div>
          </div>
          <div className="hidden grid-cols-3 gap-3 border-t border-[#E8E9E3]/80 pt-4 text-[#0B2419] sm:grid">
            <div>
              <span className="block font-serif text-lg font-bold sm:text-xl">SẢN PHẨM</span>
              <span className="small-text font-semibold uppercase tracking-wider text-[#606863]">
                Bộ sưu tập FIDO
              </span>
            </div>
            <div>
              <span className="block font-serif text-lg font-bold sm:text-xl">SIZE + MÀU</span>
              <span className="small-text font-semibold uppercase tracking-wider text-[#606863]">
                Chọn kích cỡ và màu
              </span>
            </div>
            <div>
              <span className="block font-serif text-lg font-bold sm:text-xl">COD</span>
              <span className="small-text font-semibold uppercase tracking-wider text-[#606863]">
                Thanh toán khi nhận
              </span>
            </div>
          </div>
        </div>

        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Bộ ảnh thời trang FIDO"
          className="relative min-h-[224px] overflow-hidden bg-[#E8E6DC] sm:min-h-[300px] md:col-span-6 md:min-h-0 lg:col-span-7"
        >
          {slides.map((slide, index) => {
            const active = index === activeIndex;
            const imagePath = `/images/home/${slide.image}`;
            return (
              <div
                key={slide.image}
                data-slide-active={active}
                aria-hidden={!active}
                className={
                  active
                    ? 'absolute inset-0 opacity-100 transition-opacity duration-700 ease-in-out motion-reduce:transition-none'
                    : 'pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 ease-in-out motion-reduce:transition-none'
                }
              >
                <ImageWithFallback
                  src={`${imagePath}.webp`}
                  srcSet={`${imagePath}-768.webp 768w, ${imagePath}.webp 1440w`}
                  sizes="(min-width: 1024px) 58vw, (min-width: 768px) 50vw, 100vw"
                  alt={slide.alt}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : undefined}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            );
          })}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#071A12]/90 via-[#071A12]/55 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white sm:inset-x-7 sm:bottom-7">
            <div aria-live={isPlaying ? 'off' : 'polite'} aria-atomic="true" className="min-w-0">
              <span className="block small-text font-bold uppercase tracking-[0.2em] text-[#E8C75B]">
                FIDO EDITORIAL
              </span>
              <p className="mt-1 text-sm font-semibold sm:text-base">{slides[activeIndex].label}</p>
              <span className="mt-1 block small-text muted-on-dark">
                Ảnh phong cách · {activeIndex + 1} / {slides.length}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="ghost"
                type="button"
                aria-label={
                  isPlaying ? 'Tạm dừng tự động chuyển ảnh' : 'Tiếp tục tự động chuyển ảnh'
                }
                onClick={() => setPlaybackOverride(!isPlaying)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/50 bg-[#071A12]/60 text-white transition-colors hover:bg-[#071A12]"
              >
                <StorefrontIcon name={isPlaying ? 'pause' : 'play_arrow'} className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                type="button"
                aria-label="Ảnh trước"
                onClick={() => moveSlide(-1)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/50 bg-[#071A12]/60 text-white transition-colors hover:bg-[#071A12]"
              >
                <StorefrontIcon name="chevron_left" className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                type="button"
                aria-label="Ảnh tiếp theo"
                onClick={() => moveSlide(1)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/50 bg-[#071A12]/60 text-white transition-colors hover:bg-[#071A12]"
              >
                <StorefrontIcon name="chevron_right" className="h-5 w-5" />
              </Button>
            </div>
          </div>
          <div
            className="absolute right-4 top-4 flex gap-1 rounded-full bg-[#071A12]/65 px-1 sm:right-7 sm:top-7"
            aria-label="Chọn ảnh banner"
          >
            {slides.map((slide, index) => (
              <Button
                variant="ghost"
                key={slide.image}
                type="button"
                aria-label={'Hiển thị ảnh ' + (index + 1) + ': ' + slide.label}
                aria-pressed={index === activeIndex}
                onClick={() => setActiveIndex(index)}
                className="flex h-11 w-11 items-center justify-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={
                    index === activeIndex
                      ? 'h-2.5 w-7 rounded-full bg-[#E8C75B] shadow-sm'
                      : 'h-2.5 w-4 rounded-full bg-white/80 shadow-sm transition-colors hover:bg-white'
                  }
                />
              </Button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
