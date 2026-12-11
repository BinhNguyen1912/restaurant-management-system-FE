'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import SafeImage from '@/components/SafeImage';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { T } from '@/components/t';
import { useI18n } from '@/i18n/locale-provider';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { PublicProduct, usePublicProducts } from '@/hooks/usePublicProducts';

type Dish = PublicProduct;

/** "Mới" = đăng bán trong 14 ngày gần đây (trước đây là cờ `isNew` viết cứng trong code) */
const NEW_DAYS = 14;
const MAX_DISHES = 8;

const isNew = (dish: Dish) => {
  const published = dish.publishedAt ? new Date(dish.publishedAt) : null;
  if (!published) return false;
  return Date.now() - published.getTime() < NEW_DAYS * 24 * 60 * 60 * 1000;
};

const priceOf = (dish: Dish) => dish.virtualPrice || dish.basePrice;

/**
 * Băng chuyền món ăn ở trang chủ: lấy từ `GET /product` (public), KHÔNG viết cứng.
 * Trước đây là 8 món hardcode (Phở Bò Tái, ...) không khớp DB nên trang chủ giới thiệu
 * món không tồn tại và không đổi theo ngôn ngữ. Tên món do BE trả theo `X-Locale`
 * (cookie `locale`), nên đổi VI/EN là gọi lại.
 */
export default function HorizontalScrollDishes({
  products,
}: { products?: PublicProduct[] } = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const { locale, t } = useI18n();
  const { products: loaded, isLoading } = usePublicProducts(products);
  const dishes = loaded.slice(0, MAX_DISHES);

  useEffect(() => {
    const handleScroll = () => {
      setViewportWidth(window.innerWidth);
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const isInView = rect.top < windowHeight && rect.bottom > 0;
      setIsVisible(isInView);

      if (isInView) {
        const elementHeight = rect.height;
        const scrollTop = window.pageYOffset;
        const elementTop = scrollTop + rect.top;
        const currentScroll = scrollTop + windowHeight;
        const progress = Math.max(
          0,
          Math.min(
            1,
            (currentScroll - elementTop) / (elementHeight + windowHeight),
          ),
        );
        setScrollProgress(progress);
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Chiều dài băng chuyền tính theo SỐ MÓN thật (trước đây hardcode `dishes.length * 320`
  // trên mảng tĩnh, giờ mảng đến từ DB nên có thể ngắn hơn màn hình -> không dịch quá đà)
  const trackWidth = dishes.length * 320;
  const maxShift = Math.max(0, trackWidth - viewportWidth + 100);
  const transform = isVisible
    ? `translateX(-${scrollProgress * maxShift}px)`
    : 'translateX(0)';

  if (isLoading) {
    return (
      <Loading
        className="flex gap-6 overflow-hidden"
        label={t('Đang tải món…')}
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="w-80 flex-shrink-0 bg-white shadow-lg">
            <Skeleton height={192} radius={0} />
            <CardContent className="space-y-3 p-4">
              <Skeleton width="66%" height={20} />
              <Skeleton width="33%" height={16} />
              <Skeleton width="50%" height={32} />
            </CardContent>
          </Card>
        ))}
      </Loading>
    );
  }

  if (!dishes.length) {
    return (
      <p className="py-10 text-center text-white/80">
        <T>Chưa có món nào đang bán</T>
      </p>
    );
  }

  return (
    <div ref={containerRef} className="relative overflow-hidden">
      <div
        className="flex gap-6 transition-transform duration-1000 ease-out"
        style={{ transform }}
      >
        {dishes.map((dish) => (
          <Card
            key={dish.id}
            className="w-80 flex-shrink-0 bg-white shadow-lg transition-shadow duration-300 hover:shadow-xl"
          >
            <div className="relative h-48 overflow-hidden">
              <SafeImage
                src={dish.images?.[0] ?? null}
                alt={dish.name}
                fill
                className="object-cover transition-transform duration-300 hover:scale-105"
              />
              {isNew(dish) && (
                <Badge className="absolute right-2 top-2 bg-red-500 text-white">
                  <T>Mới</T>
                </Badge>
              )}
            </div>
            <CardContent className="p-4">
              <div className="mb-2 flex items-start justify-between">
                <h4 className="line-clamp-1 text-lg font-bold text-gray-800">
                  {dish.name}
                </h4>
              </div>
              <p className="mb-3 text-sm text-gray-600">
                {dish.categories?.[0]?.name ?? ''}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold text-yellow-600">
                  {priceOf(dish).toLocaleString(
                    locale === 'en' ? 'en-US' : 'vi-VN',
                  )}
                  đ
                </span>
                {/*
                  Nút "Thêm vào giỏ" cũ không có handler và cũng không phải giỏ hàng thật
                  (giỏ hàng của khách nằm ở /guest/menu theo SKU). Thay bằng lối vào thực đơn
                  để không hứa một hành động không tồn tại.
                */}
                <Link
                  href="/guest/menu"
                  className="rounded-lg bg-yellow-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-yellow-600"
                >
                  <T>Xem thực đơn</T>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 transform">
        <div className="flex space-x-2">
          <div className="h-2 w-2 rounded-full bg-white/30"></div>
          <div className="h-2 w-2 rounded-full bg-white/30"></div>
          <div className="h-2 w-2 rounded-full bg-white/30"></div>
        </div>
      </div>
    </div>
  );
}
