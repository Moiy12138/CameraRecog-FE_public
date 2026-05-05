<template>
	<view class="container" @touchstart="handleTouchStart" @touchend="handleTouchEnd" @touchmove="handleTouchMove">
		<!-- 抽屉菜单 -->
		<view class="drawer-container" :animation="animationData" :style="{ transform: 'translateX(' + drawerTranslateX + 'px)' }">
			<!-- 侧边栏内容 -->
			<side-menu @close="closeDrawer" :is-logged-in="isLoggedIn" @logout="handleLogout" />
		</view>
		
		<!-- 遮罩层 -->
		<!-- <view class="drawer-mask" v-if="maskVisible" @click="closeDrawer"></view> -->

		<!-- 主页面内容 -->
		<view class="main-content">
			<!-- 汉堡按钮 -->
			<view class="hamburger-menu" @click="openDrawer">
				<image src="/static/menu.svg" class="hamburger-icon" />
			</view>

			<!-- 相机按钮和提示文字 -->
			<view v-if="!recognitionResult" class="camera-section">
				<!-- 
					使用label关联隐藏的input，是自定义文件上传按钮的最佳实践。
					`accept="image/*"`: 指定接受任意图片类型。
					`capture`: 在移动端，该属性会优先调用摄像头。
				-->
				<label for="cameraInput" class="camera-button" :class="{ disappearing: isDisappearing }" @click="handleChooseImage('camera')">
					<image src="/static/camera.svg" class="button-icon" />
				</label>
				<p class="prompt-text" :class="{ disappearing: isDisappearing }">拍照开始识别</p>
			</view>

			<!-- 识别结果展示区域 -->
			<view v-if="recognitionResult" class="result-section">
				<view class="result-card">
					<view class="result-header">
						<text class="result-title">识别结果</text>
					</view>
					
					<!-- 图片预览, 增加点击全屏预览功能 -->
					<image v-if="imagePath" :src="imagePath" class="result-image" mode="aspectFit" @click="previewImage"></image>
					
					<!-- 识别结果列表 -->
					<view class="result-list">
						<view v-for="(item, index) in recognitionResult.results" :key="index" class="result-item">
							<view class="result-item-content">
								<text class="result-name-cn">{{ item.name }}</text>
								<text class="result-name-en">{{ item.englishName }}</text>
							</view>
						</view>
					</view>
					
					<!-- 操作按钮 -->
					<view class="action-buttons">
						<button class="btn btn-secondary" @click="resetRecognition">重新识别</button>
					</view>
				</view>
			</view>

			<!-- 上传图片按钮 -->
			<view v-if="!recognitionResult" class="upload-section">
				<label for="uploadInput" class="upload-button" @click="handleChooseImage('album')">
					<image src="/static/upload.svg" class="button-icon" />
				</label>
				<p class="upload-text">上传图片</p>
			</view>

			<!-- 剩余次数显示 -->
			<view v-if="!recognitionResult && isLoggedIn" class="remaining-uses-section">
				<text class="remaining-uses-text">剩余: {{ remainingUses }} 次</text>
			</view>

			<!-- #ifdef H5 -->
			<!-- 在uni-app中，uni.chooseImage会处理H5的文件输入，不再需要手动管理input元素 -->
			<!-- 保留空的注释占位，以便理解代码结构 -->
			<!-- #endif -->
		</view>
	</view>
</template>

<script>
import { recognize } from '@/utils/camera.js';
import SideMenu from '@/components/SideMenu.vue'; // 导入侧边栏组件

