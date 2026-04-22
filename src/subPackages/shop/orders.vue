<template>
  <view class="page">
    <view v-if="loading" class="muted">加载中…</view>
    <view v-else-if="rows.length === 0" class="muted">暂无订单</view>
    <view v-else>
      <view v-for="r in rows" :key="r.id" class="card">
        <view class="row-top">
          <text class="oid">订单 #{{ r.id }}</text>
          <text class="amt">¥{{ r.pay_amount }}</text>
        </view>
        <text class="shop-line">{{ r.shop_name }}</text>
        <text class="time">{{ r.created_at }}</text>
        <view v-for="o in r.shop_orders" :key="o.id" class="sub">
          <text class="status">{{ payLabel(o.pay_status) }} · {{ shipLabel(o.ship_status) }}</text>
          <text v-if="o.settle_amount" class="settle">店铺单 ¥{{ o.settle_amount }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { onShow } from "@dcloudio/uni-app";
import { ref } from "vue";
import { fetchUserOrders, type UserOrderRow } from "@/subPackages/shop/api";
import { ensureMpLoggedIn } from "@/utils/mp-session";

const loading = ref(true);
const rows = ref<UserOrderRow[]>([]);

onShow(() => {
  void load();
});

async function load() {
  if (!ensureMpLoggedIn("登录后查看订单")) {
    loading.value = false;
    rows.value = [];
    return;
  }
  loading.value = true;
  uni.setNavigationBarTitle({ title: "我的订单" });
  try {
    rows.value = await fetchUserOrders();
  } catch (e) {
    console.error(e);
    uni.showToast({ title: "加载失败", icon: "none" });
  } finally {
    loading.value = false;
  }
}

function payLabel(s: string): string {
  if (s === "unpaid") return "待支付";
  if (s === "paid") return "已支付";
  return s || "—";
}

function shipLabel(s: string): string {
  if (s === "pending") return "待发货";
  if (s === "shipped") return "已发货";
  if (s === "completed") return "已完成";
  return s || "—";
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f3f4f6;
  padding: 16rpx;
}
.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
}
.row-top {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
}
.oid {
  font-size: 28rpx;
  font-weight: 600;
  color: #111;
}
.amt {
  font-size: 30rpx;
  font-weight: 700;
  color: #dc2626;
}
.shop-line {
  display: block;
  margin-top: 10rpx;
  font-size: 26rpx;
  color: #10b981;
  font-weight: 500;
}
.time {
  display: block;
  margin-top: 6rpx;
  font-size: 24rpx;
  color: #9ca3af;
}
.sub {
  margin-top: 12rpx;
  padding-top: 12rpx;
  border-top: 1rpx solid #f3f4f6;
}
.status {
  font-size: 26rpx;
  color: #374151;
  display: block;
}
.settle {
  font-size: 24rpx;
  color: #6b7280;
  display: block;
  margin-top: 4rpx;
}
.muted {
  color: #9ca3af;
  text-align: center;
  padding: 80rpx;
  font-size: 28rpx;
}
</style>
