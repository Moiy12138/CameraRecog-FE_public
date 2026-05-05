import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/config/api.config';

/**
 * 用户登录
 * @param {Object} data - 登录数据
 * @param {String} data.loginIdentifier - 用户名或手机号
 * @param {String} data.password - 密码
 * @returns {Promise}
 */
export function login(data) {
  return request({
    url: API_ENDPOINTS.LOGIN,
    method: 'POST',
    data
  }).then(res => {
    // 登录成功后，从响应体中提取 token 和用户信息
    if (res && res.token && res.user) {
      // 存储 Token
      uni.setStorageSync('token', res.token);
      
      // 存储用户信息，包括用户名和剩余次数
      uni.setStorageSync('user', {
        username: res.user.username,
        remainingUses: res.user.remainingUses 
      });
    }
    return res; // 返回完整的响应数据，以便页面可以进行后续处理
  });
}

/**
 * 用户注册
 * @param {Object} data - 注册数据
 * @param {String} data.username - 用户名
 * @param {String} data.password - 密码
 * @returns {Promise}
 */
export function register(data) {
  return request({
    url: API_ENDPOINTS.REGISTER,
    method: 'POST',
    data
  });
}

/**
 * 发送注册短信验证码
 * @param {Object} data - 请求数据
 * @param {String} data.phoneNumber - 手机号
 * @returns {Promise}
 */
export function sendRegistrationSmsCode(data) {
  return request({
    url: API_ENDPOINTS.SEND_REGISTRATION_SMS_CODE,
    method: 'POST',
    data
  });
}

/**
 * 发送登录短信验证码
 * @param {Object} data - 请求数据
 * @param {String} data.phoneNumber - 手机号
 * @returns {Promise}
 */
export function sendLoginSmsCode(data) {
  return request({
    url: API_ENDPOINTS.SEND_LOGIN_SMS_CODE,
    method: 'POST',
    data
  });
}

/**
 * 使用手机号和验证码注册
 * @param {Object} data - 注册数据
 * @param {String} data.phoneNumber - 手机号
 * @param {String} data.verificationCode - 验证码
 * @returns {Promise}
 */
export function registerByMobile(data) {
  return request({
    url: API_ENDPOINTS.REGISTER_MOBILE,
    method: 'POST',
    data
  });
}

/**
 * 使用手机号和验证码登录
 * @param {Object} data - 登录数据
 * @param {String} data.phoneNumber - 手机号
 * @param {String} data.verificationCode - 验证码
 * @returns {Promise}
 */
export function loginBySms(data) {
  return request({
    url: API_ENDPOINTS.LOGIN_SMS,
    method: 'POST',
    data
  }).then(res => {
    // 登录成功后，从响应体中提取 token 和用户信息
    if (res && res.token && res.user) {
      // 存储 Token
      uni.setStorageSync('token', res.token);
      
      // 存储用户信息，包括用户名和剩余次数
      uni.setStorageSync('user', {
        username: res.user.username,
        remainingUses: res.user.remainingUses 
      });
    }
    return res; // 返回完整的响应数据，以便页面可以进行后续处理
  });
}
