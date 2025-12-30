window.addEventListener("message", e => {
  const msg = e.data;
  if (!msg || typeof msg !== "object") return;
  
  // 检查扩展上下文是否有效
  if (chrome.runtime?.id) {
    try {
      chrome.runtime.sendMessage(msg);
    } catch (err) {
      // 忽略上下文失效或其他发送错误
    }
  }
});
