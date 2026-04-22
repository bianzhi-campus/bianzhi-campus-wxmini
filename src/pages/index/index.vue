<template>
  <scroll-view
    class="scroll"
    scroll-y
    :refresher-enabled="true"
    :refresher-triggered="refreshing"
    @refresherrefresh="onRefresh"
  >
    <view class="top-bar">
      <picker
        mode="selector"
        :range="campusPickerNames"
        :value="campusPickerIndex"
        :disabled="campusPickerNames.length === 0"
        @change="onCampusPickerChange"
      >
        <view class="campus-row">
          <view class="campus-row-text">
            <text class="campus-name">{{ campusName || "校园服务" }}</text>
            <text v-if="campusHint" class="campus-hint">{{ campusHint }}</text>
          </view>
          <text v-if="campusPickerNames.length > 0" class="campus-chevron">切换 ▾</text>
        </view>
      </picker>
    </view>

    <view v-if="loadError" class="banner-err">{{ loadError }}</view>

    <view v-if="carousel.length > 0" class="swiper-wrap">
      <swiper class="swiper" circular autoplay :interval="4500" indicator-dots indicator-color="rgba(0,0,0,.25)" indicator-active-color="#10b981">
        <swiper-item v-for="(item, idx) in carousel" :key="idx">
          <view class="swiper-item-inner" @click="onCarouselTap(item)">
            <image class="swiper-img" :src="item.image_url" mode="aspectFill" />
            <view v-if="item.title" class="swiper-cap">{{ item.title }}</view>
          </view>
        </swiper-item>
      </swiper>
    </view>

    <view v-if="quickNav.length > 0" class="quick-wrap">
      <view class="quick-grid">
        <view v-for="(item, idx) in quickNav" :key="idx" class="quick-cell" @click="onQuickTap(item)">
          <image class="quick-icon" :src="item.icon_url" mode="aspectFill" />
          <text class="quick-title">{{ item.title }}</text>
        </view>
      </view>
    </view>

  </scroll-view>
</template>

<script setup lang="ts">
import { onLoad, onShow } from "@dcloudio/uni-app";
import { computed, ref } from "vue";
import {
  fetchCampusHomePageResolved,
  fetchCampusPickerList,
  type CampusHomePayload,
  type CampusPickerItem,
} from "@/api/campus/home-page";
import type { CarouselItem, QuickNavItem } from "@/utils/home-page-config";
import { resolveCampusIdFromLaunchOptions, setActiveCampusId } from "@/utils/campus-context";
import { navigateFromHomeLink } from "@/utils/navigate-home-link";

/** 启动参数 / 本地存储显式指定的学校；为空则服务端按 sort_weight 取默认校 */
const scopeCampusId = ref<string | null>(null);
/** 本次实际展示的学校 id（可能与 scope 一致，或为默认校） */
const loadedCampusId = ref<string | null>(null);
const campusName = ref("");
const carousel = ref<CarouselItem[]>([]);
const quickNav = ref<QuickNavItem[]>([]);
const loadError = ref("");
const refreshing = ref(false);
const campusPickerList = ref<CampusPickerItem[]>([]);

const campusPickerNames = computed(() => campusPickerList.value.map((c) => c.name));

const campusPickerIndex = computed(() => {
  const id = loadedCampusId.value;
  if (!id) return 0;
  const i = campusPickerList.value.findIndex((c) => c.id === id);
  return i >= 0 ? i : 0;
});

const campusHint = computed(() => {
  if (!loadedCampusId.value) return "";
  if (scopeCampusId.value) return "";
  if (campusPickerList.value.length <= 1) return "";
  return "点击可切换学校";
});

async function loadCampusPicker() {
  try {
    campusPickerList.value = await fetchCampusPickerList();
  } catch (e) {
    console.error(e);
    campusPickerList.value = [];
  }
}

