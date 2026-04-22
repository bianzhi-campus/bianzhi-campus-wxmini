<template>
  <view class="page">
    <view v-if="loading" class="state-wrap">
      <text class="state-text">加载中…</text>
    </view>

    <template v-else-if="shop">
      <scroll-view class="scroll" scroll-y :show-scrollbar="false">
        <view class="hero">
          <view class="hero-bg" />
          <view class="hero-inner">
            <view class="shop-badge">{{ shopInitial }}</view>
            <text class="shop-name">{{ shop.name }}</text>
            <text v-if="shop.description" class="shop-desc">{{ shop.description }}</text>
            <text v-else class="shop-desc soft">门店自提 · 欢迎选购</text>
          </view>
        </view>

        <view class="body">
          <view class="panel">
            <view class="section-head">
              <text class="section-title">本店商品</text>
              <text class="section-sub">{{ products.length }} 款在售</text>
            </view>

            <view v-if="productsLoading" class="products-muted">商品加载中…</view>
            <view v-else-if="products.length === 0" class="products-muted">暂无上架商品</view>
            <view v-else class="product-list">
              <view v-for="p in products" :key="p.id" class="product-row">
                <image
                  class="product-cover"
                  :src="p.cover_image_url || placeholder"
                  mode="aspectFill"
                  @click="openProduct(p.id)"
                />
                <view class="product-mid" @click="openProduct(p.id)">
                  <text class="product-name">{{ p.name }}</text>
                  <text class="product-spec-hint">{{ skuHint(p) }}</text>
                  <text class="product-price">¥{{ minPrice(p) }}{{ hasMultipleSkus(p) ? "起" : "" }}</text>
                </view>
                <view class="product-actions">
                  <view
                    class="add-btn"
                    :class="{ disabled: !canQuickAdd(p) }"
                    hover-class="add-btn--hover"
                    @click.stop="onAddTap(p)"
                  >
                    <text class="add-btn-text">+</text>
                  </view>
                </view>
              </view>
            </view>

            <view class="footnote">
              <text class="footnote-text">订单请在「我的」-「我的订单」中查看</text>
            </view>
          </view>
        </view>

        <view class="scroll-pad" />
      </scroll-view>

      <!-- 悬浮购物车（角标为商品件数） -->
      <view
        v-if="!cartPanelOpen"
        class="fab-cart"
        hover-class="fab-cart--hover"
        @click="openCartPanel"
      >
        <text class="fab-icon">🛒</text>
        <view v-if="cartTotalQty > 0" class="fab-badge">
          <text class="fab-badge-text">{{ cartBadgeLabel }}</text>
        </view>
      </view>

      <!-- 购物车弹层 -->
      <view v-if="cartPanelOpen" class="cart-mask" @click="closeCartPanel">
        <view class="cart-sheet" @click.stop>
          <view class="sheet-grab">
            <view class="sheet-grab-bar" />
          </view>
          <view class="sheet-title-row">
            <text class="sheet-title">购物车</text>
            <text class="sheet-close" @click="closeCartPanel">关闭</text>
          </view>

          <view v-if="cartPanelLoading" class="sheet-muted">加载中…</view>
          <view v-else-if="cartLines.length === 0" class="sheet-muted">购物车是空的</view>
          <scroll-view v-else class="sheet-scroll" scroll-y>
            <view v-for="l in cartLines" :key="l.id" class="cart-line">
              <image class="cart-thumb" :src="lineImage(l)" mode="aspectFill" />
              <view class="cart-info">
                <text class="cart-pname">{{ lineProductName(l) }}</text>
                <text class="cart-sname">{{ lineSkuName(l) }}</text>
                <text class="cart-price">¥{{ linePrice(l) }}</text>
              </view>
              <view class="cart-qty">
                <text class="cqbtn" @click="changeCartQty(l, -1)">−</text>
                <text class="cqnum">{{ l.quantity }}</text>
                <text class="cqbtn" @click="changeCartQty(l, 1)">+</text>
              </view>
            </view>
          </scroll-view>

          <view class="sheet-footer">
            <view class="sheet-total-wrap">
              <text class="sheet-total-label">合计</text>
              <text class="sheet-total-num">¥{{ cartPanelTotal }}</text>
            </view>
            <view class="sheet-submit" :class="{ busy: cartSubmitBusy }" @click="submitCart">
              {{ cartSubmitBusy ? "提交中…" : "提交订单" }}
            </view>
          </view>
        </view>
      </view>
    </template>

    <view v-else class="state-wrap">
      <text class="state-text">未找到该店铺</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from "@dcloudio/uni-app";
