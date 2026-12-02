# Dùng LLM client

Toàn bộ việc gọi API nằm trong `js/systems/LLMClient.js` (OpenAI-compatible và Gemini, tự nhận theo endpoint).

```js
import { callLLMText, testAPI } from './systems/LLMClient.js';

// Kiểm tra key trước khi dùng (không lưu key ở đâu)
const check = await testAPI(apiKey, endpoint);       // { success, message }

// Sinh text
const res = await callLLMText({ endpoint, apiKey, model: 'gpt-3.5-turbo', prompt: '...', maxTokens: 40 });
if (res.success) console.log(res.content);
```

`AIMessageGenerator` dùng `callLLMText` để prefetch taunt/dialog; khi không có API sẽ dùng câu hardcoded.
API key chỉ nằm trong bộ nhớ trình duyệt của người chơi trong phiên hiện tại.

## Debug trong console

```js
chuckKing.triggerNPCDialog('stage1');
chuckKing.changeStage('medium');
chuckKing.switchScene(2);
```
