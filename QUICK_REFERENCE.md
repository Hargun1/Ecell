# ⚡ Quick Reference Card

## ONE COMMAND TO START EVERYTHING

```bash
npm start
```

## ONE COMMAND TO STOP EVERYTHING

Press `Ctrl+C` in the terminal where `npm start` is running

## ONE COMMAND TO KILL ALL PORTS

```bash
npm run kill-all
```

---

## 🌐 URLs After Starting

| Service | URL |
|---------|-----|
| **Main Application** | http://localhost:5173 |
| **Advanced Terminal** | http://localhost:3000 |
| Main Backend API | http://localhost:5000 |
| Terminal Backend API | http://localhost:3001 |

---

## 🎯 How to Use Advanced Terminal

1. ✅ Run `npm start` from root directory
2. ✅ Wait ~30-60 seconds for all services to start
3. ✅ Open http://localhost:5173 in browser
4. ✅ Login to your application
5. ✅ Go to **Quick Actions** page
6. ✅ Click green **"Open Advanced Terminal"** button
7. ✅ Terminal opens in new window! 🚀

---

## 🔧 Common Tasks

### Start Everything
```bash
npm start
```

### Stop Everything
`Ctrl+C` in the terminal

### Clean Restart
```bash
npm run kill-all
npm start
```

### Check What's Running
```bash
# Windows
Get-NetTCPConnection -LocalPort 5000,5173,3000,3001 -State Listen

# Linux/Mac
lsof -i :5000,5173,3000,3001
```

---

## 🐛 Quick Troubleshooting

### Services won't start?
```bash
npm run kill-all
npm start
```

### One service fails?
- Check the colored output for error messages
- Each service has its own color in the terminal
- Wait longer - some services take time to compile

### Can't access in browser?
- Wait 60 seconds after running `npm start`
- Check if all 4 services show "RUNNING" status
- Clear browser cache and try again

---

## 📝 Notes

- **First time?** Wait up to 2 minutes for all services to fully start
- **Development mode** - Changes to code will auto-reload
- **Background processes** - All services run from one terminal
- **Clean shutdown** - Always use `Ctrl+C` to stop properly

---

## 🎊 That's It!

You now have:
- ✅ Single command to start everything
- ✅ Single command to stop everything  
- ✅ Single command to clean ports
- ✅ All services managed together
- ✅ Color-coded output for easy debugging

**Just run:** `npm start` and you're good to go! 🚀