import { computed, ref } from "vue";
import { shopOrdersUrl, shopProductDetailUrl } from "@/constants/shop-routes";
import { setLastVisitedShopId } from "@/utils/shop-context";
import {
  addToCart,
  fetchShopById,
  fetchShopCart,
  fetchShopProducts,
  placeOrderFromCart,
  setCartLineQuantity,
  type CartLine,
  type ProductListRow,
  type ShopBrief,
} from "@/subPackages/shop/api";
import { ensureMpLoggedIn, isMpLoggedIn } from "@/utils/mp-session";

const placeholder =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23e5e7eb' width='200' height='200'/%3E%3C/svg%3E";

const shop = ref<ShopBrief | null>(null);
const loading = ref(true);
const productsLoading = ref(false);
const shopId = ref("");
const products = ref<ProductListRow[]>([]);

const cartPanelOpen = ref(false);
const cartPanelLoading = ref(false);
const cartLines = ref<CartLine[]>([]);
const cartSubmitBusy = ref(false);

const shopInitial = computed(() => {
  const n = shop.value?.name?.trim();
  if (n) return n.slice(0, 1);
  return "店";
});

const cartTotalQty = computed(() => {
  let n = 0;
  for (const l of cartLines.value) {
    const q = parseInt(String(l.quantity), 10);
    if (Number.isFinite(q)) n += q;
  }
  return n;
});

const cartBadgeLabel = computed(() => {
  const n = cartTotalQty.value;
  if (n > 99) return "99+";
  return String(n);
});

const cartPanelTotal = computed(() => {
  let t = 0;
  for (const l of cartLines.value) {
    const price = Number(linePrice(l));
    const q = Number(l.quantity);
    if (Number.isFinite(price) && Number.isFinite(q)) t += price * q;
  }
  return t.toFixed(2);
});

function resolveShopIdFromOptions(options?: Record<string, unknown>): string {
  const raw = options?.shopId ?? options?.shop_id;
  return String(raw ?? "").trim();
}

function minPrice(p: ProductListRow): string {
  const skus = p.product_skus;
  if (!skus.length) return "—";
  const nums = skus.map((s) => Number(s.price)).filter((n) => Number.isFinite(n));
  if (!nums.length) return "—";
  return Math.min(...nums).toFixed(2);
}

function inStockSkus(p: ProductListRow) {
  return p.product_skus.filter((s) => Number(s.stock) >= 1);
}

function hasMultipleSkus(p: ProductListRow): boolean {
  return inStockSkus(p).length > 1;
}

function skuHint(p: ProductListRow): string {
  const skus = inStockSkus(p);
  if (skus.length === 0) return "暂时售罄";
  if (skus.length === 1) return skus[0]!.name;
  return `共 ${skus.length} 种规格可选`;
}

function canQuickAdd(p: ProductListRow): boolean {
  return inStockSkus(p).length >= 1;
}

async function refreshCartLines() {
  const id = shopId.value.trim();
  if (!id || !isMpLoggedIn()) {
    cartLines.value = [];
    return;
  }
  try {
    cartLines.value = await fetchShopCart(id);
  } catch (e) {
    console.error(e);
    cartLines.value = [];
  }
}

onLoad(async (options) => {
  shopId.value = resolveShopIdFromOptions(options as Record<string, unknown>);
  if (!shopId.value) {
    loading.value = false;
    return;
  }
  try {
    shop.value = await fetchShopById(shopId.value);
    if (shop.value?.name) {
      uni.setNavigationBarTitle({ title: shop.value.name });
    }
    setLastVisitedShopId(shopId.value);
  } catch (e) {
    console.error(e);
    uni.showToast({ title: "加载失败", icon: "none" });
    loading.value = false;
    return;
  }

  productsLoading.value = true;
  try {
    products.value = await fetchShopProducts(shopId.value);
  } catch (e) {
    console.error(e);
    uni.showToast({ title: "商品加载失败", icon: "none" });
    products.value = [];
  } finally {
    productsLoading.value = false;
    loading.value = false;
  }

  await refreshCartLines();
});

onShow(() => {
  void refreshCartLines();
});

function openProduct(productId: string) {
  const id = shopId.value.trim();
  if (!id) return;
  uni.navigateTo({
    url: shopProductDetailUrl(id, productId),
    fail: (err) => {
      console.error(err);
      uni.showToast({ title: "无法打开商品", icon: "none" });
    },
  });
}

async function onAddTap(p: ProductListRow) {
  const id = shopId.value.trim();
  if (!id) return;
  const skus = inStockSkus(p);
  if (skus.length === 0) {
    uni.showToast({ title: "该商品已售罄", icon: "none" });
    return;
  }
  if (!ensureMpLoggedIn("登录后加入购物车")) return;
  if (skus.length > 1) {
    openProduct(p.id);
    return;
  }
  try {
    await addToCart(id, skus[0]!.id, 1);
    uni.showToast({ title: "已加入购物车", icon: "success" });
    await refreshCartLines();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "加入失败";
    uni.showToast({ title: msg, icon: "none" });
  }
}

