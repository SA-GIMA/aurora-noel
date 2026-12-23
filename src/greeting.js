// 祝福本地持久化（与原版相同的 localStorage 键）
export function loadLocalBlessing() {
  try {
    return {
      name: localStorage.getItem('aurora-noel:name') || '',
      msg: localStorage.getItem('aurora-noel:message') || '',
    };
  } catch {
    return { name: '', msg: '' };
  }
}

export function saveLocalBlessing(name, msg) {
  try {
    name ? localStorage.setItem('aurora-noel:name', name) : localStorage.removeItem('aurora-noel:name');
    msg ? localStorage.setItem('aurora-noel:message', msg) : localStorage.removeItem('aurora-noel:message');
  } catch { /* 隐私模式下静默失败 */ }
}