export default {
	components: {
		SideMenu
	},
	data() {
		return {
			isDisappearing: false,
			recognitionResult: null, // 识别结果
			imagePath: '', // 图片路径（用于预览）
			drawerWidth: 0, // 抽屉宽度
			isLoggedIn: false, // 新增：登录状态
			remainingUses: 0, // 新增：剩余使用次数
			// --- 滑动相关 ---
			touchStartX: 0,
			touchStartY: 0,
			isSwipeCandidate: false,
			sysInfo: {},
			// --- 自定义抽屉相关 ---
			animationData: {},
			drawerTranslateX: 0,
			isDragging: false,
			// maskVisible: false // 不再需要遮罩层
		};
	},
	onLoad() {
		// 动态计算抽屉宽度
		this.sysInfo = uni.getSystemInfoSync();
		this.drawerWidth = this.sysInfo.windowWidth * 0.8;
		this.drawerTranslateX = -this.drawerWidth; // 初始状态下抽屉在屏幕外
		this.updateUserInfo(); // 初始化时加载用户信息
	},
	onShow() {
		// 检查登录状态
		this.updateUserInfo();

		// 当用户从相机返回或取消时，我们需要重置按钮状态
		// 延迟一小段时间以确保界面已恢复
		setTimeout(() => {
			if (this.isDisappearing) {
				this.isDisappearing = false;
			}
		}, 300);
		
		// 监听用户信息更新事件
		uni.$on('updateUserInfo', this.updateUserInfo);
	},
	onHide() {
		// 页面隐藏时移除监听，避免内存泄漏
		uni.$off('updateUserInfo', this.updateUserInfo);
	},
	methods: {
		// --- 新增滑动相关方法 ---
		handleTouchStart(e) {
			const touch = e.touches[0];
			
			// 统一记录触摸起始点
			this.touchStartX = touch.clientX;
			this.touchStartY = touch.clientY;
			this.isDragging = true;
			
			// 根据抽屉当前状态判断意图
			// 如果抽屉是关闭的，并且触摸点在左侧区域，则意图是“打开”
			const isDrawerClosed = this.drawerTranslateX <= -this.drawerWidth;
			if (isDrawerClosed && touch.clientX < this.sysInfo.windowWidth * 0.4) {
				this.isSwipeCandidate = true; // 标记为“准备打开”
			} 
			// 如果抽屉是打开的，则意图是“关闭”
			else if (!isDrawerClosed) {
				this.isSwipeCandidate = false; // 标记为“准备关闭”
			}
			// 其他情况（如在屏幕右侧滑动）则不处理
			else {
				this.isDragging = false;
			}
			
			// 如果正在显示识别结果，则禁用所有滑动
			if (this.recognitionResult) {
				this.isDragging = false;
			}
		},
		handleTouchMove(e) {
			if (!this.isDragging) return;
		
			const touch = e.touches[0];
			const deltaX = touch.clientX - this.touchStartX;
		
			// 阻止页面滚动
			e.preventDefault();
		
			// 根据意图处理滑动
			if (this.isSwipeCandidate) { // 意图：打开抽屉
				// 只处理向右滑动
				if (deltaX > 0) {
					const newTranslateX = -this.drawerWidth + deltaX;
					this.drawerTranslateX = Math.min(newTranslateX, 0);
				}
			} else { // 意图：关闭抽屉
				// 只处理向左滑动
				if (deltaX < 0) {
					// drawerTranslateX初始为0（完全打开），所以加上负的deltaX
					const newTranslateX = 0 + deltaX;
					this.drawerTranslateX = Math.max(newTranslateX, -this.drawerWidth);
				}
			}
		},
		handleTouchEnd(e) {
			if (!this.isDragging) return;
		
			this.isDragging = false;
			
			const currentTranslateX = this.drawerTranslateX;
			const threshold = this.drawerWidth * 0.25; // 阈值
		
			if (this.isSwipeCandidate) { // 处理“打开”操作的结束
				// 如果滑动距离超过阈值，则完全打开
				if (currentTranslateX > -this.drawerWidth + threshold) {
					this.openDrawer();
				} else {
					this.closeDrawer();
				}
			} else { // 处理“关闭”操作的结束
				// 如果向左滑动距离超过阈值，则完全关闭
				if (currentTranslateX < -threshold) {
					this.closeDrawer();
				} else {
					this.openDrawer();
				}
			}
			
			// 重置状态
			this.isSwipeCandidate = false;
		},
		
		updateUserInfo() {
			const token = uni.getStorageSync('token');
			this.isLoggedIn = !!token;
			if (this.isLoggedIn) {
				const user = uni.getStorageSync('user');
				this.remainingUses = user ? user.remainingUses : 0;
			} else {
				this.remainingUses = 0;
			}
		},
		openDrawer() {
			// this.maskVisible = true;
			const animation = uni.createAnimation({
				duration: 250,
				timingFunction: 'ease-out',
			});
			animation.translateX(0).step();
			this.animationData = animation.export();
			this.drawerTranslateX = 0;
		},
		closeDrawer() {
			const animation = uni.createAnimation({
				duration: 250,
				timingFunction: 'ease-in',
			});
			animation.translateX(-this.drawerWidth).step();
			this.animationData = animation.export();
			this.drawerTranslateX = -this.drawerWidth;
			
			// 动画结束后隐藏遮罩层
			// setTimeout(() => {
			// 	this.maskVisible = false;
			// }, 250);
		},
		handleLogout() {
			this.isLoggedIn = false;
		},
		/**
		 * 统一处理图片选择（拍照或从相册选择）
		 * @param {String} type - 'camera' 或 'album'
		 */
		handleChooseImage(type) {
			
			// 1. 动画
			this.isDisappearing = true;

			// 2. 调用 uni-app API
			uni.chooseImage({
				count: 1, // 最多选择一张
				sourceType: [type], // 'camera' 或 'album'
				sizeType: ['compressed'], // 压缩图
				success: (res) => {
					const tempFilePath = res.tempFilePaths[0];
					const tempFile = res.tempFiles[0];
					
					// 在H5平台，uni.chooseImage返回的tempFilePath是blob URL，可直接用于预览
					this.imagePath = tempFilePath;
					
					// 执行上传和识别
					this.uploadAndRecognize(tempFilePath, tempFile);
				},
				fail: (err) => {
					console.error('chooseImage 失败:', err);
					this.isDisappearing = false;
					// 用户取消时，不同平台错误信息不同，统一提示
					if (err.errMsg.includes('cancel')) {
						uni.showToast({ title: '操作已取消', icon: 'none' });
					} else {
						uni.showToast({ title: '选择图片失败', icon: 'none' });
					}
				}
			});
		},

		/**
		 * 上传图片并进行识别
		 * @param {String} filePath - 图片临时路径
		 * @param {Object} file - 文件对象（包含size等信息）
		 */
		async uploadAndRecognize(filePath, file) {
			try {
				// 文件校验（可选，但推荐）
				const validation = this.validateImage(file);
				if (!validation.ok) {
					uni.showToast({ title: validation.message, icon: 'none', duration: 3000 });
					this.resetRecognition(); // 校验失败，重置状态
					return;
				}

				console.log('开始上传图片:', filePath);
				
				// 统一调用封装的识别接口
				// 在非H5平台，第二个参数file可能是undefined，recognize方法需要能处理这种情况
				const result = await recognize(filePath, file);
				
				console.log('识别成功:', result);

				// 触发全局事件，更新侧边栏的用户信息
				uni.$emit('updateUserInfo');
				
				// 保存识别结果
				this.recognitionResult = result.data;
				
				// 显示成功提示
				uni.showToast({
					title: '识别成功',
					icon: 'success',
					duration: 2000
				});
				
			} catch (error) {
				console.error('识别失败:', error);
				// 错误提示已在request.js中处理
				// 恢复按钮状态
				this.resetRecognition();
			}
		},

		/**
		 * 客户端图片校验
		 * @param {Object} file - uni.chooseImage返回的文件对象
		 */
		validateImage(file) {
			const maxSize = 10 * 1024 * 1024; // 10MB
			const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];

			if (!file || !file.size) {
				// 在非H5平台，file.size可能不存在，可以跳过大小检查
				console.warn('文件大小信息不可用，跳过大小检查。');
				return { ok: true };
			}

			if (file.size > maxSize) {
				return { ok: false, message: '图片过大，请选择小于10MB的图片' };
			}
			
			// file.type 在非H5平台也可能不存在
			if (file.type && !allowedTypes.includes(file.type)) {
				return { ok: false, message: '请选择jpg或png格式的图片' };
			}

			return { ok: true };
		},

		/**
		 * 全屏预览图片
		 */
		previewImage() {
			if (!this.imagePath) return;
			uni.previewImage({
				urls: [this.imagePath],
				current: this.imagePath
			});
		},

		/**
		 * 重置识别状态，返回拍照界面
		 */
		resetRecognition() {
			this.recognitionResult = null;
			this.imagePath = '';
			this.isDisappearing = false;
		}
	}
};
</script>

