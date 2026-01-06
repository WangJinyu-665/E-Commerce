/**
 * 密码加密/解密工具
 * 使用可逆加密算法，用于在传输过程中保护密码
 * 存储到 Nocoly 的是原始密码，但传输过程中是加密的
 */

/**
 * 加密密钥（用于可逆加密）
 * 注意：这只是前端防护，真正的安全应该依赖 HTTPS
 */
const ENCRYPTION_KEY = 'NocolyPassword2024!@#';

/**
 * 对密码进行可逆加密
 * @param password 原始密码
 * @returns 返回加密后的字符串
 * 
 * @example
 * const encrypted = encryptPassword('123123');
 * // 返回加密后的字符串，如: "abc123xyz..."
 */
export function encryptPassword(password: string): string {
  if (!password) return '';
  
  // 使用简单的 Base64 + 字符替换进行加密
  // 步骤1: 将密码和密钥组合
  const combined = password + ENCRYPTION_KEY;
  
  // 步骤2: Base64 编码
  const encoded = btoa(unescape(encodeURIComponent(combined)));
  
  // 步骤3: 字符替换（增加复杂度）
  const replaced = encoded
    .split('')
    .map((char, index) => {
      const code = char.charCodeAt(0);
      // 简单的字符偏移
      const offset = (index % 10) + 1;
      return String.fromCharCode(code + offset);
    })
    .join('');
  
  // 步骤4: 再次 Base64 编码
  const final = btoa(replaced);
  
  return final;
}

/**
 * 对加密的密码进行解密
 * @param encryptedPassword 加密后的密码
 * @returns 返回原始密码
 * 
 * @example
 * const original = decryptPassword('abc123xyz...');
 * // 返回原始密码: "123123"
 */
export function decryptPassword(encryptedPassword: string): string {
  if (!encryptedPassword) return '';
  
  try {
    // 步骤1: Base64 解码
    const decoded = atob(encryptedPassword);
    
    // 步骤2: 字符还原
    const restored = decoded
      .split('')
      .map((char, index) => {
        const code = char.charCodeAt(0);
        const offset = (index % 10) + 1;
        return String.fromCharCode(code - offset);
      })
      .join('');
    
    // 步骤3: Base64 解码
    const combined = decodeURIComponent(escape(atob(restored)));
    
    // 步骤4: 移除密钥部分，得到原始密码
    const password = combined.replace(ENCRYPTION_KEY, '');
    
    return password;
  } catch (error) {
    console.error('密码解密失败:', error);
    return '';
  }
}

