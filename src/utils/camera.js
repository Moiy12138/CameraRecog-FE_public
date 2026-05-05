// 相机与图片选择通用封装，仅暴露接口，不暴露实现细节
// 注意：条件编译指令会在对应平台生效

import { recognizeImage } from '@/api/image.js';

/**
 * 触发 H5 的 input 元素点击（需在用户手势内同步调用）
 * @param {HTMLInputElement} inputEl
 */
export function triggerH5Input(inputEl) {
  // #ifdef H5
  const el = inputEl && inputEl.$el ? inputEl.$el : inputEl;
  if (!el) {
    console.warn('triggerH5Input: input element is missing');
    return;
  }

  if (typeof el.click === 'function') {
    el.click();
    return;
  }

  // 某些浏览器会禁止对display:none的input直接调用click，这里退化为手动派发事件
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    view: window
  });
  el.dispatchEvent(event);
  // #endif
}

/**
 * 通过系统相机拍摄（App/各小程序）
 * @returns {Promise<{ tempFilePath: string }>} 返回临时路径
 */
export function chooseImageFromCamera() {
  return new Promise((resolve, reject) => {
    // #ifdef APP-PLUS || MP-WEIXIN || MP-ALIPAY
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['camera'],
      success: (res) => {
        resolve({ tempFilePath: res.tempFilePaths[0] });
      },
      fail: reject,
    });
    // #endif

    // #ifdef H5
    // H5 下不在此处选择，需通过 input 选择。
    reject(new Error('H5 should use input element for camera capture'));
    // #endif
  });
}

/**
 * 从相册选择（App/各小程序）
 * @returns {Promise<{ tempFilePath: string }>} 返回临时路径
 */
export function chooseImageFromAlbum() {
  return new Promise((resolve, reject) => {
    // #ifdef APP-PLUS || MP-WEIXIN || MP-ALIPAY
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album'],
      success: (res) => {
        resolve({ tempFilePath: res.tempFilePaths[0] });
      },
      fail: reject,
    });
    // #endif

    // #ifdef H5
    // H5 下不在此处选择，需通过 input 选择。
    reject(new Error('H5 should use input element for album pick'));
    // #endif
  });
}

/**
 * 校验图片文件
 * @param {File} file
 * @param {{maxSize?: number, allowedTypes?: string[]}} [options]
 */
export function validateImageFile(file, options = {}) {
  const { maxSize = 10 * 1024 * 1024, allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'] } = options;
  if (!file) return { ok: false, reason: 'NO_FILE' };
  if (file.size > maxSize) return { ok: false, reason: 'TOO_LARGE' };
  if (!allowedTypes.includes(file.type)) return { ok: false, reason: 'BAD_TYPE' };
  return { ok: true };
}

/**
 * 生成本地预览 URL（H5）
 * @param {File} file
 * @returns {string}
 */
export function createPreviewURL(file) {
  // #ifdef H5
  return URL.createObjectURL(file);
  // #endif
  // 其他平台不需要
  return '';
}

/**
 * 封装识别请求
 * @param {string} filePath
 * @param {File|null} file
 */
export async function recognize(filePath, file = null) {
  const response = await recognizeImage(filePath, file);
  
  // 识别成功后，检查响应中是否包含 remainingUses
  if (response && response.data && typeof response.data.remainingUses === 'number') {
    // 更新本地存储的剩余次数
    const user = uni.getStorageSync('user') || {};
    user.remainingUses = response.data.remainingUses;
    uni.setStorageSync('user', user);
  }
  
  return response;
}