function openCartPanel() {
  const id = shopId.value.trim();
  if (!id) return;
  if (!ensureMpLoggedIn("登录后查看购物车")) return;
  cartPanelOpen.value = true;
  cartPanelLoading.value = true;
  void (async () => {
    try {
      cartLines.value = await fetchShopCart(id);
    } catch (e) {
      console.error(e);
      uni.showToast({ title: "购物车加载失败", icon: "none" });
      cartLines.value = [];
    } finally {
      cartPanelLoading.value = false;
    }
  })();
}

function closeCartPanel() {
  cartPanelOpen.value = false;
}

function lineImage(l: CartLine): string {
  const sku = l.product_sku;
  if (!sku) return "";
  return sku.image_url || sku.product?.cover_image_url || "";
}

function lineProductName(l: CartLine): string {
  return l.product_sku?.product?.name?.trim() || "商品";
}

function lineSkuName(l: CartLine): string {
  return l.product_sku?.name?.trim() || "规格";
}

function linePrice(l: CartLine): string {
  const p = l.product_sku?.price;
  if (p == null || p === "") return "0";
  return String(p);
}

async function changeCartQty(l: CartLine, delta: number) {
  const n = Number(l.quantity) + delta;
  if (n < 1) return;
  try {
    await setCartLineQuantity(l.id, n);
    const id = shopId.value.trim();
    if (id) cartLines.value = await fetchShopCart(id);
  } catch (e) {
    console.error(e);
    uni.showToast({ title: "更新失败", icon: "none" });
  }
}

async function submitCart() {
  if (cartSubmitBusy.value || cartLines.value.length === 0) return;
  const id = shopId.value.trim();
  if (!id) return;
  cartSubmitBusy.value = true;
  try {
    await placeOrderFromCart(id);
    uni.showToast({ title: "下单成功", icon: "success" });
    cartPanelOpen.value = false;
    await refreshCartLines();
    setTimeout(() => {
      uni.navigateTo({
        url: shopOrdersUrl(),
        fail: () => {
          uni.showToast({ title: "请在我的订单中查看", icon: "none" });
        },
      });
    }, 400);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "下单失败";
    uni.showToast({ title: msg, icon: "none" });
  } finally {
    cartSubmitBusy.value = false;
  }
}
</script>

<style scoped>
.page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f3f4f6;
}
.scroll {
  flex: 1;
  height: 0;
}
.state-wrap {
  padding: 120rpx 48rpx;
  display: flex;
  justify-content: center;
}
.state-text {
  font-size: 28rpx;
  color: #9ca3af;
}
.hero {
  position: relative;
  padding: 40rpx 28rpx 48rpx;
  overflow: hidden;
}
.hero-bg {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: linear-gradient(145deg, #10b981 0%, #059669 42%, #047857 100%);
}
.hero-inner {
  position: relative;
  z-index: 1;
}
.shop-badge {
  width: 88rpx;
  height: 88rpx;
  border-radius: 22rpx;
  background: rgba(255, 255, 255, 0.22);
  border: 2rpx solid rgba(255, 255, 255, 0.35);
  color: #fff;
  font-size: 40rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20rpx;
}
.shop-name {
  display: block;
  font-size: 40rpx;
  font-weight: 700;
  color: #fff;
  line-height: 1.25;
}
.shop-desc {
  display: block;
  margin-top: 16rpx;
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.92);
  line-height: 1.5;
}
.shop-desc.soft {
  color: rgba(255, 255, 255, 0.75);
}
.body {
  margin: -24rpx 20rpx 0;
  position: relative;
  z-index: 2;
}
.panel {
  background: #fff;
  border-radius: 22rpx;
  padding: 24rpx 20rpx 28rpx;
  box-shadow: 0 12rpx 40rpx rgba(0, 0, 0, 0.08);
}
.section-head {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 20rpx;
}
.section-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #111827;
}
.section-sub {
  font-size: 24rpx;
  color: #9ca3af;
}
.products-muted {
  text-align: center;
  padding: 48rpx 24rpx;
  font-size: 26rpx;
  color: #9ca3af;
}
.product-list {
  display: flex;
  flex-direction: column;
  gap: 0;
}
.product-row {
  display: flex;
  flex-direction: row;
  align-items: stretch;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f3f4f6;
}
.product-row:last-child {
  border-bottom: none;
}
.product-cover {
  width: 160rpx;
  height: 160rpx;
  border-radius: 16rpx;
  background: #e5e7eb;
  flex-shrink: 0;
}
.product-mid {
  flex: 1;
  min-width: 0;
  margin-left: 20rpx;
  justify-content: center;
  display: flex;
  flex-direction: column;
}
.product-name {
  font-size: 28rpx;
  font-weight: 600;
  color: #111827;
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
}
.product-spec-hint {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #9ca3af;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.product-price {
  margin-top: 12rpx;
  font-size: 30rpx;
  font-weight: 700;
  color: #dc2626;
}
.product-actions {
  justify-content: flex-end;
  align-items: flex-end;
  display: flex;
  padding-left: 12rpx;
}
.add-btn {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 12rpx rgba(16, 185, 129, 0.35);
}
.add-btn--hover {
  opacity: 0.88;
}
.add-btn.disabled {
  background: #e5e7eb;
  box-shadow: none;
}
.add-btn-text {
  color: #fff;
  font-size: 36rpx;
  font-weight: 300;
  line-height: 1;
  margin-top: -4rpx;
}
.add-btn.disabled .add-btn-text {
  color: #9ca3af;
}
.footnote {
  margin-top: 24rpx;
  padding-top: 8rpx;
}
.footnote-text {
  font-size: 22rpx;
  color: #9ca3af;
  line-height: 1.5;
}
.scroll-pad {
  height: calc(160rpx + env(safe-area-inset-bottom));
}

