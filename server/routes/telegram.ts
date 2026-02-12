import { RequestHandler } from "express";

export const handleTelegramNotification: RequestHandler = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
      console.error('❌ Telegram credentials not configured');
      res.status(500).json({ 
        error: 'Telegram bot not configured',
        success: false 
      });
      return;
    }

    // Send message to Telegram
    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
    
    console.log(`📤 Sending Telegram message to chat ${chatId}...`);
    
    const response = await fetch(telegramUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML'
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Telegram API error:', data);
      res.status(500).json({ 
        error: 'Failed to send Telegram message',
        details: data,
        success: false 
      });
      return;
    }

    console.log('✅ Telegram message sent successfully');
    res.json({ 
      success: true, 
      messageId: data.result?.message_id,
      message: 'Notification sent to Telegram'
    });
  } catch (error: any) {
    console.error('❌ Telegram notification error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message,
      success: false 
    });
  }
};
