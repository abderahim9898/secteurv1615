import { Worker } from '@shared/types';

/**
 * Send a Telegram notification to the configured chat
 * @param message HTML-formatted message to send
 * @returns Promise with success status
 */
export const sendTelegramNotification = async (message: string): Promise<{ success: boolean; error?: string }> => {
  try {
    console.log('📤 Sending Telegram notification...');
    console.log(`📝 Message content: ${message.substring(0, 100)}...`);

    const response = await fetch('/api/telegram/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: message
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Failed to send Telegram notification');
      console.error('Response Status:', response.status);
      console.error('Response Data:', JSON.stringify(data, null, 2));

      // Provide more helpful error messages
      let errorMessage = data.error || 'Failed to send notification';
      if (data.details) {
        // Telegram API error response
        const telegramError = data.details;
        if (telegramError.error_code === 400) {
          errorMessage = `Telegram Error: Invalid request - check bot token and chat ID (${telegramError.description || 'Bad Request'})`;
        } else if (telegramError.error_code === 401) {
          errorMessage = `Telegram Error: Unauthorized - invalid bot token`;
        } else if (telegramError.error_code === 404) {
          errorMessage = `Telegram Error: Chat not found - check chat ID (${telegramError.description || 'Not Found'})`;
        } else {
          errorMessage = `Telegram Error ${telegramError.error_code}: ${telegramError.description || 'Unknown error'}`;
        }
      }

      return {
        success: false,
        error: errorMessage
      };
    }

    console.log('✅ Telegram notification sent successfully');
    console.log(`📨 Message ID: ${data.messageId}`);
    return { success: true };
  } catch (error: any) {
    console.error('❌ Error sending Telegram notification');
    console.error('Error Type:', error.name);
    console.error('Error Message:', error.message);
    console.error('Full Error:', error);

    return {
      success: false,
      error: error.message || 'Unknown error occurred'
    };
  }
};

/**
 * Create a formatted message for a new worker joining
 * @param workerName Name of the new worker
 * @param totalActive Total number of active workers
 * @param maleCount Number of male workers
 * @param femaleCount Number of female workers
 * @returns HTML-formatted message
 */
export const createWorkerJoinedMessage = (
  workerName: string,
  totalActive: number,
  maleCount: number,
  femaleCount: number
): string => {
  return `
<b>✅ Nouveau travailleur ajouté</b>

<b>Nom:</b> ${workerName}

<b>📊 Statistiques actuelles:</b>
• Total actifs: <b>${totalActive}</b>
• Hommes: <b>${maleCount}</b>
• Femmes: <b>${femaleCount}</b>
  `.trim();
};

/**
 * Create a formatted message for a worker leaving
 * @param workerName Name of the worker who left
 * @param reason Reason for leaving (optional)
 * @param totalActive Total number of active workers now
 * @param maleCount Number of male workers now
 * @param femaleCount Number of female workers now
 * @returns HTML-formatted message
 */
export const createWorkerLeftMessage = (
  workerName: string,
  reason: string | null,
  totalActive: number,
  maleCount: number,
  femaleCount: number
): string => {
  const reasonText = reason && reason !== 'none' ? `\n<b>Motif:</b> ${reason}` : '';
  
  return `
<b>🚪 Travailleur parti</b>

<b>Nom:</b> ${workerName}${reasonText}

<b>📊 Statistiques actuelles:</b>
• Total actifs: <b>${totalActive}</b>
• Hommes: <b>${maleCount}</b>
• Femmes: <b>${femaleCount}</b>
  `.trim();
};

/**
 * Send a telegram notification for a new worker
 * @param workerName Name of the new worker
 * @param allWorkers All workers to calculate statistics from
 */
export const notifyWorkerJoined = async (
  workerName: string,
  allWorkers: Worker[]
): Promise<{ success: boolean; error?: string }> => {
  const activeWorkers = allWorkers.filter(w => w.statut === 'actif');
  const maleCount = activeWorkers.filter(w => w.sexe === 'homme').length;
  const femaleCount = activeWorkers.filter(w => w.sexe === 'femme').length;

  const message = createWorkerJoinedMessage(
    workerName,
    activeWorkers.length,
    maleCount,
    femaleCount
  );

  return sendTelegramNotification(message);
};

/**
 * Send a telegram notification for a worker leaving
 * @param workerName Name of the worker who left
 * @param reason Reason for leaving
 * @param allWorkers All workers to calculate statistics from
 */
export const notifyWorkerLeft = async (
  workerName: string,
  reason: string | null,
  allWorkers: Worker[]
): Promise<{ success: boolean; error?: string }> => {
  const activeWorkers = allWorkers.filter(w => w.statut === 'actif');
  const maleCount = activeWorkers.filter(w => w.sexe === 'homme').length;
  const femaleCount = activeWorkers.filter(w => w.sexe === 'femme').length;

  const message = createWorkerLeftMessage(
    workerName,
    reason,
    activeWorkers.length,
    maleCount,
    femaleCount
  );

  return sendTelegramNotification(message);
};
