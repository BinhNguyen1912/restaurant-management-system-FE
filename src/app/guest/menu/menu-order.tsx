'use client';
import React, { useMemo, useState, useEffect } from 'react';
import SafeImage from '@/components/SafeImage';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useGetProducts } from '@/app/queries/useProducts';
import { useGetCategories } from '@/app/queries/useCategory';
import { formatCurrency, handleErrorApi } from '@/lib/utils';
import { useGuestTaxSettings } from '@/app/queries/useGuestTaxSettings';
import { computeOrderMoney } from '@/lib/order-money';
import OrderMoneyBreakdown from '@/components/OrderMoneyBreakdown';
import { Input } from '@/components/ui/input';
import { toast } from 'react-toastify';
import { useCreateGuestOrderMutation } from '@/app/queries/useOrder';
import { useCallStaffMutation } from '@/app/queries/useAccount';
import { GuestCreateNewOrderType } from '@/app/ValidationSchemas/order.schema';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/components/app-provider';
import { DishStatus } from '@/app/constants/type';
import Quantity from '@/app/guest/menu/quatity';
import { Plus, Bell } from 'lucide-react';
import CategoryTabs from '@/components/CategoryTabs';
import PromotionBanner from '@/components/PromotionBanner';
import { ProductStatus } from '@/app/constants/product.constant';
import ProductDetailDialog from './product-detail-dialog';
import MobileCartModal from '@/components/MobileCartModal';
import { useI18n } from '@/i18n/locale-provider';
import { T } from '@/components/t';

interface SkuSelection {
  skuId: number;
  quantity: number;
  productId: number;
}

interface Category {
  id: number;
  name: string;
  logo: string;
}

