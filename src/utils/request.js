/**
 * 网络请求封装
 * 基于 uni.request 和 uni.uploadFile 封装
 */

import { BASE_URL, TIMEOUT } from '@/config/api.config.js';

/**
 * 错误码对照表
 */
const ERROR_MESSAGES = {
  0: '识别成功',
  40001: '上传的文件过大，请上传小于10MB的图片',
  40002: '文件类型不支持，请上传 jpg 或 png 格式的图片',
  40003: '未包含图片文件，请检查参数名是否为 "image"',
  40301: '识别次数已用完', // 新增403错误
  50001: '图像识别服务暂时不可用，请稍后再试'
};

/**
 * 处理API错误响应
 * @param {Number} code - 错误码
 * @param {String} message - 错误消息
 * @returns {String} 友好的错误提示
 */
function handleErrorMessage(code, message) {
  return ERROR_MESSAGES[code] || message || '请求失败，请稍后再试';
}

/**
 * 通用请求函数
 * @param {Object} options - uni.request 的配置项
 * @returns {Promise}
 */
export function request(options) {
  return new Promise((resolve, reject) => {
    const { url, method = 'GET', data = {}, header = {} } = options;

    // 统一注入Token
    const token = uni.getStorageSync('token');
    if (token) {
      header['Authorization'] = 'Bearer ' + token;
    }

    uni.request({
      url: BASE_URL + url,
      method,
      data,
      header,
      timeout: TIMEOUT,
      success: res => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          const error = new Error((res.data && res.data.message) || `请求失败`);
          error.response = res.data;
          reject(error);
        }
      },
      fail: err => {
        reject(new Error(err.errMsg || '网络错误'));
      }
    });
  });
}

/**
 * 上传文件（图片识别）
 * @param {Object} options - 配置选项
 * @param {String} options.url - 接口地址（相对路径）
 * @param {String} options.filePath - 文件临时路径
 * @param {String} options.name - 文件对应的 key（默认：image）
 * @param {Object} options.formData - 额外的表单数据
 * @param {File} options.file - H5环境下的File对象（可选）
 * @returns {Promise}
 */
export function uploadFile(options) {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync('token');
    if (!token) {
      uni.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return reject(new Error('请先登录'));
    }
    
    const {
      url,
      filePath,
      name = 'image',
      formData = {},
      file = null
    } = options;

    console.log('文件临时存放路径:', filePath);

    // 显示加载提示
    uni.showLoading({
      title: '识别中...',
      mask: true
    });
    console.log("file=",file);
    // #ifdef H5
    // H5环境下使用XMLHttpRequest直接上传File对象
    if (file) {
      const xhr = new XMLHttpRequest();
      const formDataObj = new FormData();
      formDataObj.append(name, file);
      
      // 添加额外的表单数据
      Object.keys(formData).forEach(key => {
        formDataObj.append(key, formData[key]);
      });

      xhr.open('POST', BASE_URL + url, true);

      // 添加认证 Token
      if (token) {
        xhr.setRequestHeader('Authorization', 'Bearer ' + token);
      }
      
      xhr.onload = function() {
        uni.hideLoading();
        
        if (xhr.status === 200) {
          try {
            const data = JSON.parse(xhr.responseText);
            
            console.log('服务器成功响应:', data); // 打印完整的服务器响应

            if (data.code === 0) {
              resolve(data);
            } else {
              const errorMsg = handleErrorMessage(data.code, data.message);
              uni.showToast({
                title: errorMsg,
                icon: 'none',
                duration: 3000
              });
              reject(new Error(errorMsg));
            }
          } catch (error) {
            console.error('解析响应数据失败:', error);
            uni.showToast({
              title: '数据解析失败',
              icon: 'none'
            });
            reject(error);
          }
        } else {
          const errorMsg = '上传失败，请检查网络连接';
          uni.showToast({
            title: errorMsg,
            icon: 'none'
          });
          reject(new Error(errorMsg));
        }
      };
      
      xhr.onerror = function() {
        uni.hideLoading();
        const errorMsg = '网络请求失败，请检查网络连接';
        uni.showToast({
          title: errorMsg,
          icon: 'none'
        });
        reject(new Error(errorMsg));
      };
      
      xhr.ontimeout = function() {
        uni.hideLoading();
        const errorMsg = '请求超时，请稍后再试';
        uni.showToast({
          title: errorMsg,
          icon: 'none'
        });
        reject(new Error(errorMsg));
      };
      
      xhr.timeout = TIMEOUT;
      xhr.send(formDataObj);
      return;
    }
    // #endif

    // 非H5环境或没有file对象时，使用uni.uploadFile
    // 非H5环境或没有file对象时，使用uni.uploadFile
    const header = {};
    if (token) {
      header['Authorization'] = 'Bearer ' + token;
    }
    uni.uploadFile({
      url: BASE_URL + url,
      filePath: filePath, // 修复：添加缺失的 filePath 参数
      name,
      formData,
      header,
      timeout: TIMEOUT,
      success: (res) => {
        uni.hideLoading();
        
        try {
          // 解析响应数据
          const data = JSON.parse(res.data);
          
          console.log('服务器成功响应:', data); // 打印完整的服务器响应

          if (data.code === 0) {
            // 成功
            resolve(data);
          } else {
            // 业务错误
            const errorMsg = handleErrorMessage(data.code, data.message);
            const error = new Error(errorMsg);
            error.response = data;
            uni.showToast({
              title: errorMsg,
              icon: 'none',
              duration: 3000
            });
            reject(error);
          }
        } catch (error) {
          console.error('解析响应数据失败:', error);
          uni.showToast({
            title: '数据解析失败',
            icon: 'none'
          });
          reject(error);
        }
      },
      fail: (error) => {
        uni.hideLoading();
        console.error('上传失败:', error);
        
        let errorMsg = '网络请求失败，请检查网络连接';
        
        // 根据不同的错误类型提供友好提示
        if (error.errMsg) {
          if (error.errMsg.includes('timeout')) {
            errorMsg = '请求超时，请稍后再试';
          } else if (error.errMsg.includes('fail')) {
            errorMsg = '上传失败，请检查网络连接';
          }
        }
        
        uni.showToast({
          title: errorMsg,
          icon: 'none',
          duration: 3000
        });
        
        reject(error);
      }
    });
  });
}

