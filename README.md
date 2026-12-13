# 🍄 佐伯米莉亞（身分組自助領取機器人）

> 粉絲自製，與《魔法少女ノ魔女裁判》官方無關；角色圖片版權屬於原作，這裡不附頭像。其他魔女在 [witch-bots](https://github.com/shioneko404/witch-bots)。

「領取身分組這種事情，就交給大叔……咳，交給米莉亞。」米莉亞會發一個按鈕面板，成員按一下就拿到身分組，再按一次就取消。

## 指令

| 指令 | 誰能用 | 說明 |
|---|---|---|
| `/role-add 標籤 emoji 身分組 [樣式]` | 管理身分組 | 在面板加一個身分組按鈕 |
| `/role-remove 標籤` | 管理身分組 | 移除一個按鈕 |
| `/role-list` | 管理身分組 | 查看目前有哪些按鈕 |
| `/postroles` | 管理身分組 | 在目前的頻道發布面板（之後改按鈕會自動更新） |

為了安全，有管理類權限（管理員、管理伺服器、踢人等）的身分組不能放上面板。

## 架設

照 [共通架設教學](https://github.com/shioneko404/witch-bots#共通架設教學nodejs-的機器人) 做，這隻要注意：

- **特權 Intent**：不用開；要用聊天功能才需要開 Message Content Intent。
- **邀請權限數字**：`268454912`（管理身分組、看頻道、發訊息、嵌入連結）
- `.env` 填 `DISCORD_TOKEN`、`CLIENT_ID`；`GUILD_ID` 選填。
- **第一次啟動前要先註冊指令**：

  ```
  npm run deploy
  npm start
  ```

  `GUILD_ID` 填了伺服器 ID 的話，指令只會出現在那個伺服器，而且立刻生效；不填就是全部伺服器都能用（可能要等一下才出現）。
- **米莉亞的身分組要拖到她要發的身分組上面**（伺服器設定 → 身分組），不然 Discord 不讓她發。

## 設定檔

每個伺服器的面板設定存在 `guildConfig.json`（自動產生）。`config.json` 是舊版的單一伺服器設定，不用填。

## 聊天（選用）

填了 Gemini API 金鑰，米莉亞就能在你指定的伺服器聊天：有人 @米莉亞 或回覆她的訊息時，她會參考頻道最近的對話（6 小時內、最多 15 則），用原作的個性回話。

- 人設在 `chat/persona.md`；白名單外、今天額滿、忙不過來時的固定台詞在 `chat/lines.json`。想改口吻直接改這兩個檔。
- 金鑰到 [Google AI Studio](https://aistudio.google.com/apikey) 申請，填在 `.env` 的 `GEMINI_CHAT_API_KEY`（其他選項看 `.env.example`）。預設模型 `gemini-3.5-flash-lite`，2026 年 12 月實測一則大約 0.001 美元。
- 只在 `WITCH_CHAT_GUILDS` 列出的伺服器聊天，每個伺服器每天最多 `WITCH_CHAT_DAILY_CAP` 句（預設 100）。其他伺服器 @她只會回一句「這裡沒開放」，不會呼叫 AI、不會花錢。
- 要到 Developer Portal → Bot 打開 **Message Content Intent**（沒填金鑰就不需要）。
- 同時架好幾隻魔女、想讓她們共用每日上限和白名單，就填 `WITCH_CHAT_REDIS_URL`。白名單會改存在 Redis 的 `wc:guilds`，可以用 [典獄長](https://github.com/shioneko404/warden-guide-bot) 的 `/聊天開關` 管理。
- **劇透模式**：預設只知道官方公開的五個魔法（諾亞、亞里沙、雪莉、漢娜、梅露露），其他人的魔法會裝作不知道或帶過。`WITCH_CHAT_SPOILER_GUILDS` 列出的伺服器（或填 `all`）會知道全部人的魔法；有填 Redis 時改用典獄長的 `/劇透模式` 切換。人設裡以 `[劇透]` 開頭的行只在劇透模式出現、`[不劇透]` 開頭的只在一般模式出現。
- **個別伺服器的上限**：有填 Redis 時，可以用典獄長的 `/聊天上限` 替某個伺服器另外設定每天幾句（存在 `wc:caps`），馬上生效；沒設定的伺服器用 `WITCH_CHAT_DAILY_CAP`。
- 聊天內容會送到 Google Gemini。用免費方案的話，Google 可能拿這些內容改進產品，記得在你的隱私權政策寫清楚。

## 授權

MIT