async function loadHome() {
  loadError.value = "";
  loadedCampusId.value = null;
  try {
    const data: CampusHomePayload | null = await fetchCampusHomePageResolved(scopeCampusId.value);
    if (!data) {
      loadError.value = scopeCampusId.value
        ? "未找到该学校或无权访问配置"
        : "暂无学校数据，请先在平台创建学校并设置排序权重";
      carousel.value = [];
      quickNav.value = [];
      campusName.value = "";
      return;
    }
    loadedCampusId.value = data.id;
    setActiveCampusId(data.id);
    campusName.value = data.name;
    carousel.value = data.carousel;
    quickNav.value = data.quickNav;
  } catch (e) {
    console.error(e);
    loadError.value = "首页配置加载失败";
    carousel.value = [];
    quickNav.value = [];
    campusName.value = "";
  }
}

async function onRefresh() {
  refreshing.value = true;
  await loadHome();
  refreshing.value = false;
  uni.stopPullDownRefresh();
}

function onCarouselTap(item: CarouselItem) {
  navigateFromHomeLink(item.link);
}

function onQuickTap(item: QuickNavItem) {
  navigateFromHomeLink(item.link);
}

function onCampusPickerChange(e: { detail: { value: string } }) {
  const idx = parseInt(String(e.detail?.value ?? "0"), 10);
  const row = campusPickerList.value[idx];
  if (!row) return;
  scopeCampusId.value = row.id;
  setActiveCampusId(row.id);
  void loadHome();
}

onLoad((options) => {
  scopeCampusId.value = resolveCampusIdFromLaunchOptions(options as Record<string, string | undefined>);
  void loadCampusPicker();
  void loadHome();
});

onShow(() => {
  const next = resolveCampusIdFromLaunchOptions(undefined);
  /** 默认校仅写入 storage 时 scope 仍可能为 null，用 loaded 一并比较避免每次 onShow 重复拉首页 */
  const effective = scopeCampusId.value ?? loadedCampusId.value;
  if (next !== effective) {
    scopeCampusId.value = next;
    void loadHome();
  }
});
</script>

<style scoped>
.scroll {
  height: 100vh;
  background: #f3f4f6;
}
.top-bar {
  padding: 24rpx 32rpx 16rpx;
  background: linear-gradient(180deg, #ecfdf5 0%, #f3f4f6 100%);
}
.campus-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.campus-row-text {
  flex: 1;
  min-width: 0;
}
.campus-name {
  font-size: 40rpx;
  font-weight: 700;
  color: #111827;
  display: block;
}
.campus-hint {
  display: block;
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #6b7280;
  line-height: 1.4;
}
.campus-chevron {
  font-size: 26rpx;
  color: #10b981;
  margin-left: 16rpx;
  flex-shrink: 0;
}
.banner-err {
  margin: 16rpx 32rpx;
  padding: 20rpx 24rpx;
  background: #fef2f2;
  color: #b91c1c;
  border-radius: 12rpx;
  font-size: 26rpx;
}
.swiper-wrap {
  padding: 0 24rpx;
  margin-bottom: 24rpx;
}
.swiper {
  height: 320rpx;
  border-radius: 20rpx;
  overflow: hidden;
}
.swiper-item-inner {
  position: relative;
  width: 100%;
  height: 100%;
}
.swiper-img {
  width: 100%;
  height: 100%;
  border-radius: 20rpx;
}
.swiper-cap {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 16rpx 20rpx;
  font-size: 26rpx;
  color: #fff;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.55));
  border-radius: 0 0 20rpx 20rpx;
}
.quick-wrap {
  margin: 0 24rpx 24rpx;
  padding: 24rpx;
  background: #fff;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.06);
}
.quick-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
}
.quick-cell {
  width: 25%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16rpx 0;
  box-sizing: border-box;
}
.quick-icon {
  width: 96rpx;
  height: 96rpx;
  border-radius: 20rpx;
  background: #f3f4f6;
}
.quick-title {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #374151;
  text-align: center;
  padding: 0 8rpx;
}
</style>
