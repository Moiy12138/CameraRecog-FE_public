/**
 * API配置文件
 * 统一管理所有的API地址和配置
 */

// 根据环境选择不同的服务器地址
const BASE_URL = process.env.NODE_ENV === 'development' 
  ? 'http://YOUR_DEV_SERVER_IP:3000'  // 开发环境使用服务器（开源时请替换此处的IP）
  : 'http://YOUR_PROD_SERVER_IP:3000'; // 生产环境使用服务器（开源时请替换此处的IP）

// 本地测试地址
// const BASE_URL = "http://127.0.0.1:3000";

// API版本
const API_VERSION = 'v1';

// 超时时间（毫秒）
const TIMEOUT = 30000;

// API端点
const API_ENDPOINTS = {
  // 认证接口
  LOGIN: `/api/${API_VERSION}/auth/login`,
  REGISTER: `/api/${API_VERSION}/auth/register`,
  SEND_REGISTRATION_SMS_CODE: `/api/${API_VERSION}/auth/sms/send-registration-code`,
  SEND_LOGIN_SMS_CODE: `/api/${API_VERSION}/auth/sms/send-login-code`,
  REGISTER_MOBILE: `/api/${API_VERSION}/auth/register/mobile`,
  LOGIN_SMS: `/api/${API_VERSION}/auth/login/sms`,

  // 图像识别接口
  IMAGE_RECOGNIZE: `/api/${API_VERSION}/image/recognize`,
  
  // 服务器状态检测
  SERVER_STATUS: '/'
};

export {
  BASE_URL,
  API_VERSION,
  TIMEOUT,
  API_ENDPOINTS
};