<style scoped>
/* --- 自定义抽屉样式 --- */
.drawer-container {
	position: fixed;
	top: 0;
	left: 0;
	width: 80vw; /* 与js中的drawerWidth保持一致 */
	height: 100%;
	background-color: #ffffff;
	z-index: 1001;
	will-change: transform;
}

.drawer-mask {
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
	background-color: rgba(0, 0, 0, 0.4);
	z-index: 1000;
}

.main-content {
	width: 100%;
	height: 100%;
	display: flex;
	flex-direction: column;
	justify-content: center;
	align-items: center;
}

/* --- 汉堡菜单 --- */
.hamburger-menu {
	position: fixed;
	top: 60px; /* 增加顶部距离以适配全面屏 */
	left: 20px;
	width: 44px;
	height: 44px;
	display: flex;
	justify-content: center;
	align-items: center;
	background-color: rgba(255, 255, 255, 0.8);
	border-radius: 50%;
	box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
	cursor: pointer;
	z-index: 1000;
	transition: background-color 0.2s;
}

.hamburger-menu:active {
	background-color: #f0f0f0;
}

.hamburger-icon {
	width: 24px;
	height: 24px;
}

/* --- 全局重置与基础样式 --- */
.container {
	margin: 0;
	padding: 0;
	width: 100vw;
	height: 100vh;
	overflow: hidden; /* 禁止滚动 */
	background-color: #eaf3e8; /* 护眼豆沙绿 */
	-webkit-tap-highlight-color: transparent; /* 移除移动端点击高亮 */
}

