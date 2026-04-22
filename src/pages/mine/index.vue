<template>
  <scroll-view class="scroll" scroll-y>
    <view class="card campus-card">
      <text class="card-title">当前学校</text>
      <picker
        mode="selector"
        :range="campusPickerNames"
        :value="campusPickerIndex"
        :disabled="campusPickerNames.length === 0"
        @change="onCampusPickerChange"
      >
        <view class="campus-picker-row">
          <text v-if="campusLine" class="card-main">{{ campusLine }}</text>
          <text v-else-if="hasStoredCampus" class="card-main muted">加载中…</text>
          <text v-else class="card-main muted">{{
            campusPickerNames.length > 0 ? "点击选择学校" : "加载学校列表…"
          }}</text>
          <text v-if="campusPickerNames.length > 0" class="campus-chevron">切换 ▾</text>
        </view>
      </picker>
    </view>

    <view class="list orders-entry">
      <view class="row" @click="onOrdersTap">
        <text class="row-label">我的订单</text>
        <text class="row-hint">全部店铺订单</text>
        <text class="arrow">›</text>
      </view>
    </view>

    <!-- 未登录 -->
    <view v-if="!loggedIn" class="guest">
      <view class="guest-inner">
        <text class="guest-title">登录植得校园</text>
        <text class="guest-desc">使用微信授权手机号，同步订单与购物车，数据更安全。</text>
        <button
          class="login-btn"
          open-type="getPhoneNumber"
          :loading="loginBusy"
          :disabled="loginBusy"
          @getphonenumber="onGetPhoneNumber"
        >
          手机号快捷登录
        </button>
        <text class="agree">登录即表示你已阅读并同意《用户协议》与《隐私政策》</text>
      </view>
    </view>

    <!-- 已登录 -->
    <template v-else>
      <view class="profile">
        <image v-if="avatarSrc" class="avatar-img" :src="avatarSrc" mode="aspectFill" />
        <view v-else class="avatar-fallback">{{ avatarLetter }}</view>
        <view class="profile-text">
          <text class="nick">{{ displayName }}</text>
          <text v-if="maskedMobile" class="mobile-line">{{ maskedMobile }}</text>
        </view>
      </view>

      <button class="logout-btn" @click="onLogout">退出登录</button>
    </template>
  </scroll-view>
</template>

<script setup lang="ts">
import { onShow } from "@dcloudio/uni-app";
import { computed, ref } from "vue";
import { wxPhoneNumberLogin } from "@/api/auth/mp-wx";
import { fetchMpProfile, type MpProfile } from "@/api/mp-profile";
import {
  fetchCampusHomePage,
  fetchCampusPickerList,
  type CampusPickerItem,
} from "@/api/campus/home-page";
import { setActiveCampusId } from "@/utils/campus-context";
import {
  clearMpSession,
  ensureMpLoggedIn,
  getCheckoutCampusId,
  isMpLoggedIn,
  setMpSessionToken,
  setMpUserId,
} from "@/utils/mp-session";
import { shopOrdersUrl } from "@/constants/shop-routes";

const loginBusy = ref(false);
/** 递增以让「是否登录」随 storage 更新而刷新视图（storage 本身非响应式） */
const authVersion = ref(0);
const user = ref<MpProfile | null>(null);
const campusName = ref("");
const campusPickerList = ref<CampusPickerItem[]>([]);
/** 让 picker 索引随本地 activeCampusId 变更而刷新（storage 非响应式） */
const campusStorageTick = ref(0);

const campusPickerNames = computed(() => campusPickerList.value.map((c) => c.name));

const campusPickerIndex = computed(() => {
  campusStorageTick.value;
  const id = getCheckoutCampusId();
  if (!id) return 0;
  const i = campusPickerList.value.findIndex((c) => c.id === id);
  return i >= 0 ? i : 0;
});

const hasStoredCampus = computed(() => {
  campusStorageTick.value;
  return Boolean(getCheckoutCampusId());
});

const loggedIn = computed(() => {
  authVersion.value;
  return isMpLoggedIn();
});

const avatarSrc = computed(() => {
  const u = user.value?.avatar_url;
  return u && String(u).trim() ? String(u).trim() : "";
});

const avatarLetter = computed(() => {
  const n = user.value?.nickname?.trim();
  if (n) return n.slice(0, 1);
  const m = user.value?.mobile?.trim();
  if (m) return m.slice(-1);
  return "用";
});

const displayName = computed(() => {
  if (user.value?.nickname?.trim()) return user.value.nickname.trim();
  if (user.value?.mobile?.trim()) return `用户${user.value.mobile.trim().slice(-4)}`;
  return "校园用户";
});

const maskedMobile = computed(() => {
  const m = user.value?.mobile?.trim();
  if (!m) return "";
  if (m.length >= 11) return m.slice(0, 3) + " **** " + m.slice(-4);
  return m;
});

const campusLine = computed(() => {
  const id = getCheckoutCampusId();
  if (!id) return "";
  return campusName.value.trim() || "";
});

async function loadCampusPicker() {
  try {
    campusPickerList.value = await fetchCampusPickerList();
  } catch (e) {
    console.error(e);
    campusPickerList.value = [];
  }
}

function onCampusPickerChange(e: { detail: { value: string } }) {
  const idx = parseInt(String(e.detail?.value ?? "0"), 10);
  const row = campusPickerList.value[idx];
  if (!row) return;
  setActiveCampusId(row.id);
  campusStorageTick.value += 1;
  void loadCampusName();
}

