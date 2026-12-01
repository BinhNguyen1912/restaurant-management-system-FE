'use client';

import React from 'react';
import ProductCard from './ProductCard';
import { useI18n } from '@/i18n/locale-provider';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { T } from '@/components/t';

/**
 * Hình dạng tối thiểu ProductGrid cần. Khai báo lỏng (superset-friendly) để dùng được cả dữ liệu
 * API thật (GetListProductsResType) lẫn mock — trước đây kiểu đóng khiến truyền dữ liệu thật báo lỗi TS.
 */
interface Product {
  id: number;
  name: string;
  basePrice: number;
  virtualPrice: number;
  images: string[];
  status: string;
  variants?: Array<{
    value: string;
    valueOption: Array<{
      value: string;
      price: number;
      image?: string;
    }>;
  }>;
  skus: Array<{
    id: number;
    value: string;
    price: number;
    status: string;
  }>;
}

interface ProductGridProps {
  products: Product[];
  onAddToCart?: (productId: number, skuId: number) => void;
  className?: string;
  loading?: boolean;
}

export default function ProductGrid({ 
  products, 
  onAddToCart, 
  className = '',
  loading = false 
}: ProductGridProps) {
  const { t } = useI18n();
  if (loading) {
    return (
      <Loading className={`grid-responsive ${className}`} label={t('Đang tải món…')}>
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
            <Skeleton height="auto" radius={0} className="aspect-square" />
            <div className="space-y-3 p-4">
              <Skeleton width="75%" height={16} />
              <Skeleton width="50%" height={12} />
              <Skeleton width="33%" height={24} />
              <Skeleton height={40} radius={8} />
            </div>
          </div>
        ))}
      </Loading>
    );
  }

  if (products.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
        <div className="text-gray-400 text-6xl mb-4">🍽️</div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{t("Không có sản phẩm nào")}</h3>
        <p className="text-gray-500 text-center">
          <T>Hiện tại chưa có sản phẩm nào trong danh mục này.</T>
        </p>
      </div>
    );
  }

  return (
    <div className={`grid-responsive ${className}`}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onAddToCart={onAddToCart}
        />
      ))}
    </div>
  );
}