<template>
	<view class="auth-container">
		<view class="back-btn" @click="goBack">
			<uni-icons type="back" size="24" color="#333"></uni-icons>
		</view>
		<view class="auth-box">
			<view class="header">
				<text>欢迎回来</text>
				<text class="sub-header">直接登录，无需注册。</text>
			</view>

			<view class="form-group">
				<input class="input-item" type="number" v-model="form.phoneNumber" placeholder="请输入手机号" />
				<view class="verification-code-group">
					<input class="input-item verification-code-input" type="number" v-model="form.verificationCode" placeholder="请输入验证码" />
					<button class="get-code-btn" @click="handleSendCode" :disabled="isCountingDown">{{ countdownText }}</button>
				</view>
				<button class="submit-btn" @click="handleLogin">登 录</button>
			</view>
			
			<!-- <view class="switch-auth">
				<text @click="navigateToRegister">没有账号？立即注册</text>
			</view> -->
		</view>
	</view>
</template>

<script>
import { sendLoginSmsCode, loginBySms } from '@/api/auth.js';

export default {
	data() {
		return {
			form: {
				phoneNumber: '',
				verificationCode: ''
			},
			isCountingDown: false,
			countdown: 60,
			countdownText: '获取验证码'
		};
	},
	methods: {
		goBack() {
			uni.reLaunch({
				url: '/pages/camera/index'
			});
		},
		async handleSendCode() {
			if (!this.form.phoneNumber) {
				uni.showToast({ title: '请输入手机号', icon: 'none' });
				return;
			}
			
			uni.showModal({
				title: '确认手机号',
				content: `验证码将发送到手机：${this.form.phoneNumber}`,
				success: async (res) => {
					if (res.confirm) {
						this.isCountingDown = true;
						this.startCountdown();
						uni.showLoading({ title: '发送中...' });
						try {
							await sendLoginSmsCode({ phoneNumber: this.form.phoneNumber });
							uni.hideLoading();
							uni.showToast({ title: '验证码已发送', icon: 'success' });
						} catch (error) {
							uni.hideLoading();
							this.resetCountdown();
							uni.showToast({
								title: error.message || '发送失败，请稍后再试',
								icon: 'none'
							});
						}
					}
				}
			});
		},
		async handleLogin() {
			if (!this.form.phoneNumber || !this.form.verificationCode) {
				uni.showToast({ title: '手机号和验证码不能为空', icon: 'none' });
				return;
			}
			uni.showLoading({ title: '登录中...' });
			try {
				const res = await loginBySms(this.form);
				uni.hideLoading();
				uni.setStorageSync('token', res.token);
				uni.setStorageSync('userInfo', res.user);
				if (res.remainingUses !== undefined) {
				    uni.setStorageSync('remainingUses', res.remainingUses);
				}
				uni.showToast({ title: '登录成功', icon: 'success' });
				setTimeout(() => {
					uni.reLaunch({
						url: '/pages/camera/index'
					});
				}, 1500);
			} catch (error) {
				uni.hideLoading();
				uni.showToast({
					title: error.message || '登录失败，请稍后再试',
					icon: 'none'
				});
			}
		},
		startCountdown() {
			this.countdownText = `${this.countdown}s 后重试`;
			const timer = setInterval(() => {
				this.countdown--;
				if (this.countdown <= 0) {
					clearInterval(timer);
					this.resetCountdown();
				} else {
					this.countdownText = `${this.countdown}s 后重试`;
				}
			}, 1000);
		},
		resetCountdown() {
			this.isCountingDown = false;
			this.countdown = 60;
			this.countdownText = '获取验证码';
		},
		navigateToRegister() {
			uni.navigateTo({
				url: '/pages/auth/register_mobile'
			});
		}
	}
};
</script>

<style scoped>
.auth-container {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 100vh;
	background: linear-gradient(to top, #f3e7e9 0%, #e3eeff 99%, #e3eeff 100%);
}

.back-btn {
	position: absolute;
	top: 40px;
	left: 20px;
	z-index: 99;
	padding: 10px;
}

.auth-box {
	width: 80%;
	max-width: 400px;
	padding: 40px 30px;
	background-color: rgba(255, 255, 255, 0.8);
	border-radius: 20px;
	box-shadow: 0 10px 40px rgba(0, 0, 0, 0.08);
	text-align: center;
	backdrop-filter: blur(10px);
}

.header {
	font-size: 28px;
	font-weight: 600;
	color: #333;
	margin-bottom: 40px;
}

.sub-header {
	font-size: 14px;
	color: #999;
	margin-top: 10px;
	display: block;
}

.form-group {
	width: 100%;
}

.input-item {
	width: 100%;
	height: 50px;
	padding: 0 10px;
	margin-bottom: 25px;
	border: none;
	border-bottom: 1px solid #ddd;
	background-color: transparent;
	font-size: 16px;
	box-sizing: border-box;
	transition: border-color 0.3s;
}

.input-item:focus {
	outline: none;
	border-color: #8e9eef;
}

.verification-code-group {
	display: flex;
	align-items: center;
	width: 100%;
	margin-bottom: 25px;
	border-bottom: 1px solid #ddd;
}

.verification-code-input {
	flex: 1;
	margin-right: 10px;
	margin-bottom: 0;
	border: none; /* Remove individual border */
}
.verification-code-input:focus {
	border-color: transparent;
}

.get-code-btn {
	height: 40px;
	line-height: 40px;
	padding: 0 15px;
	background: transparent;
	color: #8e9eef;
	border: none;
	border-radius: 8px;
	font-size: 14px;
	white-space: nowrap;
	transition: background-color 0.3s;
}

.get-code-btn:active {
	background-color: rgba(142, 158, 239, 0.1);
}

.get-code-btn[disabled] {
	background-color: transparent;
	color: #aaa;
}

.submit-btn {
	width: 100%;
	height: 50px;
	line-height: 50px;
	margin-top: 15px;
	background: linear-gradient(to right, #8e9eef 0%, #c1c4f5 100%);
	color: white;
	font-size: 18px;
	border-radius: 25px;
	border: none;
	box-shadow: 0 5px 15px rgba(142, 158, 239, 0.4);
	transition: transform 0.2s;
}

.submit-btn:active {
	transform: scale(0.98);
}

.switch-auth {
	margin-top: 30px;
	font-size: 14px;
	color: #8e9eef;
	cursor: pointer;
}
</style>
