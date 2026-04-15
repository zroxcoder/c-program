# TeleCloud Storage

Serverless cloud storage solution using Telegram's infrastructure and Cloudflare's edge network.

## Features

- ✅ Unlimited Storage via Telegram Cloud
- ✅ No File Size Limits (chunking strategy bypasses 50MB limit)
- ✅ Zero Cost (100% free tier services)
- ✅ Multi-User Support with Google OAuth & Email Auth
- ✅ Encrypted Transmissions (HTTPS/TLS)
- ✅ Automatic Chunking & Reassembly
- ✅ Real-time Progress Tracking
- ✅ Responsive Dashboard Design

## Prerequisites

Before you begin, ensure you have:

1. **Node.js** (v18+) and npm/pnpm
2. **Telegram Bot Token** - Create a bot via [@BotFather](https://t.me/BotFather)
3. **Private Telegram Channel** - Create a channel and add your bot as admin
4. **Cloudflare Account** - Free tier is sufficient
5. **Google OAuth Credentials** (optional) - From [Google Cloud Console](https://console.cloud.google.com/)

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
cd telecloud-storage
npm install
```

### 2. Configure Environment Variables

Create `.env` files in both `frontend` and `worker` directories:

#### Frontend (.env)
```env
VITE_API_URL=https://your-worker.your-subdomain.workers.dev
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

#### Worker (.env)
```env
TELEGRAM_BOT_TOKEN=your-bot-token
TELEGRAM_CHANNEL_ID=@your-channel-username
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
D1_DATABASE_NAME=telecloud-db
```

### 3. Setup Cloudflare D1 Database

```bash
cd worker
npx wrangler d1 create telecloud-db
```

Update `wrangler.toml` with the database ID from the output.

Run migrations:
```bash
npx wrangler d1 execute telecloud-db --file=src/db/migrations/001_initial.sql
```

### 4. Deploy Worker

```bash
cd worker
npx wrangler deploy
```

Note the deployment URL (e.g., `https://telecloud-storage.your-subdomain.workers.dev`)

### 5. Update Frontend Configuration

Update `frontend/.env` with the worker URL:
```env
VITE_API_URL=https://telecloud-storage.your-subdomain.workers.dev
```

### 6. Build and Deploy Frontend

#### Option A: Deploy to Cloudflare Pages (Recommended)

```bash
cd frontend
npm run build
npx wrangler pages deploy dist --project-name=telecloud-frontend
```

#### Option B: Deploy to Vercel/Netlify

```bash
cd frontend
npm run build
# Upload 'dist' folder to your preferred hosting
```

### 7. Local Development

Terminal 1 - Worker:
```bash
cd worker
npm run dev
```

Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
```

## Architecture Overview

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────┐
│   Browser   │────▶│ Cloudflare   │────▶│ Cloudflare   │────▶│ Telegram │
│  (React)    │     │   Pages      │     │   Workers    │     │   Bot    │
└─────────────┘     └──────────────┘     └──────────────┘     └──────────┘
                           │                    │
                           │              ┌─────▼─────┐
                           │              │  D1 DB    │
                           │              └───────────┘
```

## File Upload Flow

1. User selects file → Browser splits into 45MB chunks
2. Each chunk uploaded to Worker API
3. Worker forwards chunks to Telegram Bot API
4. Telegram returns file_id for each chunk
5. Worker stores metadata in D1 database
6. On completion, file is available for download

## Download Flow

1. User requests file download
2. Worker queries D1 for chunk file_ids
3. Worker fetches each chunk from Telegram
4. Chunks streamed to browser
5. Browser reassembles chunks into original file

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/register` - Register new account
- `POST /api/auth/google` - Login with Google OAuth
- `POST /api/auth/logout` - Logout current session
- `POST /api/auth/refresh` - Refresh access token

### Files
- `GET /api/files` - List user's files
- `GET /api/files/:id` - Get file details
- `DELETE /api/files/:id` - Delete file
- `GET /api/files/:id/download` - Download file

### Upload
- `POST /api/upload/initiate` - Start upload session
- `POST /api/upload/chunk` - Upload file chunk
- `POST /api/upload/complete` - Complete upload
- `POST /api/upload/cancel` - Cancel upload

### User
- `GET /api/user/profile` - Get user profile
- `GET /api/user/storage` - Get storage usage

## Security Considerations

1. **Authentication**: JWT tokens with refresh rotation
2. **Authorization**: User data isolation enforced at database level
3. **Encryption**: HTTPS/TLS for all transmissions
4. **Rate Limiting**: Prevents abuse (configured per endpoint)
5. **Input Validation**: All inputs sanitized and validated

## Troubleshooting

### Common Issues

**Worker deployment fails:**
```bash
npx wrangler login
npx wrangler whoami
```

**Database errors:**
```bash
npx wrangler d1 execute telecloud-db --file=src/db/migrations/001_initial.sql --local
```

**Telegram API errors:**
- Verify bot token is correct
- Ensure bot is admin in the channel
- Check channel ID format (@channel or -100xxxxxxxxxx)

## Production Checklist

- [ ] Set strong JWT_SECRET (min 32 characters)
- [ ] Enable production mode in Cloudflare
- [ ] Configure custom domain (optional)
- [ ] Set up monitoring and alerts
- [ ] Review rate limits for expected traffic
- [ ] Test backup and recovery procedures
- [ ] Document credentials securely

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

MIT License - See LICENSE file for details

## Support

For issues and questions:
- GitHub Issues: [Create an issue](https://github.com/yourusername/telecloud-storage/issues)
- Documentation: [View docs](./docs/)

---

Built with ❤️ using Telegram + Cloudflare
