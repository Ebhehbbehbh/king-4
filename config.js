// إعدادات البوت
module.exports = {
    // إعدادات البوت
    bot: {
        token: process.env.BOT_TOKEN || 'YOUR_BOT_TOKEN_HERE',
        options: {
            polling: true
        }
    },

    // إعدادات السيرفر
    server: {
        port: process.env.PORT || 3000,
        host: '0.0.0.0'
    },

    // إعدادات المشرفين
    admins: [
        process.env.ADMIN_CHAT_ID || 'YOUR_CHAT_ID_HERE'
    ],

    // إعدادات قاعدة البيانات (يمكن تطويرها لاحقاً)
    database: {
        // يمكن إضافة إعدادات قاعدة البيانات هنا
    },

    // إعدادات البث
    broadcast: {
        maxLength: 1000,
        cooldown: 30000 // 30 ثانية
    },

    // الإعدادات العامة
    settings: {
        maxUsers: 10000,
        maxMessagesPerUser: 1000,
        autoCleanup: true,
        cleanupInterval: 3600000 // ساعة واحدة
    }
};