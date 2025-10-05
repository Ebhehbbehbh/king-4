const TelegramBot = require('node-telegram-bot-api');
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const moment = require('moment');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// ════════════════════════════════════════════════════
// ██████████████████████████████████████████████████
// ██        ضع معلومات البوت هنا بالأسفل        ██
// ██████████████████████████████████████████████████

const PORT = process.env.PORT || 3000;

// 🔑 ضع توكن البوت هنا بين علامتي التنصيص
const BOT_TOKEN = '8209265822:AAHY3qWox6vmKvv4Er8RSy_gsV2_o8MrK6E';

// 👤 ضع الأيدي الخاص بك هنا (رقم الشات)
const ADMIN_CHAT_ID = '7604667042';

// ██████████████████████████████████████████████████
// ██        انتهى مكان وضع المعلومات          ██
// ██████████████████████████████████████████████████
// ════════════════════════════════════════════════════

// تهيئة البوت
const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// تخزين البيانات
let botStats = {
  startTime: new Date(),
  totalUsers: 0,
  totalMessages: 0,
  activeCommands: {}
};

let connectedUsers = new Map();

// خدمة الملفات الثابتة
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// الراوت الأساسي
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// API للإحصائيات
app.get('/api/stats', (req, res) => {
  res.json({
    uptime: moment(botStats.startTime).fromNow(),
    totalUsers: botStats.totalUsers,
    totalMessages: botStats.totalMessages,
    activeUsers: connectedUsers.size,
    commands: botStats.activeCommands
  });
});

// أوامر البوت
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const userName = msg.from.first_name;
  
  if (!connectedUsers.has(chatId)) {
    connectedUsers.set(chatId, {
      id: chatId,
      name: userName,
      joinDate: new Date(),
      messageCount: 0
    });
    botStats.totalUsers++;
  }

  botStats.totalMessages++;
  botStats.activeCommands['/start'] = (botStats.activeCommands['/start'] || 0) + 1;

  const welcomeMsg = `🎉 أهلاً بك ${userName}!

🤖 *البوت الاحترافي الجديد*

📊 *الأوامر المتاحة:*
/start - بدء البوت
/help - المساعدة
/stats - الإحصائيات
/admin - لوحة التحكم

⚡ *مميزات البوت:*
• واجهة ويب احترافية
• إحصائيات حية
• إدارة مستخدمين`;

  bot.sendMessage(chatId, welcomeMsg, { parse_mode: 'Markdown' });
  
  // إرسال تحديث للواجهة
  io.emit('userUpdate', {
    users: Array.from(connectedUsers.values()),
    stats: botStats
  });
});

bot.onText(/\/help/, (msg) => {
  const chatId = msg.chat.id;
  botStats.totalMessages++;
  botStats.activeCommands['/help'] = (botStats.activeCommands['/help'] || 0) + 1;

  const helpMsg = `📖 *دليل الأوامر*

/start - بدء البوت والترحيب
/help - عرض هذه المساعدة
/stats - إحصائيات البوت

🔧 *لوحة التحكم:*
يمكنك الوصول للواجهة الإدارية عبر الرابط:
https://your-domain.com/`;

  bot.sendMessage(chatId, helpMsg, { parse_mode: 'Markdown' });
});

bot.onText(/\/stats/, (msg) => {
  const chatId = msg.chat.id;
  botStats.totalMessages++;
  botStats.activeCommands['/stats'] = (botStats.activeCommands['/stats'] || 0) + 1;

  const statsMsg = `📊 *إحصائيات البوت*

👥 المستخدمين: ${botStats.totalUsers}
💬 الرسائل: ${botStats.totalMessages}
🕐 التشغيل: ${moment(botStats.startTime).fromNow()}
🔧 الأوامر النشطة: ${Object.keys(botStats.activeCommands).length}

⚡ البوت يعمل بكفاءة!`;

  bot.sendMessage(chatId, statsMsg, { parse_mode: 'Markdown' });
});

// أمر البث (للمشرفين فقط)
bot.onText(/\/broadcast (.+)/, (msg, match) => {
  const chatId = msg.chat.id;
  const broadcastMessage = match[1];

  // التحقق إذا كان المستخدم مشرف
  if (chatId === 7604667042) { // ✅ تأكد أن الرقم نفسه فوق
    bot.sendMessage(chatId, '🔄 جاري بث الرسالة...');
    
    let sentCount = 0;
    let errorCount = 0;
    
    connectedUsers.forEach((user, userId) => {
      bot.sendMessage(userId, `📢 *بث عام:*\n\n${broadcastMessage}`, { parse_mode: 'Markdown' })
        .then(() => {
          sentCount++;
        })
        .catch(err => {
          errorCount++;
          console.log('فشل إرسال:', err);
        });
    });

    // إرسال تقرير البث
    setTimeout(() => {
      bot.sendMessage(chatId, `✅ تم البث بنجاح:\n\n👥 ${sentCount} مستخدم\n❌ ${errorCount} فشل`);
    }, 3000);
  } else {
    bot.sendMessage(chatId, '❌ هذا الأمر للمشرفين فقط!');
  }
});

// معالجة جميع الرسائل
bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  
  if (msg.text && !msg.text.startsWith('/')) {
    botStats.totalMessages++;
    
    // تحديث إحصائيات المستخدم
    if (connectedUsers.has(chatId)) {
      const user = connectedUsers.get(chatId);
      user.messageCount++;
      user.lastActivity = new Date();
    }

    // إرسال تحديث للواجهة
    io.emit('newMessage', {
      user: msg.from.first_name,
      message: msg.text,
      timestamp: new Date()
    });
  }
});

// WebSocket للواجهة الحية
io.on('connection', (socket) => {
  console.log('👤 مستخدم متصل بالواجهة');
  
  socket.emit('initialData', {
    users: Array.from(connectedUsers.values()),
    stats: botStats
  });

  socket.on('disconnect', () => {
    console.log('👤 مستخدم مغادر من الواجهة');
  });
});

// تشغيل السيرفر
server.listen(PORT, () => {
  console.log(`🚀 السيرفر شغال على البورت ${PORT}`);
  console.log(`📊 لوحة التحكم: http://localhost:${PORT}`);
  console.log(`🤖 البوت جاهز للاستخدام!`);
});

// معالجة الأخطاء
bot.on('error', (error) => {
  console.log('❌ خطأ في البوت:', error);
});

process.on('uncaughtException', (error) => {
  console.log('❌ خطأ غير متوقع:', error);
});