<template>
  <view class="page">
    <view v-if="loading" class="muted">加载中…</view>
    <view v-else-if="!shopId.trim()" class="muted">缺少店铺信息，请从店铺页重新进入购物车</view>
    <view v-else-if="lines.length === 0" class="muted">购物车是空的</view>
    <view v-else>
      <view v-for="l in lines" :key="l.id" class="row">
        <image class="thumb" :src="lineImage(l)" mode="aspectFill" />
        <view class="info">
          <text class="pname">{{ lineProductName(l) }}</text>
          <text class="sname">{{ lineSkuName(l) }}</text>
          <text class="price">¥{{ linePrice(l) }} × {{ l.quantity }}</text>
        </view>
        <view class="qty">
          <text class="qbtn" @click="changeQty(l, -1)">−</text>
          <text class="qnum">{{ l.quantity }}</text>
          <text class="qbtn" @click="changeQty(l, 1)">+</text>
        </view>
      </view>

      <view class="footer">
        <text class="total">合计 ¥{{ total }}</text>
        <view class="submit" :class="{ busy }" @click="submit">{{ busy ? "提交中…" : "提交订单" }}</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from "@dcloudio/uni-app";
import { computed, ref } from "vue";
import { fetchShopCart, placeOrderFromCart, setCartLineQuantity, type CartLine } from "@/subPackages/shop/api";
import { shopOrdersUrl } from "@/constants/shop-routes";
import { ensureMpLoggedIn } from "@/utils/mp-session";
import { getLastVisitedShopId, setLastVisitedShopId } from "@/utils/shop-context";

const loading = ref(true);
const busy = ref(false);
const lines = ref<CartLine[]>([]);
const shopId = ref("");

const total = computed(() => {
  let t = 0;
  for (const l of lines.value) {
    const price = Number(linePrice(l));
    const q = Number(l.quantity);
    if (Number.isFinite(price) && Number.isFinite(q)) t += price * q;
  }
  return t.toFixed(2);
});

function resolveShopIdFromOptions(options?: Record<string, unknown>): string {
  const raw = options?.shopId ?? options?.shop_id;
  let id = String(raw ?? "").trim();
  if (!id) id = getLastVisitedShopId() ?? "";
  return id;
}

onLoad((options) => {
  shopId.value = resolveShopIdFromOptions(options as Record<string, unknown>);
  if (shopId.value) setLastVisitedShopId(shopId.value);
});

onShow(() => {
  const pages = getCurrentPages();
  const cur = pages[pages.length - 1] as {
    options?: Record<string, string | undefined>;
  };
  const fromStack = String(cur?.options?.shopId ?? cur?.options?.shop_id ?? "").trim();
  if (fromStack) {
    shopId.value = fromStack;
    setLastVisitedShopId(fromStack);
  } else if (!shopId.value.trim()) {
    shopId.value = resolveShopIdFromOptions(undefined);
    if (shopId.value) setLastVisitedShopId(shopId.value);
  }
  void load();
});

async function load() {
  if (!shopId.value.trim()) {
    loading.value = false;
    return;
  }
  if (!ensureMpLoggedIn("登录后查看购物车")) {
    loading.value = false;
    lines.value = [];
    return;
  }
  loading.value = true;
  uni.setNavigationBarTitle({ title: "购物车" });
  try {
    lines.value = await fetchShopCart(shopId.value);
  } catch (e) {
    console.error(e);
    uni.showToast({ title: "加载失败", icon: "none" });
  } finally {
    loading.value = false;
  }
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

async function changeQty(l: CartLine, delta: number) {
  const n = Number(l.quantity) + delta;
  if (n < 1) return;
  try {
    await setCartLineQuantity(l.id, n);
    await load();
  } catch (e) {
    console.error(e);
    uni.showToast({ title: "更新失败", icon: "none" });
  }
}

async function submit() {
  if (busy.value || lines.value.length === 0) return;
  busy.value = true;
  try {
    await placeOrderFromCart(shopId.value);
    uni.showToast({ title: "下单成功", icon: "success" });
    setTimeout(() => {
      uni.redirectTo({ url: shopOrdersUrl() });
    }, 600);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "下单失败";
    uni.showToast({ title: msg, icon: "none" });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f3f4f6;
  padding: 16rpx;
  padding-bottom: 200rpx;
}
.row {
  display: flex;
  flex-direction: row;
  align-items: center;
  background: #fff;
  border-radius: 16rpx;
  padding: 20rpx;
  margin-bottom: 16rpx;
}
.thumb {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  background: #e5e7eb;
  flex-shrink: 0;
}
.info {
  flex: 1;
  min-width: 0;
  margin-left: 20rpx;
}
.pname {
  font-size: 28rpx;
  color: #111;
  font-weight: 500;
  display: block;
}
.sname {
  font-size: 24rpx;
  color: #6b7280;
  display: block;
  margin-top: 8rpx;
}
.price {
  font-size: 26rpx;
  color: #dc2626;
  display: block;
  margin-top: 8rpx;
}
.qty {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-left: 12rpx;
}
.qbtn {
  width: 56rpx;
  height: 56rpx;
  line-height: 56rpx;
  text-align: center;
  background: #f3f4f6;
  border-radius: 8rpx;
  font-size: 32rpx;
}
.qnum {
  min-width: 56rpx;
  text-align: center;
  font-size: 28rpx;
}
.footer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 20rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1rpx solid #e5e7eb;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.total {
  font-size: 32rpx;
  font-weight: 600;
  color: #111;
}
.submit {
  padding: 20rpx 40rpx;
  background: #10b981;
  color: #fff;
  border-radius: 40rpx;
  font-size: 28rpx;
  font-weight: 600;
}
.submit.busy {
  opacity: 0.7;
}
.muted {
  color: #9ca3af;
  text-align: center;
  padding: 80rpx;
  font-size: 28rpx;
}
</style>