async function loadCampusName() {
  const id = getCheckoutCampusId();
  if (!id) {
    campusName.value = "";
    return;
  }
  try {
    const row = await fetchCampusHomePage(id);
    campusName.value = row?.name ?? "";
  } catch {
    campusName.value = "";
  }
}

async function loadProfile() {
  if (!isMpLoggedIn()) {
    user.value = null;
    return;
  }
  try {
    user.value = await fetchMpProfile();
  } catch {
    user.value = null;
  }
}

async function onGetPhoneNumber(e: { detail: { errMsg?: string; code?: string } }) {
  const errMsg = e.detail?.errMsg ?? "";
  if (errMsg && !errMsg.includes("ok")) {
    uni.showToast({ title: "需要授权手机号完成登录", icon: "none" });
    return;
  }
  const code = e.detail?.code;
  if (!code) {
    uni.showToast({ title: "未获取到授权码", icon: "none" });
    return;
  }
  loginBusy.value = true;
  try {
    const { userId, token } = await wxPhoneNumberLogin(code);
    setMpUserId(userId);
    setMpSessionToken(token);
    authVersion.value += 1;
    await loadProfile();
    await loadCampusName();
    uni.showToast({ title: "登录成功", icon: "success" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "登录失败";
    uni.showToast({ title: msg, icon: "none" });
  } finally {
    loginBusy.value = false;
  }
}

function onOrdersTap() {
  if (!ensureMpLoggedIn("登录后查看订单")) return;
  uni.navigateTo({
    url: shopOrdersUrl(),
    fail: () => {
      uni.showToast({ title: "无法打开订单页", icon: "none" });
    },
  });
}

function onLogout() {
  uni.showModal({
    title: "退出登录",
    content: "退出后将无法使用购物车与订单，确定退出吗？",
    success: (res) => {
      if (!res.confirm) return;
      clearMpSession();
      user.value = null;
      authVersion.value += 1;
      uni.showToast({ title: "已退出", icon: "none" });
    },
  });
}

onShow(() => {
  authVersion.value += 1;
  campusStorageTick.value += 1;
  void (async () => {
    await loadCampusPicker();
    await loadCampusName();
    await loadProfile();
  })();
});
</script>

<style scoped>
.scroll {
  min-height: 100vh;
  background: #f3f4f6;
  padding-bottom: calc(32rpx + env(safe-area-inset-bottom));
}
.guest {
  padding: 80rpx 40rpx 48rpx;
}
.guest-inner {
  background: #fff;
  border-radius: 24rpx;
  padding: 56rpx 40rpx 48rpx;
  box-shadow: 0 8rpx 40rpx rgba(0, 0, 0, 0.06);
}
.guest-title {
  font-size: 40rpx;
  font-weight: 700;
  color: #111827;
  display: block;
  text-align: center;
}
.guest-desc {
  display: block;
  margin-top: 24rpx;
  font-size: 28rpx;
  color: #6b7280;
  line-height: 1.55;
  text-align: center;
}
.login-btn {
  margin-top: 48rpx;
  background: #10b981 !important;
  color: #fff !important;
  border-radius: 48rpx !important;
  font-size: 32rpx !important;
  font-weight: 600;
  border: none !important;
}
.agree {
  display: block;
  margin-top: 32rpx;
  font-size: 22rpx;
  color: #9ca3af;
  line-height: 1.5;
  text-align: center;
}
.profile {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 40rpx 32rpx 32rpx;
  background: linear-gradient(180deg, #ecfdf5 0%, #f3f4f6 100%);
}
.avatar-img {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: #e5e7eb;
  flex-shrink: 0;
}
.avatar-fallback {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: #10b981;
  color: #fff;
  font-size: 44rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.profile-text {
  margin-left: 28rpx;
  flex: 1;
  min-width: 0;
}
.nick {
  font-size: 36rpx;
  font-weight: 600;
  color: #111827;
  display: block;
}
.mobile-line {
  display: block;
  margin-top: 12rpx;
  font-size: 28rpx;
  color: #6b7280;
}
.card {
  margin: 0 24rpx 24rpx;
  padding: 28rpx;
  background: #fff;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.06);
}
.campus-card {
  margin-top: 24rpx;
}
.campus-picker-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.campus-chevron {
  font-size: 26rpx;
  color: #10b981;
  margin-left: 16rpx;
  flex-shrink: 0;
}
.card-title {
  font-size: 24rpx;
  color: #6b7280;
  display: block;
  margin-bottom: 12rpx;
}
.card-main {
  font-size: 30rpx;
  color: #111827;
  font-weight: 500;
}
.card-main.muted {
  color: #9ca3af;
  font-weight: 400;
}
.list {
  margin: 0 24rpx 32rpx;
  background: #fff;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.06);
}
.orders-entry {
  margin-bottom: 24rpx;
}
.row {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 30rpx 24rpx;
  border-bottom: 1rpx solid #f3f4f6;
}
.row:last-child {
  border-bottom: none;
}
.row-label {
  font-size: 30rpx;
  color: #374151;
}
.row-hint {
  flex: 1;
  text-align: right;
  font-size: 24rpx;
  color: #9ca3af;
  margin-right: 8rpx;
}
.arrow {
  color: #d1d5db;
  font-size: 36rpx;
}
.logout-btn {
  margin: 0 48rpx;
  background: #fff !important;
  color: #dc2626 !important;
  border: 1rpx solid #fecaca !important;
  border-radius: 16rpx !important;
  font-size: 30rpx !important;
}
</style>