export default function MenuOrder() {
  const { t } = useI18n();
  const { data } = useGetProducts();
  const { data: categoriesData } = useGetCategories();

  const dishes = useMemo(() => data?.payload?.data || [], [data]);
  const categories = useMemo(() => {
    if (!categoriesData?.payload?.data) return [];
    return categoriesData.payload.data.map((cat) => ({
      id: cat.id,
      name: cat.name,
      logo: cat.logo || '/placeholder-category.jpg',
    }));
  }, [categoriesData]);

  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedSkus, setSelectedSkus] = useState<SkuSelection[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    null,
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  /** mã giảm giá khách nhập — BE kiểm hạn/lượt rồi ghi snapshot, giảm giá hiện sau khi đặt món */
  const [voucherCode, setVoucherCode] = useState('');
  const route = useRouter();
  const { mutateAsync, isPending: isPlacingOrder } = useCreateGuestOrderMutation();
  const callStaffMutation = useCallStaffMutation();
  const socket = useAppStore((state) => state.socket);

  // Read guestInfo from localStorage to get tableName
  const [guestInfo, setGuestInfo] = useState<any>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem('guestInfo');
      if (raw) {
        setGuestInfo(JSON.parse(raw));
      }
    } catch {}
  }, []);

  // Listen for payment success event
  useEffect(() => {
    if (!socket) {
      console.log('🔌 Guest socket not available in menu');
      return;
    }

    function onConnect() {
      console.log(
        '🎧 Guest socket connected in menu, setting up payment listener...',
      );

      function onOrderStatusUpdated(data: any) {
        console.log('💳 Guest received order status update in menu:', data);

        // Check if this is a payment success event
        if (data?.message?.toLowerCase().includes('thanh toán')) {
          toast.success(
            data.message || 'Đơn hàng của bạn đã được thanh toán thành công!',
            {
              hideProgressBar: true,
              autoClose: 3000,
            },
          );
        }
      }

      socket?.on('order-status-updated', onOrderStatusUpdated);
      socket?.on('update-order', onOrderStatusUpdated);

      return () => {
        socket?.off('order-status-updated', onOrderStatusUpdated);
        socket?.off('update-order', onOrderStatusUpdated);
      };
    }

    if (socket.connected) {
      const cleanup = onConnect();
      return cleanup;
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', () => {
      console.log('🔌 Guest socket disconnected in menu');
    });

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect');
    };
  }, [socket]);

  const orders: GuestCreateNewOrderType = useMemo(() => {
    return selectedSkus
      .filter((item) => item.quantity > 0)
      .map((item) => ({
        skuId: item.skuId,
        quantity: item.quantity,
      }));
  }, [selectedSkus]);

  const totalPrice = useMemo(() => {
    return selectedSkus.reduce((total, item) => {
      if (item.quantity === 0) return total;

      const product = dishes.find((d) => d.id === item.productId);
      if (!product) return total;

      const sku = product.skus.find((s) => s.id === item.skuId);
      if (!sku) return total;

      return total + sku.price * item.quantity;
    }, 0);
  }, [selectedSkus, dishes]);

  // Cấu hình VAT/phí của chi nhánh + breakdown tiền hiện trước khi đặt món
  const taxSettings = useGuestTaxSettings();
  const money = computeOrderMoney({
    subtotal: totalPrice,
    taxRate: taxSettings.data?.payload?.taxRate,
    serviceChargeRate: taxSettings.data?.payload?.serviceChargeRate,
    pricesIncludeTax: taxSettings.data?.payload?.pricesIncludeTax,
  });

  const handleQuantityChange = (
    productId: number,
    skuId: number,
    quantity: number,
  ) => {
    setSelectedSkus((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.productId === productId && item.skuId === skuId,
      );

      if (existingIndex >= 0) {
        if (quantity === 0) {
          return prev.filter(
            (item) => !(item.productId === productId && item.skuId === skuId),
          );
        }
        const newSelection = [...prev];
        newSelection[existingIndex] = {
          ...newSelection[existingIndex],
          quantity,
        };
        return newSelection;
      } else if (quantity > 0) {
        return [...prev, { productId, skuId, quantity }];
      }

      return prev;
    });
  };

  const getCurrentQuantity = (productId: number, skuId: number): number => {
    return (
      selectedSkus.find(
        (item) => item.productId === productId && item.skuId === skuId,
      )?.quantity || 0
    );
  };

  const handleOrder = async () => {
    if (orders.length === 0) return;
    // Mạng quán đông/3G chậm: bấm 2 lần sẽ tạo 2 đơn trùng (mỗi đơn có Payment riêng) ⇒ khách
    // bị tính 2 lần. Chặn khi request trước chưa xong.
    if (isPlacingOrder) return;

    try {
      const result = await mutateAsync({ data: orders, voucherCode: voucherCode.trim() || undefined });
      console.log('Order result:', result);
      toast.success(t("Đặt món thành công!"), {
        hideProgressBar: true,
        autoClose: 3000,
      });
      setSelectedSkus([]);
      setIsMobileCartOpen(false); // Đóng modal sau khi đặt hàng thành công
      route.push('/guest/orders');
    } catch (error) {
      handleErrorApi({ error });
    }
  };

  const handleCallStaff = async () => {
    if (!mounted || !guestInfo?.tableNodeId || !guestInfo?.tableName) {
      toast.error(t("Không thể xác định thông tin bàn"));
      return;
    }

    const callStaffData = {
      tableNode: {
        id: guestInfo.tableNodeId,
        name: guestInfo.tableName,
      },
    };

    console.log('🔔 Call Staff Data:', callStaffData);
    console.log('👤 Guest Info:', guestInfo);

    try {
      await callStaffMutation.mutateAsync(callStaffData);
      toast.success(t("Quý khách đợi xíu, nhân viên sẽ đến ngay!"), {
        hideProgressBar: true,
        autoClose: 3000,
      });
    } catch (error) {
      handleErrorApi({ error });
    }
  };

  const handleProductClick = (productId: number) => {
    setSelectedProductId(productId);
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedProductId(null);
  };

  const handleAddToCartFromDialog = (skuId: number, quantity: number) => {
    if (!selectedProductId) return;
    handleQuantityChange(selectedProductId, skuId, quantity);
  };

  const getDisplayPrice = (product: any) => {
    const basePrice = product.basePrice;
    const virtualPrice = product.virtualPrice;

    if (virtualPrice && virtualPrice > basePrice) {
      return {
        originalPrice: virtualPrice,
        discountedPrice: basePrice,
        hasDiscount: true,
      };
    }

    return {
      originalPrice: basePrice,
      discountedPrice: basePrice,
      hasDiscount: false,
    };
  };

  const filteredDishes = useMemo(() => {
    if (!selectedCategory) return dishes;
    return dishes.filter((dish) =>
      dish.categories?.some((cat: any) => cat.id === selectedCategory),
    );
  }, [dishes, selectedCategory]);

  return (
    /*
     * `pb-24 lg:pb-0`: thanh giỏ hàng dưới là `fixed` cao ~69px, nên nếu không chừa chỗ thì nó che
     * mất nút "Thêm vào giỏ" của card cuối — đúng lỗi "nhiều item thì mất nút thêm giỏ".
     */
    <div className="min-h-screen bg-gray-50 pb-28 lg:pb-0">
      <CategoryTabs
        categories={categories}
        selectedCategory={selectedCategory}
        onCategorySelect={setSelectedCategory}
      />

      <div className="flex flex-col lg:flex-row">
        <div className="flex-1">
          {/*
            2 cột ngay từ mobile: thẻ món xếp 1 cột làm trang dài gấp đôi và đẩy giá/nút ra khỏi
            tầm mắt; 2 cột đủ chỗ cho tên + giá + nút. `p-4` trước đây cộng với `px-4` của cha thành
            32px mỗi bên — mất 1/4 bề ngang màn 390px.
          */}
          <div className="grid grid-cols-2 gap-2.5 p-3 lg:grid-cols-3 lg:gap-4 lg:p-4">
            {filteredDishes
              .filter((dish) => dish.status !== ProductStatus.HIDDEN)
              .map((dish) => {
                const priceInfo = getDisplayPrice(dish);
                const isUnavailable = dish.status === ProductStatus.INACTIVE;

                return (
                  <div
                    key={dish.id}
                    className="overflow-hidden rounded-lg bg-white shadow-sm transition-shadow hover:shadow-md"
                  >
                    {/*
                      Ảnh 4/3 thay vì vuông: ảnh vuông cộng phần chữ làm mỗi card cao ~330px trên màn
                      390px, chỉ thấy một hàng rưỡi. 4/3 giữ được món nhìn rõ mà vẫn tiết kiệm chiều cao.
                    */}
                    <div className="relative aspect-[4/3]">
                      {isUnavailable && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
                          <span className="rounded bg-red-500 px-2 py-1 text-xs font-medium text-white">
                            <T>Hết hàng</T>
                          </span>
                        </div>
                      )}
                      <SafeImage
                        src={dish.images?.[0] || '/placeholder-food.svg'}
                        alt={dish.name}
                        fill
                        className="object-cover"
                      />

                      {/*
                        Nhãn giảm giá là thông tin THẬT lấy từ giá bán; nhãn "Đặc biệt" trước đây gắn
                        cho mọi món nên bỏ — một nhãn ai cũng có thì không nói lên điều gì.
                      */}
                      {priceInfo.hasDiscount && (
                        <div className="absolute left-2 top-2">
                          <span className="rounded-full bg-green-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                            <T>Giảm giá</T>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-2.5">
                      <h3 className="mb-1.5 line-clamp-2 text-[13px] font-semibold leading-[18px] text-gray-900">
                        {dish.name}
                      </h3>

                      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {priceInfo.hasDiscount ? (
                          <>
                            <span className="text-[15px] font-bold text-red-600">
                              {formatCurrency(priceInfo.discountedPrice)}
                            </span>
                            <span className="text-xs text-gray-500 line-through">
                              {formatCurrency(priceInfo.originalPrice)}
                            </span>
                          </>
                        ) : (
                          <span className="text-[15px] font-bold text-gray-900">
                            {formatCurrency(priceInfo.originalPrice)}
                          </span>
                        )}
                      </div>

                      {/*
                        KHÔNG còn chip biến thể ở đây.

                        Chúng không có `onClick` nên bấm vào không đổi gì; khách tưởng đã chọn "Lớn"
                        nhưng thực ra đặt mặc định. Chọn cỡ thật nằm trong `ProductDetailDialog`
                        (mỗi SKU một dòng có giá riêng), nên nút "Thêm vào giỏ" mở đúng chỗ đó và nói
                        rõ là còn chọn cỡ.
                      */}
                      <Button
                        className="min-h-[44px] w-full rounded-lg text-[13px] font-semibold"
                        onClick={() => handleProductClick(dish.id)}
                        disabled={isUnavailable}
                        variant="outline"
                      >
                        <Plus className="h-4 w-4" aria-hidden />
                        <span className="ml-1">
                          {dish.skus && dish.skus.length > 1 ? <T>Chọn & thêm</T> : <T>Thêm vào giỏ</T>}
                        </span>
                      </Button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        <aside className="hidden  lg:block w-80 xl:w-96 bg-white border-l border-gray-200 p-4 xl:p-6 sticky top-0 h-screen overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="px-2 py-5 text-base xl:text-lg font-semibold">
              {mounted && guestInfo?.tableName
                ? guestInfo.tableName
                : 'Bàn đã chọn'}
            </h3>
            <div className="flex items-center gap-2">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCallStaff}
                      disabled={callStaffMutation.isPending}
                      className="h-8 w-8 p-0"
                    >
                      <Bell className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t("Gọi nhân viên")}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
          {orders.length === 0 ? (
            <div className="h-[60vh] grid place-items-center text-center text-gray-500">
              <div>
                <div className="text-4xl xl:text-6xl mb-4">📝</div>
                <p className="text-sm xl:text-base">{t("Chưa có món được chọn")}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2 xl:space-y-3">
              {selectedSkus.map((item) => {
                const product = dishes.find((d) => d.id === item.productId);
                const sku = product?.skus.find((s) => s.id === item.skuId);
                if (!product || !sku) return null;
                return (
                  <div
                    key={`${item.productId}-${item.skuId}`}
                    className="flex items-center justify-between p-2 xl:p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium text-xs xl:text-sm truncate">
                        {product.name}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        {sku.value}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 xl:gap-2">
                      <Quantity
                        value={item.quantity}
                        onChange={(value) =>
                          handleQuantityChange(
                            item.productId,
                            item.skuId,
                            value,
                          )
                        }
                      />
                      <div className="w-16 xl:w-20 text-right font-semibold text-red-600 text-xs xl:text-sm">
                        {formatCurrency(sku.price * item.quantity)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-4 xl:mt-6 pt-3 xl:pt-4 border-t border-gray-200">
            <div className="mb-3 xl:mb-4">
              <div className="mb-2 grid gap-1">
                <label htmlFor="voucher-code" className="text-xs text-muted-foreground">
                  <T>Mã giảm giá (không bắt buộc)</T>
                </label>
                <Input
                  id="voucher-code"
                  placeholder="VD: GIAM10"
                  value={voucherCode}
                  onChange={(event: React.ChangeEvent<HTMLInputElement>) => setVoucherCode(event.target.value.toUpperCase())}
                  className="h-9 uppercase"
                />
                {voucherCode.trim() ? (
                  <span className="text-[11px] text-muted-foreground">
                    Mã được kiểm khi bấm &quot;Đặt món&quot;: hết hạn, hết lượt hay không giảm được đồng nào
                    thì báo lỗi và chưa tạo đơn.
                  </span>
                ) : null}
              </div>
              {taxSettings.data?.payload ? (
                <OrderMoneyBreakdown
                  subtotal={money.subtotal}
                  serviceChargeAmount={money.serviceChargeAmount}
                  serviceChargeRate={taxSettings.data.payload.serviceChargeRate}
                  taxTotal={money.taxTotal}
                  taxRate={taxSettings.data.payload.taxRate}
                  pricesIncludeTax={taxSettings.data.payload.pricesIncludeTax}
                  grandTotal={money.grandTotal}
                  emphasizeTotal
                />
              ) : (
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm xl:text-base">{t("Tổng:")}</span>
                  <span className="text-base xl:text-lg font-bold text-red-600">
                    {formatCurrency(totalPrice)}
                  </span>
                </div>
              )}
            </div>
            <Button
              className="w-full h-10 xl:h-11 text-white text-sm xl:text-base"
              onClick={handleOrder}
              disabled={orders.length === 0 || isPlacingOrder}
              variant="default"
            >
              {isPlacingOrder ? <T>Đang gửi đơn...</T> : <T>Đặt món</T>}
            </Button>
          </div>
        </aside>
      </div>

      {/*
        Thanh giỏ dưới: `pb-[max(...)]` để không bị thanh home của iPhone che mất, vàng safe-area.
        Lưới món phía trên đã chừa `pb-28` nên card cuối không bị thanh này đè lên nút "Thêm".
      */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] shadow-lg lg:hidden">
        <div className="flex gap-2">
          {/* Call Staff Button - Mobile */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCallStaff}
                  disabled={callStaffMutation.isPending}
                  className="h-11 shrink-0 px-3"
                >
                  <Bell className="h-4 w-4 md:h-5 md:w-5" />
                  <span className="hidden sm:inline ml-2 text-xs md:text-sm">
                    <T>Gọi nhân viên</T>
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t("Gọi nhân viên")}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Cart Button */}
          <Button
            className="h-11 flex-1 rounded-lg bg-red-600 font-semibold text-white hover:bg-red-700"
            onClick={() => setIsMobileCartOpen(true)}
            disabled={orders.length === 0}
          >
            <div className="flex w-full items-center justify-between text-sm">
              {/* Tổng SỐ MÓN, không phải số dòng: 2 phần Phở vẫn là 2 món khách phải trả. */}
              <span>
                Giỏ hàng · {selectedSkus.reduce((sum, item) => sum + item.quantity, 0)} món
              </span>
              <span className="font-bold">{formatCurrency(money.grandTotal)}</span>
            </div>
          </Button>
        </div>
      </div>

      <ProductDetailDialog
        productId={selectedProductId}
        isOpen={isDialogOpen}
        onClose={handleDialogClose}
        onAddToCart={handleAddToCartFromDialog}
      />

      <MobileCartModal
        isOpen={isMobileCartOpen}
        onClose={() => setIsMobileCartOpen(false)}
        selectedSkus={selectedSkus}
        dishes={dishes}
        onQuantityChange={handleQuantityChange}
        totalPrice={totalPrice}
        onOrder={handleOrder}
      />
    </div>
  );
}
