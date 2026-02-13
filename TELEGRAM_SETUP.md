# Telegram Integration - Setup & Troubleshooting

## Quick Test

Use this endpoint to test your Telegram configuration:
```
GET http://localhost:8080/api/telegram/test
```

This will:
- ✅ Check if bot token is configured
- ✅ Check if chat ID is configured
- ✅ Validate bot token with Telegram API
- ✅ Send a test message to your chat
- ✅ Return detailed diagnostics

## Common Issues & Solutions

### Issue 1: "Invalid bot token"
**Cause:** The bot token in `.env.local` is incorrect or malformed

**Solution:**
1. Verify token: `7561853556:AAElzI6FYzNb6yNUV6EA_Bnzkec2hUrcP70`
2. Ensure no extra spaces or quotes
3. File should look like:
```env
TELEGRAM_BOT_TOKEN=7561853556:AAElzI6FYzNb6yNUV6EA_Bnzkec2hUrcP70
TELEGRAM_CHAT_ID=-1003819764874
```

### Issue 2: "Chat not found" (Error 400)
**Cause:** The chat ID is invalid or bot is not a member of the group

**Solution:**
1. Verify chat ID: `-1003819764874`
2. Ensure chat ID is negative for group chats
3. **Important:** The bot MUST be added to the Telegram group as a member
   - Open Telegram group
   - Click group name → "Add members"
   - Search for your bot username
   - Add it to the group
4. Give bot permissions:
   - Group settings → "Administrators"
   - Promote your bot
   - Allow "Send messages"

### Issue 3: "Unauthorized" (Error 401)
**Cause:** Bot token is invalid or revoked

**Solution:**
1. Go to Telegram BotFather
2. Find your bot
3. Click `/token` to regenerate
4. Update `.env.local` with new token
5. Restart dev server

### Issue 4: Message not sent but no error shown
**Cause:** HTML parsing error or message format issue

**Check Server Logs:**
```
Look for: "Telegram Response:" in terminal logs
```

**Solution:**
- Message might contain invalid HTML tags
- Check console for detailed error message

## Format Requirements

### Chat ID Format
- **Group Chat:** Negative number, e.g., `-1003819764874`
- **Private Chat:** User's telegram user ID or username
- Always check if it's negative for groups

### Message Format
- Uses HTML parsing mode
- Valid tags: `<b>`, `<i>`, `<u>`, `<code>`, `<a href="...">text</a>`
- Invalid HTML will cause error 400

## Testing the Notification Feature

### After Setup:

1. **Test via API Endpoint:**
```bash
curl -X GET http://localhost:8080/api/telegram/test
```

2. **Test via UI:**
   - Add a new worker
   - Check browser console for: `✅ Telegram notification sent successfully`
   - Check Telegram group for message
   - If error, see browser console for details

3. **Check Server Logs:**
```
Look for these patterns:
📤 Sending Telegram message to chat...
📥 Telegram Response Status: 200
✅ Telegram message sent successfully
```

## Error Response Codes

| Code | Meaning | Solution |
|------|---------|----------|
| 400 | Bad Request | Check chat ID format and message HTML |
| 401 | Unauthorized | Check bot token validity |
| 404 | Not Found | Bot not in group, or invalid chat ID |
| 429 | Too Many Requests | Rate limited - wait before retrying |

## Debugging Steps

1. **Check Environment Variables:**
   - Restart dev server after editing `.env.local`
   - Verify values don't have quotes or spaces

2. **Check Server Logs:**
   - Run dev server with: `npm run dev`
   - Watch terminal for Telegram-related logs

3. **Check Browser Console:**
   - Open DevTools (F12)
   - Go to Console tab
   - Look for `📤 Sending Telegram notification`
   - Check for error messages

4. **Test Manually:**
   ```bash
   curl -X POST http://localhost:8080/api/telegram/notify \
     -H "Content-Type: application/json" \
     -d '{"message":"<b>Test Message</b>"}'
   ```

## Configuration Checklist

- [ ] `.env.local` file exists in project root
- [ ] `TELEGRAM_BOT_TOKEN` is set correctly
- [ ] `TELEGRAM_CHAT_ID` is set correctly (negative for groups)
- [ ] Bot is added to Telegram group
- [ ] Bot has "Send messages" permission in group
- [ ] Dev server was restarted after changing `.env.local`
- [ ] Test endpoint returns success: `GET /api/telegram/test`

## File Locations

- **Environment Config:** `.env.local` (root of project)
- **Server Code:** `server/routes/telegram.ts`
- **Client Code:** `client/utils/telegramNotifications.ts`
- **Integration:** `client/pages/Workers.tsx` (lines 1553-1564 and 1303-1319)

## Next Steps if Still Having Issues

1. Run: `npm run dev` (see full logs)
2. Open: `http://localhost:8080/api/telegram/test` (in browser)
3. Check Telegram group - you should see a test message
4. If test works, check browser console when adding a worker
5. If test fails, note the error code and check table above
