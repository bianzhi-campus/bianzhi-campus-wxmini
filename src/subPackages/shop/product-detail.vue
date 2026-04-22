<template>
  <view class="page">
    <view v-if="loading" class="muted">加载中…</view>
    <template v-else-if="product">
      <image class="hero" :src="product.cover_image_url || placeholder" mode="aspectFill" />
      <view class="panel">
        <text class="title">{{ product.name }}</text>
        <text v-if="selectedSku" class="price">¥{{ selectedSku.price }}</text>
      </view>

      <view class="panel">
        <text class="label">规格</text>
        <view class="sku-list">
          <view
            v-for="s in product.product_skus"
            :key="s.id"
            class="sku-chip"
            :class="{ on: selectedSkuId === s.id, off: Number(s.stock) < 1 }"
            @click="pickSku(s)"
          >
            {{ s.name }}（库存 {{ s.stock }}）
          </view>
        </view>
      </view>

      <view class="bar">
        <view class="add" :class="{ disabled: !canAdd }" @click="addCart">加入购物车</view>
      </view>
    </template>
    <view v-else class="muted">商品不存在</view>
  </view>
</template>

<script setup lang="ts">
import { onLoad } from "@dcloudio/uni-app";
import { computed, ref } from "vue";
import { addToCart, fetchProductDetail, type ProductDetail, type ProductSkuRow } from "@/subPackages/shop/api";
import { ensureMpLoggedIn } from "@/utils/mp-session";
import { setLastVisitedShopId } from "@/utils/shop-context";

const placeholder =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%23e5e7eb' width='400' height='400'/%3E%3C/svg%3E";

const loading = ref(true);
const product = ref<ProductDetail | null>(null);
const shopId = ref("");
const productId = ref("");
const selectedSkuId = ref("");

const selectedSku = computed(() =>
  product.value?.product_skus.find((s) => s.id === selectedSkuId.value)
);

const canAdd = computed(() => {
  const s = selectedSku.value;
  if (!s) return false;
  return Number(s.stock) >= 1;
});

onLoad(async (options) => {
  const sid = String(options?.shopId ?? options?.shop_id ?? "").trim();
  shopId.value = sid;
  productId.value = String(options?.productId ?? options?.product_id ?? "").trim();
  if (!shopId.value || !productId.value) {
    loading.value = false;
    return;
  }
  setLastVisitedShopId(shopId.value);
  uni.setNavigationBarTitle({ title: "商品详情" });
  try {
    const p = await fetchProductDetail(productId.value, shopId.value);
    product.value = p;
    if (p?.product_skus.length === 1) {
      selectedSkuId.value = p.product_skus[0]!.id;
    }
  } catch (e) {
    console.error(e);
    uni.showToast({ title: "加载失败", icon: "none" });
  } finally {
    loading.value = false;
  }
});

function pickSku(s: ProductSkuRow) {
  if (Number(s.stock) < 1) {
    uni.showToast({ title: "该规格已售罄", icon: "none" });
    return;
  }
  selectedSkuId.value = s.id;
}

async function addCart() {
  if (!canAdd.value || !selectedSku.value) {
    uni.showToast({ title: "请选择有货的规格", icon: "none" });
    return;
  }
  if (!ensureMpLoggedIn("登录后加入购物车")) {
    return;
  }
  try {
    await addToCart(shopId.value, selectedSku.value.id, 1);
    uni.showToast({ title: "已加入购物车", icon: "success" });
  } catch (e) {
    console.error(e);
    uni.showToast({ title: "加入失败", icon: "none" });
  }
}
</script>

<style scoped>
.page {
  padding-bottom: 140rpx;
  min-height: 100vh;
  background: #f3f4f6;
}
.hero {
  width: 100%;
  height: 720rpx;
  background: #e5e7eb;
}
.panel {
  margin: 16rpx;
  padding: 24rpx;
  background: #fff;
  border-radius: 16rpx;
}
.title {
  font-size: 34rpx;
  font-weight: 600;
  color: #111;
  display: block;
}
.price {
  display: block;
  margin-top: 12rpx;
  font-size: 40rpx;
  font-weight: 700;
  color: #dc2626;
}
.label {
  font-size: 26rpx;
  color: #6b7280;
  display: block;
  margin-bottom: 16rpx;
}
.sku-list {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
}
.sku-chip {
  padding: 16rpx 24rpx;
  border-radius: 12rpx;
  font-size: 26rpx;
  background: #f3f4f6;
  color: #374151;
  border: 2rpx solid transparent;
}
.sku-chip.on {
  border-color: #10b981;
  background: #ecfdf5;
  color: #047857;
}
.sku-chip.off {
  opacity: 0.45;
}
.bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16rpx 24rpx calc(16rpx + env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1rpx solid #e5e7eb;
}
.add {
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  border-radius: 44rpx;
  background: #10b981;
  color: #fff;
  font-size: 30rpx;
  font-weight: 600;
}
.add.disabled {
  background: #9ca3af;
}
.muted {
  color: #9ca3af;
  text-align: center;
  padding: 80rpx;
  font-size: 28rpx;
}
</style>