/* --- 核心容器：用于垂直和水平居中 --- */
.container {
	display: flex;
	flex-direction: column; /* 调整为垂直布局 */
	justify-content: center;
	align-items: center;
}

/* --- 相机区域 --- */
.camera-section {
	display: flex;
	flex-direction: column;
	justify-content: center;
	align-items: center;
}

/* --- 隐藏原生的文件输入框 --- */
.hidden-input {
	position: absolute;
	width: 1px;
	height: 1px;
	margin: 0;
	padding: 0;
	border: 0;
	clip: rect(0 0 0 0);
	clip-path: inset(50%);
	overflow: hidden;
	opacity: 0;
}

/* --- 自定义按钮样式 --- */
.camera-button {
	/* 1. 响应式尺寸：直径为屏幕宽度的40%，在320px-428px范围内视觉占比合理 */
	width: 40vw;
	height: 40vw;
	max-width: 180px; /* 在较大屏幕上限制最大尺寸 */
	max-height: 180px;

	/* 2. 视觉设计：圆形、背景色、阴影，营造可点击感 */
	border-radius: 50%;
	background-color: #ffffff;
	box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);

	/* 3. 内部图标居中 */
	display: flex;
	justify-content: center;
	align-items: center;
	cursor: pointer;

	/* 4. 动效过渡：为transform和background-color属性添加0.25秒的缓动动画 */
	transition: transform 0.25s ease-out, background-color 0.25s ease-out, opacity 0.3s ease-out;
}

/* --- 按钮下方的提示文字 --- */
.prompt-text {
	margin-top: 24px;
	font-size: 16px;
	color: #555;
	font-weight: bold; /* 加粗字体 */
	font-family: 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
	transition: opacity 0.3s ease-out;
}

/* --- 上传图片区域 --- */
.upload-section {
	position: fixed;
	bottom: 8%;
	right: 10%;
	display: flex;
	flex-direction: column;
	justify-content: center;
	align-items: center;
	z-index: 100;
}

/* --- 上传按钮样式 --- */
.upload-button {
	/* 响应式尺寸，比拍照按钮稍小 */
	width: 20vw;
	height: 20vw;
	max-width: 80px;
	max-height: 80px;
	min-width: 60px;
	min-height: 60px;

	/* 视觉设计 */
	border-radius: 50%;
	background-color: #ffffff;
	box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);

	/* 内部图标居中 */
	display: flex;
	justify-content: center;
	align-items: center;
	cursor: pointer;

	/* 动效过渡 */
	transition: transform 0.25s ease-out, background-color 0.25s ease-out, box-shadow 0.25s ease-out;
}

.upload-button .button-icon {
	width: 50%;
	height: 50%;
}

/* --- 上传按钮下方的提示文字 --- */
.upload-text {
	margin-top: 8px;
	font-size: 12px;
	color: #555;
	font-weight: bold;
	font-family: 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
	text-align: center;
	white-space: nowrap;
}

