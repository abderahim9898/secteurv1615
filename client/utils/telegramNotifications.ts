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

    // Hardcoded Telegram credentials (will be bundled in JS)
    const BOT_TOKEN = '7561853556:AAElzI6FYzNb6yNUV6EA_Bnzkec2hUrcP70';
    const CHAT_ID = '-1003819764874';

    // Direct call to Telegram API (WARNING: This will fail due to CORS)
    const telegramUrl = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;

    console.log('🔐 Using hardcoded credentials (client-side)');
    console.log('⚠️ Attempting direct Telegram API call (may be blocked by CORS)...');

    const response = await fetch(telegramUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: parseInt(CHAT_ID),
        text: message,
        parse_mode: 'HTML'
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
 * @param matricule Worker matricule/ID
 * @param farmName Name of the farm
 * @param farmTotalActive Total active workers in this farm
 * @param farmMaleCount Male workers in this farm
 * @param farmFemaleCount Female workers in this farm
 * @param globalTotalActive Total active workers across all farms
 * @param globalMaleCount Total male workers across all farms
 * @param globalFemaleCount Total female workers across all farms
 * @param dateEntree Entry date (optional)
 * @param telephone Phone number (optional)
 * @param chambre Chamber number (optional)
 * @param totalDaysSpent Total days spent in residence (optional)
 * @param periodCount Number of work periods (optional)
 * @returns HTML-formatted message
 */
export const createWorkerJoinedMessage = (
  workerName: string,
  matricule: string,
  farmName: string,
  farmTotalActive: number,
  farmMaleCount: number,
  farmFemaleCount: number,
  globalTotalActive: number,
  globalMaleCount: number,
  globalFemaleCount: number,
  dateEntree?: string,
  telephone?: string,
  chambre?: string,
  totalDaysSpent?: number,
  periodCount?: number
): string => {
  const dateText = dateEntree ? `<b>Date d'entrée:</b> ${dateEntree}\n` : '';
  const phoneText = telephone ? `\n<b>Téléphone:</b> ${telephone}` : '';
  const chambreText = chambre ? `\n<b>Chambre:</b> ${chambre}` : '';
  const daysText = totalDaysSpent !== undefined && totalDaysSpent > 0 ? `\n<b>Jours au résidence:</b> <b>${totalDaysSpent}</b>` : '';
  const periodText = periodCount !== undefined && periodCount > 0 ? `\n<b>Périodes de travail:</b> <b>${periodCount}</b>` : '';

  return `
<b>✅ Nouveau travailleur ajouté</b>

${dateText}<b>Nom:</b> ${workerName}
<b>Matricule:</b> ${matricule}
<b>Ferme:</b> ${farmName}${phoneText}${chambreText}${daysText}${periodText}

<b>📊 Statistiques de cette ferme:</b>
• Total actifs: <b>${farmTotalActive}</b>
• Hommes: <b>${farmMaleCount}</b>
• Femmes: <b>${farmFemaleCount}</b>

<b>📊 Statistiques globales (toutes fermes):</b>
• Total actifs: <b>${globalTotalActive}</b>
• Hommes: <b>${globalMaleCount}</b>
• Femmes: <b>${globalFemaleCount}</b>
  `.trim();
};

/**
 * Create a formatted message for a worker leaving
 * @param workerName Name of the worker who left
 * @param matricule Worker's matricule/ID
 * @param farmName Name of the farm
 * @param reason Reason for leaving (optional)
 * @param farmTotalActive Total active workers in this farm now
 * @param farmMaleCount Male workers in this farm now
 * @param farmFemaleCount Female workers in this farm now
 * @param globalTotalActive Total active workers across all farms now
 * @param globalMaleCount Total male workers across all farms now
 * @param globalFemaleCount Total female workers across all farms now
 * @param telephone Worker's telephone number (optional)
 * @param daysWorked Number of days worked (optional)
 * @param dateSortie Exit date (optional)
 * @param totalDaysSpent Total days spent in residence (optional)
 * @param periodCount Number of work periods (optional)
 * @returns HTML-formatted message
 */
export const createWorkerLeftMessage = (
  workerName: string,
  matricule: string,
  farmName: string,
  reason: string | null,
  farmTotalActive: number,
  farmMaleCount: number,
  farmFemaleCount: number,
  globalTotalActive: number,
  globalMaleCount: number,
  globalFemaleCount: number,
  telephone?: string,
  daysWorked?: number,
  dateSortie?: string,
  totalDaysSpent?: number,
  periodCount?: number
): string => {
  const reasonText = reason && reason !== 'none' ? `\n<b>Motif:</b> ${reason}` : '';
  const telephoneText = telephone ? `\n<b>Téléphone:</b> ${telephone}` : '';
  const daysText = daysWorked !== undefined && daysWorked >= 0 ? `\n<b>Jours travaillés:</b> ${daysWorked}` : '';
  const dateText = dateSortie ? `\n<b>Date de sortie:</b> ${dateSortie}` : '';
  const totalDaysText = totalDaysSpent !== undefined && totalDaysSpent > 0 ? `\n<b>Jours au résidence:</b> <b>${totalDaysSpent}</b>` : '';
  const periodText = periodCount !== undefined && periodCount > 0 ? `\n<b>Périodes de travail:</b> <b>${periodCount}</b>` : '';

  return `
<b>🚪 Travailleur parti</b>

<b>Nom:</b> ${workerName}
<b>Matricule:</b> ${matricule}
<b>Ferme:</b> ${farmName}${reasonText}${telephoneText}${daysText}${dateText}${totalDaysText}${periodText}

<b>📊 Statistiques de cette ferme:</b>
• Total actifs: <b>${farmTotalActive}</b>
• Hommes: <b>${farmMaleCount}</b>
• Femmes: <b>${farmFemaleCount}</b>

<b>📊 Statistiques globales (toutes fermes):</b>
• Total actifs: <b>${globalTotalActive}</b>
• Hommes: <b>${globalMaleCount}</b>
• Femmes: <b>${globalFemaleCount}</b>
  `.trim();
};

/**
 * Send a telegram notification for a new worker
 * @param workerName Name of the new worker
 * @param workerMatricule Worker's matricule/ID
 * @param farmName Name of the farm
 * @param farmId ID of the farm
 * @param allWorkers All workers to calculate statistics from
 * @param dateEntree Entry date (optional)
 * @param telephone Phone number (optional)
 * @param chambre Chamber number (optional)
 * @param workHistory Work history for calculating days and periods (optional)
 * @returns Promise with success status
 */
export const notifyWorkerJoined = async (
  workerName: string,
  workerMatricule: string,
  farmName: string,
  farmId: string,
  allWorkers: Worker[],
  dateEntree?: string,
  telephone?: string,
  chambre?: string,
  workHistory?: any[]
): Promise<{ success: boolean; error?: string }> => {
  // Global statistics
  const globalActiveWorkers = allWorkers.filter(w => w.statut === 'actif');
  const globalMaleCount = globalActiveWorkers.filter(w => w.sexe === 'homme').length;
  const globalFemaleCount = globalActiveWorkers.filter(w => w.sexe === 'femme').length;

  // Farm-specific statistics
  const farmWorkers = allWorkers.filter(w => w.fermeId === farmId && w.statut === 'actif');
  const farmMaleCount = farmWorkers.filter(w => w.sexe === 'homme').length;
  const farmFemaleCount = farmWorkers.filter(w => w.sexe === 'femme').length;

  // Calculate total days and period count
  let totalDaysSpent = 0;
  const periodCount = workHistory?.length || 0;

  if (workHistory && workHistory.length > 0) {
    totalDaysSpent = workHistory.reduce((sum: number, period: any) => {
      if (period.dateEntree && period.dateSortie) {
        const entryDate = new Date(period.dateEntree);
        const exitDate = new Date(period.dateSortie);
        const days = Math.floor((exitDate.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return sum + days;
      } else if (period.dateEntree && !period.dateSortie) {
        // Currently active period - calculate days to today
        const entryDate = new Date(period.dateEntree);
        const today = new Date();
        const days = Math.floor((today.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return sum + days;
      }
      return sum;
    }, 0);
  }

  const message = createWorkerJoinedMessage(
    workerName,
    workerMatricule,
    farmName,
    farmWorkers.length,
    farmMaleCount,
    farmFemaleCount,
    globalActiveWorkers.length,
    globalMaleCount,
    globalFemaleCount,
    dateEntree,
    telephone,
    chambre,
    totalDaysSpent,
    periodCount
  );

  return sendTelegramNotification(message);
};

/**
 * Create a formatted message for a worker being reactivated
 * @param workerName Name of the worker
 * @param matricule Worker's matricule/ID
 * @param farmName Name of the farm
 * @param dateEntree Re-entry date (optional)
 * @param farmTotalActive Total active workers in this farm now
 * @param farmMaleCount Male workers in this farm now
 * @param farmFemaleCount Female workers in this farm now
 * @param globalTotalActive Total active workers across all farms now
 * @param globalMaleCount Total male workers across all farms now
 * @param globalFemaleCount Total female workers across all farms now
 * @param telephone Phone number (optional)
 * @param chambre Chamber number (optional)
 * @param totalDaysSpent Total days spent in residence (optional)
 * @param periodCount Number of work periods (optional)
 * @returns HTML-formatted message
 */
export const createWorkerReactivatedMessage = (
  workerName: string,
  matricule: string,
  farmName: string,
  farmTotalActive: number,
  farmMaleCount: number,
  farmFemaleCount: number,
  globalTotalActive: number,
  globalMaleCount: number,
  globalFemaleCount: number,
  dateEntree?: string,
  telephone?: string,
  chambre?: string,
  totalDaysSpent?: number,
  periodCount?: number
): string => {
  const dateText = dateEntree ? `<b>Date de retour:</b> ${dateEntree}\n` : '';
  const phoneText = telephone ? `\n<b>Téléphone:</b> ${telephone}` : '';
  const chambreText = chambre ? `\n<b>Chambre:</b> ${chambre}` : '';
  const daysText = totalDaysSpent !== undefined && totalDaysSpent > 0 ? `\n<b>Jours au résidence:</b> <b>${totalDaysSpent}</b>` : '';
  const periodText = periodCount !== undefined && periodCount > 0 ? `\n<b>Périodes de travail:</b> <b>${periodCount}</b>` : '';

  return `
<b>🔄 Travailleur réactivé</b>

${dateText}<b>Nom:</b> ${workerName}
<b>Matricule:</b> ${matricule}
<b>Ferme:</b> ${farmName}${phoneText}${chambreText}${daysText}${periodText}

<b>📊 Statistiques de cette ferme:</b>
• Total actifs: <b>${farmTotalActive}</b>
• Hommes: <b>${farmMaleCount}</b>
• Femmes: <b>${farmFemaleCount}</b>

<b>📊 Statistiques globales (toutes fermes):</b>
• Total actifs: <b>${globalTotalActive}</b>
• Hommes: <b>${globalMaleCount}</b>
• Femmes: <b>${globalFemaleCount}</b>
  `.trim();
};

/**
 * Send a telegram notification for a worker being reactivated
 * @param workerName Name of the worker
 * @param workerMatricule Worker's matricule/ID
 * @param farmName Name of the farm
 * @param farmId ID of the farm
 * @param allWorkers All workers to calculate statistics from
 * @param dateEntree Re-entry date (optional)
 * @param telephone Phone number (optional)
 * @param chambre Chamber number (optional)
 * @param workHistory Work history for calculating days and periods (optional)
 * @returns Promise with success status
 */
export const notifyWorkerReactivated = async (
  workerName: string,
  workerMatricule: string,
  farmName: string,
  farmId: string,
  allWorkers: Worker[],
  dateEntree?: string,
  telephone?: string,
  chambre?: string,
  workHistory?: any[]
): Promise<{ success: boolean; error?: string }> => {
  // Global statistics (including the reactivated worker now counted as active)
  const globalActiveWorkers = allWorkers.filter(w => w.statut === 'actif');
  const globalMaleCount = globalActiveWorkers.filter(w => w.sexe === 'homme').length;
  const globalFemaleCount = globalActiveWorkers.filter(w => w.sexe === 'femme').length;

  // Farm-specific statistics (including the reactivated worker)
  const farmWorkers = allWorkers.filter(w => w.fermeId === farmId && w.statut === 'actif');
  const farmMaleCount = farmWorkers.filter(w => w.sexe === 'homme').length;
  const farmFemaleCount = farmWorkers.filter(w => w.sexe === 'femme').length;

  // Calculate total days and period count
  let totalDaysSpent = 0;
  const periodCount = workHistory?.length || 0;

  if (workHistory && workHistory.length > 0) {
    totalDaysSpent = workHistory.reduce((sum: number, period: any) => {
      if (period.dateEntree && period.dateSortie) {
        const entryDate = new Date(period.dateEntree);
        const exitDate = new Date(period.dateSortie);
        const days = Math.floor((exitDate.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return sum + days;
      } else if (period.dateEntree && !period.dateSortie) {
        // Currently active period - calculate days to today
        const entryDate = new Date(period.dateEntree);
        const today = new Date();
        const days = Math.floor((today.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return sum + days;
      }
      return sum;
    }, 0);
  }

  const message = createWorkerReactivatedMessage(
    workerName,
    workerMatricule,
    farmName,
    farmWorkers.length,
    farmMaleCount,
    farmFemaleCount,
    globalActiveWorkers.length,
    globalMaleCount,
    globalFemaleCount,
    dateEntree,
    telephone,
    chambre,
    totalDaysSpent,
    periodCount
  );

  return sendTelegramNotification(message);
};

/**
 * Send a telegram notification for a worker leaving
 * @param workerName Name of the worker who left
 * @param workerMatricule Worker's matricule/ID
 * @param farmName Name of the farm
 * @param farmId ID of the farm
 * @param reason Reason for leaving
 * @param allWorkers All workers to calculate statistics from
 * @param departingWorkerId ID of the worker who is leaving (to exclude from count)
 * @param telephone Worker's telephone number (optional)
 * @param daysWorked Number of days worked (optional)
 * @param dateSortie Exit date (optional)
 * @param workHistory Work history for calculating days and periods (optional)
 * @returns Promise with success status
 */
export const notifyWorkerLeft = async (
  workerName: string,
  workerMatricule: string,
  farmName: string,
  farmId: string,
  reason: string | null,
  allWorkers: Worker[],
  departingWorkerId?: string,
  telephone?: string,
  daysWorked?: number,
  dateSortie?: string,
  workHistory?: any[]
): Promise<{ success: boolean; error?: string }> => {
  // Global statistics - exclude the departing worker
  const globalActiveWorkers = allWorkers.filter(w =>
    w.statut === 'actif' && w.id !== departingWorkerId
  );
  const globalMaleCount = globalActiveWorkers.filter(w => w.sexe === 'homme').length;
  const globalFemaleCount = globalActiveWorkers.filter(w => w.sexe === 'femme').length;

  // Farm-specific statistics - exclude the departing worker
  const farmWorkers = allWorkers.filter(w =>
    w.fermeId === farmId && w.statut === 'actif' && w.id !== departingWorkerId
  );
  const farmMaleCount = farmWorkers.filter(w => w.sexe === 'homme').length;
  const farmFemaleCount = farmWorkers.filter(w => w.sexe === 'femme').length;

  // Calculate total days and period count
  let totalDaysSpent = 0;
  const periodCount = workHistory?.length || 0;

  if (workHistory && workHistory.length > 0) {
    totalDaysSpent = workHistory.reduce((sum: number, period: any) => {
      if (period.dateEntree && period.dateSortie) {
        const entryDate = new Date(period.dateEntree);
        const exitDate = new Date(period.dateSortie);
        const days = Math.floor((exitDate.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return sum + days;
      }
      return sum;
    }, 0);
  }

  const message = createWorkerLeftMessage(
    workerName,
    workerMatricule,
    farmName,
    reason,
    farmWorkers.length,
    farmMaleCount,
    farmFemaleCount,
    globalActiveWorkers.length,
    globalMaleCount,
    globalFemaleCount,
    telephone,
    daysWorked,
    dateSortie,
    totalDaysSpent,
    periodCount
  );

  return sendTelegramNotification(message);
};
