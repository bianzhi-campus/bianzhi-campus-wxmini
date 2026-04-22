<template>
  <view class="wrap">
    <text class="t">正在进入店铺…</text>
  </view>
</template>

<script setup lang="ts">
import { onLoad } from "@dcloudio/uni-app";
import { setLastVisitedShopId } from "@/utils/shop-context";

/** 兼容旧链接：商品列表已合并到店铺主页 */
onLoad((options) => {
  const raw = options?.shopId ?? options?.shop_id;
  const id = String(raw ?? "").trim();
  if (!id) {
    uni.showToast({ title: "缺少店铺信息", icon: "none" });
    return;
  }
  setLastVisitedShopId(id);
  uni.redirectTo({
    url: `/subPackages/shop/index?shopId=${encodeURIComponent(id)}`,
    fail: () => {
      uni.showToast({ title: "无法打开店铺", icon: "none" });
    },
  });
});
</script>

<style scoped>
.wrap {
  min-height: 40vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48rpx;
}
.t {
  font-size: 28rpx;
  color: #9ca3af;
}
</style>
