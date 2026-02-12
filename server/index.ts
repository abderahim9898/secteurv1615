import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleTelegramNotification } from "./routes/telegram";


export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Telegram notification endpoint
  app.post("/api/telegram/notify", handleTelegramNotification);

  // Telegram configuration test endpoint
  app.get("/api/telegram/test", async (_req, res) => {
    try {
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      const chatId = process.env.TELEGRAM_CHAT_ID;

      console.log('🧪 Testing Telegram configuration...');

      const checks: any = {
        botTokenConfigured: !!botToken,
        chatIdConfigured: !!chatId,
        botTokenLength: botToken ? botToken.length : 0,
        chatId: chatId || 'NOT CONFIGURED',
        timestamp: new Date().toISOString()
      };

      if (!botToken || !chatId) {
        console.error('❌ Telegram credentials missing');
        return res.status(400).json({
          success: false,
          message: 'Telegram credentials not configured',
          checks
        });
      }

      // Try to get bot info
      const botInfoUrl = `https://api.telegram.org/bot${botToken}/getMe`;
      console.log(`🔍 Checking bot token validity...`);

      const botInfoResponse = await fetch(botInfoUrl);
      const botInfo = await botInfoResponse.json();

      checks.botTokenValid = botInfoResponse.ok;
      checks.botUsername = botInfo.result?.username || 'Unknown';
      checks.botName = botInfo.result?.first_name || 'Unknown';

      if (!botInfoResponse.ok) {
        console.error('❌ Invalid bot token:', botInfo.description);
        return res.status(400).json({
          success: false,
          message: 'Invalid bot token',
          checks,
          telegramError: botInfo.description
        });
      }

      // Try to send a test message
      console.log(`📤 Sending test message to chat ${chatId}...`);
      const testMessage = `🧪 Telegram Integration Test - ${new Date().toLocaleString()}`;

      const sendResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: parseInt(String(chatId)),
          text: testMessage,
          parse_mode: 'HTML'
        })
      });

      const sendData = await sendResponse.json();
      checks.testMessageSent = sendResponse.ok;
      checks.messageId = sendData.result?.message_id;

      if (!sendResponse.ok) {
        console.error('❌ Failed to send test message:', sendData.description);
        return res.status(400).json({
          success: false,
          message: 'Failed to send test message',
          checks,
          telegramError: sendData.description,
          telegramErrorCode: sendData.error_code
        });
      }

      console.log('✅ Telegram configuration test successful');
      res.json({
        success: true,
        message: '✅ Telegram is properly configured and working',
        checks
      });
    } catch (error: any) {
      console.error('❌ Telegram test error:', error);
      res.status(500).json({
        success: false,
        message: 'Test failed',
        error: error.message
      });
    }
  });

  return app;
}
