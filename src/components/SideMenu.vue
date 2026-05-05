<template>
	<view class="side-menu-container">
		<!-- 用户信息卡片 -->
		<view class="user-card" @click="!isLoggedIn && handleLoginRegister()">
			<view class="user-info">
				<!-- 登录状态 -->
				<template v-if="isLoggedIn">
					<image class="avatar" src="/static/profile.svg" mode="aspectFill"></image>
					<view class="user-details">
						<text class="username">{{ userInfo.username || '尊贵的用户' }}</text>
						<text class="tip">欢迎回来</text>
					</view>
				</template>
				<!-- 未登录状态 -->
				<template v-else>
					<image class="avatar" src="/static/profile.svg" mode="aspectFill"></image>
					<view class="user-details">
						<text class="username">访客</text>
						<text class="tip">点击登录/注册</text>
					</view>
				</template>
			</view>
		</view>

		<view class="menu-list">
			<!-- 菜单项将在这里添加 -->
		</view>

		<!-- 底部悬浮操作区 -->
		<view class="menu-footer">
			<button v-if="isLoggedIn" class="logout-btn" @click="handleLogout">退出账号</button>
			<button class="close-btn" @click="closeDrawer">关闭</button>
		</view>
	</view>
</template>

<script>
export default {
	name: 'SideMenu',
	props: {
		// 接收登录状态
		isLoggedIn: {
			type: Boolean,
			default: false
		}
	},
	data() {
		return {
			userInfo: {}
		};
	},
	watch: {
		// 监听isLoggedIn的变化，在登录成功后主动刷新用户信息
		isLoggedIn(newVal) {
			if (newVal) {
				this.updateUserInfo();
			} else {
				this.userInfo = {};
			}
		}
	},
	created() {
		// 组件创建时，如果已登录，则加载一次用户信息
		if (this.isLoggedIn) {
			this.updateUserInfo();
		}
		// 监听全局事件，以便在识别后更新剩余次数
		uni.$on('updateUserInfo', this.updateUserInfo);
	},
	beforeDestroy() {
		// 组件销毁前移除事件监听
		uni.$off('updateUserInfo', this.updateUserInfo);
	},
	methods: {
		// 从本地存储更新用户信息
		updateUserInfo() {
			this.userInfo = uni.getStorageSync('user') || {};
		},
		closeDrawer() {
			this.$emit('close');
		},
		handleLoginRegister() {
			uni.navigateTo({
				url: '/pages/auth/login_mobile'
			});
			this.closeDrawer();
		},
		handleLogout() {
			uni.showModal({
				title: '提示',
				content: '确定要退出登录吗？',
				success: (res) => {
					if (res.confirm) {
						// 清除本地存储的 token 和用户信息
						uni.removeStorageSync('token');
						uni.removeStorageSync('user');
						
						uni.showToast({
							title: '已退出登录',
							icon: 'none'
						});
						
						// 通知父组件更新状态并关闭抽屉
						this.$emit('logout');
						this.closeDrawer();
					}
				}
			});
		}
	}
};
</script>

<style scoped>
/* 根容器 */
.side-menu-container {
	display: flex;
	flex-direction: column;
	height: 100%;
	background-image: linear-gradient(to top, #eaf3e8, #f5f8f4); /* 协调的豆沙绿渐变 */
	padding: 120px 20px 20px; /* 进一步增加顶部内边距, 适配全面屏 */
	box-sizing: border-box;
}

/* 用户信息卡片 */
.user-card {
	background: linear-gradient(135deg, #a0d0a2, #9ddb9f); /* 豆沙绿主题深色渐变 */
	border-radius: 15px;
	padding: 25px 20px;
	margin-bottom: 30px;
	box-shadow: 0 8px 20px rgba(56, 142, 60, 0.3); /* 匹配渐变色的阴影 */
	color: white;
	transition: transform 0.3s ease;
}
.user-card:active {
	transform: scale(0.98);
}

.user-info {
	display: flex;
	align-items: center;
}

.avatar {
	width: 55px;
	height: 55px;
	border-radius: 50%;
	border: 2px solid rgba(255, 255, 255, 0.8);
	margin-right: 15px;
}

.user-details {
	display: flex;
	flex-direction: column;
}

.username {
	font-size: 18px;
	font-weight: bold;
}

.tip {
	font-size: 13px;
	color: rgba(255, 255, 255, 0.8);
	margin-top: 4px;
}

/* 菜单列表 */
.menu-list {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 10px; /* 菜单项之间的间距 */
}

/* 菜单项占位符 - 用于演示布局 */
.menu-item-placeholder {
	display: flex;
	align-items: center;
	padding: 15px;
	background-color: #ffffff;
	border-radius: 10px;
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}
.placeholder-icon {
	width: 20px;
	height: 20px;
	background-color: #e0e0e0;
	border-radius: 5px;
	margin-right: 15px;
}
.placeholder-text {
	width: 60%;
	height: 16px;
	background-color: #e0e0e0;
	border-radius: 4px;
}


/* 底部操作区 */
.menu-footer {
	padding-top: 20px;
	display: flex;
	flex-direction: column;
	gap: 10px; /* 按钮之间的间距 */
}

/* 通用按钮样式 */
.logout-btn,
.close-btn {
	width: 100%;
	padding: 12px 0;
	border-radius: 25px;
	font-size: 15px;
	font-weight: 500;
	text-align: center;
	border: none;
	cursor: pointer;
	transition: all 0.3s ease;
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* 退出按钮 */
.logout-btn {
	background-color: #ff4d4f;
	color: white;
}
.logout-btn:active {
	background-color: #d9363e;
	transform: translateY(1px);
	box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
}

/* 关闭按钮 */
.close-btn {
	background-color: #ffffff;
	color: #555;
	border: 1px solid #e0e0e0;
}
.close-btn:active {
	background-color: #f0f0f0;
	transform: translateY(1px);
	box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
}
</style>

