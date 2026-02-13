import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleTelegramNotification } from "./routes/telegram";
import dotenv from "dotenv";

// Load environment variables from .env.local (must be before other code)
const envResult = dotenv.config({ path: '.env.local' });

// Log environment configuration
console.log('🔧 Server Configuration:');
if (envResult.error) {
  console.warn('⚠️ .env.local not found, trying .env fallback');
  dotenv.config({ path: '.env' });
}
console.log('TELEGRAM_BOT_TOKEN configured:', !!process.env.TELEGRAM_BOT_TOKEN);
console.log('TELEGRAM_BOT_TOKEN value (first 20 chars):', process.env.TELEGRAM_BOT_TOKEN?.substring(0, 20) || 'NOT SET');
console.log('TELEGRAM_CHAT_ID configured:', !!process.env.TELEGRAM_CHAT_ID);
console.log('TELEGRAM_CHAT_ID value:', process.env.TELEGRAM_CHAT_ID || 'NOT SET');
console.log('NODE_ENV:', process.env.NODE_ENV || 'development');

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
  app.post("/api/telegram/notify", (req, res, next) => {
    console.log('🔔 Received POST /api/telegram/notify');
    console.log('Request body:', req.body);
    handleTelegramNotification(req, res, next);
  });

  // Telegram configuration test endpoint
  app.get("/api/telegram/test", async (_req, res) => {
    try {
      // Hardcoded Telegram credentials
      const botToken = '7561853556:AAElzI6FYzNb6yNUV6EA_Bnzkec2hUrcP70';
      const chatId = '-1003819764874';

      console.log('🧪 Testing Telegram configuration...');
      console.log('Available environment variables with TELEGRAM:',
        Object.keys(process.env)
          .filter(k => k.includes('TELEGRAM'))
          .map(k => ({ key: k, value: process.env[k]?.substring(0, 20) + '...' }))
      );

      const checks: any = {
        botTokenConfigured: !!botToken,
        chatIdConfigured: !!chatId,
        botTokenLength: botToken ? botToken.length : 0,
        botTokenPreview: botToken ? botToken.substring(0, 10) + '...' : 'NOT SET',
        chatId: chatId || 'NOT CONFIGURED',
        timestamp: new Date().toISOString(),
        allTelegramVars: Object.keys(process.env).filter(k => k.includes('TELEGRAM'))
      };

      if (!botToken || !chatId) {
        console.error('❌ Telegram credentials missing');
        console.error('Details:', checks);
        return res.status(400).json({
          success: false,
          message: 'Telegram credentials not configured',
          checks,
          hint: 'Make sure .env.local exists in project root with TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID'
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
