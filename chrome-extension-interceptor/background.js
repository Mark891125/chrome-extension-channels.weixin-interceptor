chrome.runtime.onInstalled.addListener(() => {
  chrome.scripting.registerContentScripts([
    {
      id: "intercept-main",
      js: ["content-main.js"],
      matches: ["<all_urls>"],
      runAt: "document_start",
      allFrames: true,
      world: "MAIN"
    },
    {
      id: "intercept-bridge",
      js: ["content-bridge.js"],
      matches: ["<all_urls>"],
      runAt: "document_start",
      allFrames: true
    }
  ]);
});

// 监听目标 URL 模式
const TARGET_URL_PATTERN = "https://channels.weixin.qq.com/*";

chrome.webRequest.onBeforeRequest.addListener(
  details => {
    // console.log("onBeforeRequest", details);
  },
  { urls: [TARGET_URL_PATTERN] },
  ["requestBody"]
);

chrome.webRequest.onHeadersReceived.addListener(
  details => {
    // console.log("onHeadersReceived", details);
  },
  { urls: [TARGET_URL_PATTERN] },
  ["responseHeaders", "extraHeaders"]
);

// 存储日志的辅助函数
async function appendLog(logItem) {
  const { logs = [] } = await chrome.storage.local.get("logs");
  logs.unshift({ ...logItem, timestamp: Date.now() }); // 新日志在前
  // 限制日志数量，防止存储爆炸
  if (logs.length > 50) {
    logs.length = 50;
  }
  await chrome.storage.local.set({ logs });
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  // 过滤出我们需要展示的消息类型
  if (["xhr_response", "fetch_response", "ws_message"].includes(msg.type)) {
    // 简单的 URL 匹配过滤，确保只记录 channels.weixin.qq.com 下的请求
    // 注意：ws_message 可能只有 url 属性
    const url = msg.url || (sender.tab && sender.tab.url);
    if (url && url.includes("channels.weixin.qq.com")) {
      console.log("Saving log:", msg);
      appendLog(msg);
      
      // 如果是 get-new-msg 请求，设置红色徽标
      if (url.includes("/get-new-msg")) {
        chrome.action.setBadgeText({ text: "!" });
        chrome.action.setBadgeBackgroundColor({ color: "#FF0000" });
      }
    }
  }
});
