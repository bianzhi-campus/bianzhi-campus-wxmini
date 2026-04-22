<template>
  <view class="wrap">
    <web-view v-if="src" :src="src" />
    <view v-else class="empty">缺少网页地址</view>
  </view>
</template>

<script setup lang="ts">
import { onLoad } from "@dcloudio/uni-app";
import { ref } from "vue";

const src = ref("");

onLoad((options) => {
  const raw = options?.url ? decodeURIComponent(String(options.url)) : "";
  src.value = raw.trim();
  if (src.value) {
    uni.setNavigationBarTitle({ title: "网页" });
  }
});
</script>

<style scoped>
.wrap {
  height: 100vh;
}
.empty {
  padding: 48rpx;
  color: #888;
  text-align: center;
}
</style>
