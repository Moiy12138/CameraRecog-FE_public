/**
 * 图像识别相关API
 */

import { uploadFile, request } from '@/utils/request.js';
import { API_ENDPOINTS } from '@/config/api.config.js';

/**
 * 图像识别接口
 * @param {String} filePath - 图片临时路径
 * @param {File} file - H5环境下的File对象（可选）
 * @returns {Promise}
 */
export function recognizeImage(filePath, file = null) {
  return uploadFile({
    url: API_ENDPOINTS.IMAGE_RECOGNIZE,
    filePath: filePath,
    name: 'image',
    file: file
  });
}

/**
 * 检查服务器状态
 * @returns {Promise}
 */
export function checkServerStatus() {
  return request({
    url: API_ENDPOINTS.SERVER_STATUS,
    method: 'GET'
  });
}
