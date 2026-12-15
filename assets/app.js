'use strict';

const wechatDialog = document.querySelector('#wechat-dialog');
let previousFocus = null;
let previousOverflow = '';
document.querySelectorAll('[data-open-wechat]').forEach(button => {
  button.addEventListener('click', () => {
    previousFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;
    wechatDialog.showModal();
    document.body.style.overflow = 'hidden';
  });
});
document.querySelector('[data-close-wechat]').addEventListener('click', () => wechatDialog.close());
wechatDialog.addEventListener('click', event => {
  if (event.target !== wechatDialog) return;
  const bounds = wechatDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) wechatDialog.close();
});
wechatDialog.addEventListener('close', () => {
  document.body.style.overflow = previousOverflow;
  previousFocus?.focus();
});

const toast = document.querySelector('.toast');
let toastTimer;
function announce(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
}
document.querySelector('[data-copy-email]').addEventListener('click', async event => {
  const email = event.currentTarget.dataset.copyEmail;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(email);
    } else {
      const field = document.createElement('textarea');
      field.value = email;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      if (!copied) throw new Error('Copy unavailable');
    }
    announce('邮箱已复制');
  } catch {
    announce('请长按或选中邮箱地址进行复制');
  }
});
