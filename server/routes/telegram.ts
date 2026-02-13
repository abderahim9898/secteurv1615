import { RequestHandler } from "express";

export const handleTelegramNotification: RequestHandler = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      console.warn('⚠️ Telegram message is empty');
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    // Hardcoded Telegram credentials
    const botToken = '7561853556:AAElzI6FYzNb6yNUV6EA_Bnzkec2hUrcP70';
    const chatId = '-1003819764874';

    console.log('🔍 Checking Telegram credentials...');
    console.log('botToken present:', !!botToken);
    console.log('chatId present:', !!chatId);
    console.log('botToken type:', typeof botToken);
    console.log('chatId type:', typeof chatId);
    console.log('botToken length:', botToken?.length || 0);
    console.log('chatId value:', chatId);

    if (!botToken || !chatId) {
      console.error('❌ Telegram credentials not configured');
      console.error('Bot Token:', botToken ? `✓ Present (${botToken.length} chars)` : '✗ Missing');
      console.error('Chat ID:', chatId ? `✓ Present (${chatId})` : '✗ Missing');
      console.error('❌ Available env vars:', Object.keys(process.env).filter(k => k.includes('TELEGRAM')));
      res.status(500).json({
        error: 'Telegram bot not configured',
        success: false,
        details: {
          botToken: !!botToken,
          chatId: !!chatId,
          envVarsWithTelegram: Object.keys(process.env).filter(k => k.includes('TELEGRAM')).map(k => ({ key: k, present: !!process.env[k] }))
        }
      });
      return;
    }

    // Send message to Telegram
    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
    
    console.log(`📤 Sending Telegram message to chat ${chatId}...`);
    console.log(`📝 Message length: ${message.length} characters`);
    
    const requestBody = {
      chat_id: parseInt(String(chatId)), // Ensure chat_id is a number
      text: message,
      parse_mode: 'HTML'
    };

    console.log('📮 Request payload:', JSON.stringify({
      chat_id: requestBody.chat_id,
      text: message.substring(0, 50) + '...',
      parse_mode: 'HTML'
    }, null, 2));

    const response = await fetch(telegramUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    console.log(`📥 Telegram Response Status: ${response.status}`);
    console.log(`📥 Telegram Response:`, JSON.stringify(data, null, 2));

    if (!response.ok) {
      console.error('❌ Telegram API error:');
      console.error('Status:', response.status);
      console.error('Error Code:', data.error_code);
      console.error('Description:', data.description);
      
      res.status(500).json({ 
        error: 'Failed to send Telegram message',
        details: data,
        success: false,
        telegram_error_code: data.error_code,
        telegram_description: data.description
      });
      return;
    }

    console.log('✅ Telegram message sent successfully');
    console.log(`📨 Message ID: ${data.result?.message_id}`);
    res.json({ 
      success: true, 
      messageId: data.result?.message_id,
      message: 'Notification sent to Telegram'
    });
  } catch (error: any) {
    console.error('❌ Telegram notification error:');
    console.error('Error Name:', error.name);
    console.error('Error Message:', error.message);
    console.error('Error Stack:', error.stack);
    
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      errorName: error.name,
      success: false 
    });
  }
};
