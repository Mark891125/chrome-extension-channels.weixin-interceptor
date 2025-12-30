const originalFetch = window.fetch;
window.fetch = async function(...args) {
  const response = await originalFetch.apply(this, args);
  try {
    const clone = response.clone();
    // 尝试读取文本内容，如果需要 JSON 可进一步解析
    clone.text().then(text => {
      window.postMessage({ 
        type: "fetch_response", 
        url: response.url, 
        status: response.status,
        body: text.substring(0, 10000) // 限制长度防止消息过大
      }, "*");
    }).catch(() => {});
  } catch (e) {}
  return response;
};

const origOpen = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function(method, url, ...rest) {
  this._url = url; // 保存 URL 供后续使用
  return origOpen.call(this, method, url, ...rest);
};

const origSend = XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.send = function(body) {
  this.addEventListener("load", function() {
    try {
      window.postMessage({ 
        type: "xhr_response", 
        url: this._url, // 使用 open 中保存的 URL
        status: this.status,
        response: this.responseText ? this.responseText.substring(0, 10000) : null 
      }, "*");
    } catch (e) {}
  });
  return origSend.call(this, body);
};

const OriginalWS = window.WebSocket;
window.WebSocket = function(url, protocols) {
  const ws = protocols ? new OriginalWS(url, protocols) : new OriginalWS(url);
  // window.postMessage({ type: "ws_open", url }, "*"); // 简化日志
  
  const send0 = ws.send.bind(ws);
  ws.send = function(data) {
    // 仅记录发送内容
    // window.postMessage({ type: "ws_send", data }, "*"); 
    return send0(data);
  };
  
  ws.addEventListener("message", e => {
    // 捕获接收到的 WebSocket 消息内容
    window.postMessage({ 
      type: "ws_message", 
      url: url,
      data: typeof e.data === 'string' ? e.data : 'binary' 
    }, "*");
  });
  return ws;
};
window.WebSocket.prototype = OriginalWS.prototype;
