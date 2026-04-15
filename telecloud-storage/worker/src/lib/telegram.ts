/**
 * Send a file to Telegram channel
 */
export async function sendFileToTelegram(
  botToken: string,
  channelId: string,
  fileBlob: Blob,
  caption?: string
): Promise<string> {
  const formData = new FormData();
  formData.append('chat_id', channelId);
  formData.append('document', fileBlob, 'file');
  
  if (caption) {
    formData.append('caption', caption);
  }

  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/sendDocument`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const result = await response.json();

  if (!result.ok) {
    throw new Error(`Telegram API error: ${result.description || 'Unknown error'}`);
  }

  return result.result.document.file_id;
}

/**
 * Get file from Telegram
 */
export async function getFileFromTelegram(
  botToken: string,
  fileId: string
): Promise<{ url: string; fileSize?: number }> {
  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`
  );

  const result = await response.json();

  if (!result.ok) {
    throw new Error(`Telegram API error: ${result.description || 'Unknown error'}`);
  }

  const filePath = result.result.file_path;
  const fileSize = result.result.file_size;

  // Construct the download URL
  const url = `https://api.telegram.org/file/bot${botToken}/${filePath}`;

  return { url, fileSize };
}

/**
 * Delete a file from Telegram (optional - requires bot to be admin)
 */
export async function deleteFileFromTelegram(
  botToken: string,
  channelId: string,
  messageId: number
): Promise<boolean> {
  const response = await fetch(
    `https://api.telegram.org/bot${botToken}/deleteMessage`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: channelId,
        message_id: messageId,
      }),
    }
  );

  const result = await response.json();
  return result.ok;
}
