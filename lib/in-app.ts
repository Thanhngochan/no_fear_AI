// Trang đang mở trong trình duyệt của một app (Threads, Instagram, Facebook, Zalo...)?
// Google từ chối đăng nhập ở đó (lỗi disallowed_useragent), nên trang chỉ đưa cách đăng nhập bằng email.
// "Barcelona" là tên app Threads tự ghi. "; wv)" là WebView của Android. iPhone: có WebKit mà không có chữ Safari.
const APPS = /FBAN|FBAV|FB_IAB|Instagram|Barcelona|\bLine\/|Zalo|musical_ly|BytedanceWebview|MicroMessenger|; wv\)/i;

export function isInAppBrowser(userAgent: string): boolean {
  if (APPS.test(userAgent)) return true;
  return /iPhone|iPad|iPod/.test(userAgent) && /AppleWebKit/.test(userAgent) && !/Safari\//.test(userAgent);
}
