const OpenAI = require("openai");
const readline = require("readline");
const fs = require("fs");
const path = require("path");
const config = require("./config");

class ChatManager {
  constructor() {
    this.openai = new OpenAI({ apiKey: config.apiKey });
    this.messages = [
      {
        role: "system",
        content: `${config.systemPrompt}\n\n${config.responseFormat}`,
      },
    ];
    this.conversationLog = [];
  }

  async chat(userMessage) {
    this.messages.push({ role: "user", content: userMessage });

    const response = await this.openai.chat.completions.create({
      model: config.model,
      messages: this.messages,
    });

    const assistantMessage = response.choices[0].message.content;
    this.messages.push({ role: "assistant", content: assistantMessage });

    this.conversationLog.push({
      round: this.conversationLog.length + 1,
      user: userMessage,
      assistant: assistantMessage,
      timestamp: new Date().toISOString(),
    });

    return assistantMessage;
  }

  saveHistory() {
    const dir = path.dirname(config.historyPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const historyData = {
      topic: "手搖飲推薦機器人",
      totalRounds: this.conversationLog.length,
      savedAt: new Date().toISOString(),
      conversations: this.conversationLog,
    };

    fs.writeFileSync(config.historyPath, JSON.stringify(historyData, null, 2), "utf-8");
    console.log(`\n對話紀錄已儲存至 ${config.historyPath}`);
  }
}

async function main() {
  const chatManager = new ChatManager();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("=".repeat(50));
  console.log("  🧋 手搖飲推薦機器人");
  console.log("  告訴我你的口味、心情或需求，幫你推薦最適合的飲料！");
  console.log("  輸入「exit」結束對話");
  console.log("=".repeat(50));
  console.log();

  const askQuestion = () => {
    rl.question("你：", async (input) => {
      const userInput = input.trim();

      if (!userInput) {
        askQuestion();
        return;
      }

      if (userInput.toLowerCase() === "exit") {
        chatManager.saveHistory();
        console.log("\n謝謝你的光臨，下次想喝飲料再來找我！👋");
        rl.close();
        return;
      }

      try {
        const reply = await chatManager.chat(userInput);
        console.log(`\n店員：${reply}\n`);
      } catch (error) {
        if (error.message.includes("API key")) {
          console.error("\n❌ API Key 無效，請檢查 .env 檔案中的 OPENAI_API_KEY 設定。\n");
        } else {
          console.error(`\n❌ 發生錯誤：${error.message}\n`);
        }
      }

      askQuestion();
    });
  };

  askQuestion();
}

main();
