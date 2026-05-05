<template>
	<view class="auth-container">
		<view class="auth-box">
			<view class="header">
				<text>{{ isLoginView ? '欢迎回来' : '创建新账户' }}</text>
			</view>

			<!-- 登录表单 -->
			<view v-if="isLoginView" class="form-group">
				<input class="input-item" type="text" v-model="loginForm.loginIdentifier" placeholder="请输入用户名/手机号" />
				<input class="input-item" type="password" v-model="loginForm.password" placeholder="请输入密码" />
				<button class="submit-btn" @click="handleLogin">登 录</button>
			</view>

			<!-- 注册表单 -->
			<view v-else class="form-group">
				<input class="input-item" type="text" v-model="registerForm.username" placeholder="请输入用户名" />
				<input class="input-item" type="password" v-model="registerForm.password" placeholder="请输入密码" />
				<input class="input-item" type="password" v-model="registerForm.confirmPassword" placeholder="请确认密码" />
				<button class="submit-btn" @click="handleRegister">注 册</button>
			</view>

			<view class="switch-auth">
				<text @click="toggleView">{{ isLoginView ? '没有账号？立即注册' : '已有账号？前往登录' }}</text>
			</view>
		</view>
	</view>
</template>

<script>
import { login, register } from '@/api/auth.js';

export default {
	data() {
		return {
			isLoginView: true,
			loginForm: {
				loginIdentifier: '',
				password: ''
			},
			registerForm: {
				username: '',
				password: '',
				confirmPassword: ''
			}
		};
	},
	methods: {
		toggleView() {
			this.isLoginView = !this.isLoginView;
		},
		async handleLogin() {
			if (!this.loginForm.loginIdentifier || !this.loginForm.password) {
				uni.showToast({ title: '请输入用户名和密码', icon: 'none' });
				return;
			}
			uni.showLoading({ title: '登录中...' });
			try {
				const res = await login(this.loginForm);
				uni.hideLoading();
				uni.setStorageSync('token', res.token);
				uni.setStorageSync('userInfo', res.user);
				if (res.remainingUses !== undefined) {
				    uni.setStorageSync('remainingUses', res.remainingUses);
				}
				uni.showToast({ title: '登录成功', icon: 'success' });
				// 登录成功后返回上一页
				setTimeout(() => {
					uni.navigateBack();
				}, 1500);
			} catch (error) {
				uni.hideLoading();
				uni.showToast({
					title: error.message || '登录失败，请稍后再试',
					icon: 'none'
				});
			}
		},
		async handleRegister() {
			if (!this.registerForm.username || !this.registerForm.password) {
				uni.showToast({ title: '用户名和密码不能为空', icon: 'none' });
				return;
			}
			if (this.registerForm.password !== this.registerForm.confirmPassword) {
				uni.showToast({ title: '两次输入的密码不一致', icon: 'none' });
				return;
			}
			uni.showLoading({ title: '注册中...' });
			try {
				await register({
					username: this.registerForm.username,
					password: this.registerForm.password
				});
				uni.hideLoading();
				uni.showToast({ title: '注册成功，请登录', icon: 'success' });
				// 注册成功后切换到登录视图
				this.isLoginView = true;
			} catch (error) {
				uni.hideLoading();
				uni.showToast({
					title: error.message || '注册失败，请稍后再试',
					icon: 'none'
				});
			}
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
	background: linear-gradient(120deg, #a1c4fd 0%, #c2e9fb 100%);
}

.auth-box {
	width: 85%;
	max-width: 400px;
	padding: 40px 30px;
	background-color: #ffffff;
	border-radius: 12px;
	box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
	text-align: center;
}

.header {
	font-size: 24px;
	font-weight: bold;
	color: #333;
	margin-bottom: 30px;
}

.form-group {
	width: 100%;
}

.input-item {
	width: 100%;
	height: 50px;
	padding: 0 15px;
	margin-bottom: 20px;
	border: 1px solid #ddd;
	border-radius: 8px;
	font-size: 16px;
	box-sizing: border-box;
	transition: border-color 0.3s;
}

.input-item:focus {
	border-color: #409eff;
	outline: none;
}

.submit-btn {
	width: 100%;
	height: 50px;
	line-height: 50px;
	margin-top: 10px;
	background: #409eff;
	color: white;
	font-size: 18px;
	border: none;
	border-radius: 8px;
	cursor: pointer;
	transition: background-color 0.3s;
}

.submit-btn:active {
	background-color: #337ecc;
}

.switch-auth {
	margin-top: 25px;
	font-size: 14px;
	color: #409eff;
	cursor: pointer;
}
</style>