/* --- 剩余次数显示区域 --- */
.remaining-uses-section {
	position: fixed;
	bottom: 12%;
	left: 10%;
	display: flex;
	flex-direction: column;
	justify-content: center;
	align-items: center;
	z-index: 100;
	background-color: rgba(255, 255, 255, 0.8);
	padding: 10px 15px;
	border-radius: 15px;
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.remaining-uses-text {
	font-size: 14px;
	color: #333;
	font-weight: bold;
}

/* --- 按钮图标样式 --- */
.camera-button .button-icon {
	width: 50%; /* 图标大小为按钮的50% */
	height: 50%;
}

/* --- 交互动效：点击反馈 --- */
.camera-button:active {
	transform: scale(0.95); /* 按下时缩小到95% */
	background-color: #e9e9e9; /* 按下时颜色加深 */
}

.camera-button:active .button-icon {
	/* App端SVG作为图片时，fill属性无效，可以调整透明度来模拟颜色加深 */
	opacity: 0.7;
}

/* --- 交互动效：调用过渡动画 --- */
.camera-button.disappearing,
.prompt-text.disappearing {
	transform: scale(0); /* 缩放至消失 */
	opacity: 0;
}

/* --- 识别结果区域 --- */
.result-section {
	width: 100%;
	height: 100%;
	overflow-y: auto;
	padding: 10vh 20px 20px; /* 顶部内边距调整为10vh，使卡片下移 */
	box-sizing: border-box;
	display: flex;
	justify-content: center;
	align-items: flex-start;
}

.result-card {
	width: 100%;
	max-width: 500px;
	background-color: #ffffff;
	border-radius: 16px;
	box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
	overflow: hidden;
	animation: slideIn 0.3s ease-out;
}

@keyframes slideIn {
	from {
		opacity: 0;
		transform: translateY(20px);
	}
	to {
		opacity: 1;
		transform: translateY(0);
	}
}

.result-header {
	padding: 40px 20px; /* 增加垂直内边距，使标题下移 */
	background: linear-gradient(135deg, #6a82fb 0%, #fc5c7d 100%); /* 美化背景渐变 */
	text-align: center;
	position: relative;
	overflow: hidden;
}

.result-header::before {
	content: '';
	position: absolute;
	top: -50px;
	left: -50px;
	width: 150px;
	height: 150px;
	background-color: rgba(255, 255, 255, 0.1);
	border-radius: 50%;
}

.result-title {
	font-size: 22px; /* 稍微增大字体 */
	font-weight: bold;
	color: #ffffff;
	position: relative; /* 确保标题在伪元素之上 */
	z-index: 1;
}

.result-image {
	width: 100%;
	/* 增大图片预览的最大高度，使其在屏幕中更突出 */
	max-height: 48vh; /* 扩大20% (40vh * 1.2) */
	object-fit: contain;
	background-color: #f0f2f5;
	/* 为图片增加点击手势，提升交互性 */
	cursor: pointer;
	transition: transform 0.3s ease;
}

.result-image:active {
	transform: scale(0.98); /* 点击时轻微缩小，提供反馈 */
}

.result-list {
	padding: 20px;
	/* 启用flex布局，为居中卡片做准备 */
	display: flex;
	flex-direction: column;
	align-items: center; /* 子项水平居中 */
	gap: 16px; /* 设置卡片之间的间距 */
}

.result-item {
	width: 90%; /* 卡片宽度 */
	padding: 20px;
	margin-bottom: 0; /* 移除旧的margin */
	background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); /* 使用渐变背景 */
	border-radius: 16px; /* 增大圆角 */
	border-left: none; /* 移除旧的左边框 */
	box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1); /* 调整阴影使其更柔和 */
	transition: transform 0.2s ease-out, box-shadow 0.2s ease-out;
	text-align: center; /* 文字居中 */
}

.result-item:hover {
	transform: translateY(-5px) scale(1.02); /* 悬浮时上移并轻微放大 */
	box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);
}

.result-item:last-child {
	margin-bottom: 0;
}

.result-item-content {
	display: flex;
	flex-direction: column;
	gap: 8px;
	align-items: center; /* 确保内容在卡片内也是居中的 */
}

.result-name-cn {
	font-size: 20px; /* 增大主标题字号 */
	font-weight: bold;
	color: #333;
}

.result-name-en {
	font-size: 14px;
	color: #555; /* 调整副标题颜色 */
	font-style: italic;
}

.action-buttons {
	padding: 20px;
	display: flex;
	justify-content: center;
	gap: 12px;
	border-top: 1px solid #e0e0e0;
}

.btn {
	padding: 12px 32px;
	border-radius: 24px;
	font-size: 16px;
	font-weight: bold;
	border: none;
	cursor: pointer;
	transition: all 0.2s ease-out;
}

.btn-secondary {
	background-color: #667eea;
	color: #ffffff;
}

.btn-secondary:hover {
	background-color: #5568d3;
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-secondary:active {
	transform: translateY(0);
}
</style>