.fab-cart {
  position: fixed;
  right: 32rpx;
  bottom: calc(48rpx + env(safe-area-inset-bottom));
  width: 112rpx;
  height: 112rpx;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 12rpx 36rpx rgba(0, 0, 0, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 900;
}
.fab-cart--hover {
  opacity: 0.92;
}
.fab-icon {
  font-size: 48rpx;
}
.fab-badge {
  position: absolute;
  top: 4rpx;
  right: 4rpx;
  min-width: 36rpx;
  height: 36rpx;
  padding: 0 8rpx;
  border-radius: 18rpx;
  background: #dc2626;
  display: flex;
  align-items: center;
  justify-content: center;
}
.fab-badge-text {
  font-size: 20rpx;
  color: #fff;
  font-weight: 600;
  line-height: 1;
}

.cart-mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.45);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}
.cart-sheet {
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  max-height: 72vh;
  display: flex;
  flex-direction: column;
  padding-bottom: env(safe-area-inset-bottom);
}
.sheet-grab {
  padding: 16rpx 0 8rpx;
  display: flex;
  justify-content: center;
}
.sheet-grab-bar {
  width: 64rpx;
  height: 8rpx;
  border-radius: 4rpx;
  background: #e5e7eb;
}
.sheet-title-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 8rpx 28rpx 16rpx;
}
.sheet-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #111827;
}
.sheet-close {
  font-size: 28rpx;
  color: #10b981;
}
.sheet-muted {
  text-align: center;
  padding: 48rpx;
  font-size: 26rpx;
  color: #9ca3af;
}
.sheet-scroll {
  max-height: 46vh;
  padding: 0 24rpx;
}
.cart-line {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f3f4f6;
}
.cart-thumb {
  width: 120rpx;
  height: 120rpx;
  border-radius: 12rpx;
  background: #e5e7eb;
  flex-shrink: 0;
}
.cart-info {
  flex: 1;
  min-width: 0;
  margin-left: 16rpx;
}
.cart-pname {
  font-size: 26rpx;
  color: #111827;
  font-weight: 500;
  display: block;
}
.cart-sname {
  font-size: 22rpx;
  color: #6b7280;
  margin-top: 6rpx;
  display: block;
}
.cart-price {
  font-size: 24rpx;
  color: #dc2626;
  margin-top: 8rpx;
  display: block;
}
.cart-qty {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-left: 8rpx;
}
.cqbtn {
  width: 52rpx;
  height: 52rpx;
  line-height: 52rpx;
  text-align: center;
  background: #f3f4f6;
  border-radius: 8rpx;
  font-size: 28rpx;
}
.cqnum {
  min-width: 48rpx;
  text-align: center;
  font-size: 26rpx;
}
.sheet-footer {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 24rpx 24rpx;
  border-top: 1rpx solid #f3f4f6;
  margin-top: 8rpx;
}
.sheet-total-wrap {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  gap: 8rpx;
}
.sheet-total-label {
  font-size: 26rpx;
  color: #6b7280;
}
.sheet-total-num {
  font-size: 34rpx;
  font-weight: 700;
  color: #111827;
}
.sheet-submit {
  padding: 20rpx 36rpx;
  background: #10b981;
  color: #fff;
  border-radius: 40rpx;
  font-size: 28rpx;
  font-weight: 600;
}
.sheet-submit.busy {
  opacity: 0.7;
}
</style>
