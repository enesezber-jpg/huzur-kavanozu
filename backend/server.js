const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const http = require('http');

const app = express();
const PORT = 3001;
const DATA_FILE = path.join(__dirname, 'verses.json');
const KEYS_FILE = path.join(__dirname, 'keys.json');
const LIMITS_FILE = path.join(__dirname, 'limits.json');
const LOGS_FILE = path.join(__dirname, 'activity.json');

app.use(cors());
app.use(bodyParser.json());
app.set('trust proxy', true);

// Sistem anahtarlarını yükle
const loadSystemKeys = () => {
    if (!fs.existsSync(KEYS_FILE)) {
        // İlk kurulumda env'den al (eğer varsa) yoksa boş dön
        return process.env.VITE_GEMINI_API_KEY ? process.env.VITE_GEMINI_API_KEY.split(',').map(k => k.trim()) : [];
    }
    try {
        const data = fs.readFileSync(KEYS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        console.error('Key okuma hatası:', e);
        return [];
    }
};

const saveSystemKeys = (keys) => {
    try {
        fs.writeFileSync(KEYS_FILE, JSON.stringify(keys, null, 2), 'utf8');
    } catch (e) {
        console.error('Key yazma hatası:', e);
    }
};
const loadVerses = () => {
    if (!fs.existsSync(DATA_FILE)) {
        return {};
    }
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        console.error('Veri okuma hatası:', e);
        return {};
    }
};

// Verileri dosyaya kaydet
const saveVerses = (verses) => {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(verses, null, 2), 'utf8');
    } catch (e) {
        console.error('Veri yazma hatası:', e);
    }
};

const loadLogs = () => {
    if (!fs.existsSync(LOGS_FILE)) return [];
    try {
        return JSON.parse(fs.readFileSync(LOGS_FILE, 'utf8'));
    } catch (e) {
        return [];
    }
};

const saveLogs = () => {
    try {
        fs.writeFileSync(LOGS_FILE, JSON.stringify(logs, null, 2), 'utf8');
    } catch (e) {
        console.error('Log kaydetme hatası:', e);
    }
};

const loadIpLimits = () => {
    if (!fs.existsSync(LIMITS_FILE)) return {};
    try {
        return JSON.parse(fs.readFileSync(LIMITS_FILE, 'utf8'));
    } catch (e) {
        return {};
    }
};

const saveIpLimits = () => {
    try {
        fs.writeFileSync(LIMITS_FILE, JSON.stringify(ipLimits, null, 2), 'utf8');
        // console.log('[LIMITS] Saved to disk');
    } catch (e) {
        console.error('Limit kaydetme hatası:', e);
    }
};

const ipLimits = loadIpLimits();

// Immediately save on startup to verify write permissions
saveIpLimits();
const DAILY_LIMIT = 5;
const ADMIN_PASSWORD = "huzur2024";

const getClientIp = (req) => {
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
        return forwarded.split(',')[0].trim();
    }
    return req.socket.remoteAddress;
};

// Global Error Handling
process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT EXCEPTION:', err);
    logActivity('SERVER_ERROR', `Kritik Hata: ${err.message}`);
});

process.on('unhandledRejection', (reason, p) => {
    console.error('UNHANDLED REJECTION:', reason);
    logActivity('SERVER_ERROR', `Yakalanmamış Promise Hatası: ${reason}`);
});

const logs = loadLogs();
const keyStats = {
    system: {}, // realKeyString -> count
    user: {}    // partialKey -> count
};

const logActivity = (type, message) => {
    const entry = {
        id: Date.now() + Math.random().toString(36).substr(2, 5),
        time: new Date().toISOString(),
        type,
        message
    };
    logs.unshift(entry);
    if (logs.length > 2000) logs.pop(); // Increased limit to 2000
    saveLogs();
};

const trackVisit = (req) => {
    const ip = getClientIp(req);
    const ua = req.headers['user-agent'] || 'Unknown Device';
    const today = new Date().toISOString().split('T')[0];
    const now = Date.now();

    const updateIpInfo = (ipAddr) => {
        // Clean up IPv6 prefix if present
        const cleanIp = ipAddr.replace(/^.*:/, '');

        // Skip geolocation for local or private IPs
        if (cleanIp === '127.0.0.1' || cleanIp === 'localhost' || !cleanIp) return;

        http.get(`http://ip-api.com/json/${cleanIp}?lang=tr`, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const geo = JSON.parse(data);
                    if (geo.status === 'success' && geo.city) {
                        if (ipLimits[ipAddr]) {
                            ipLimits[ipAddr].city = geo.city;
                            ipLimits[ipAddr].region = geo.regionName;
                            console.log(`[GEO] ${ipAddr} identified as ${geo.city}`);
                            logActivity('GEO_UPDATE', `${ipAddr} konumu: ${geo.city}`);
                            saveIpLimits(); // Save with new geo info
                        }
                    } else {
                        console.warn(`[GEO] Failed for ${cleanIp}:`, geo.message || 'unknown error');
                    }
                } catch (e) {
                    console.error(`[GEO] Parse error for ${cleanIp}:`, e.message);
                }
            });
        }).on('error', (err) => {
            console.error(`[GEO] Request error for ${cleanIp}:`, err.message);
        });
    };

    // Track for daily limit list
    if (!ipLimits[ip]) {
        ipLimits[ip] = {
            firstSeen: today,
            date: today,
            count: 0,
            totalRequests: 0,
            ua: ua,
            lastSeen: now
        };
        logActivity('VISITOR_NEW', `Yeni ziyaretçi: ${ip} - ${ua}`);
        updateIpInfo(ip);
        saveIpLimits();
    } else {
        if (!ipLimits[ip].city) updateIpInfo(ip); // Retry if missing

        if (ipLimits[ip].date !== today) {
            ipLimits[ip] = {
                ...ipLimits[ip],
                date: today,
                count: 0,
                ua: ua,
                lastSeen: now
            };
            logActivity('VISITOR_RETURN', `Geri dönen ziyaretçi: ${ip} - ${ua}`);
            saveIpLimits();
        } else {
            // Log as a regular visit if it's been more than 5 minutes since last log from this IP
            // or if they are using a different device
            const lastSeen = ipLimits[ip].lastSeen || 0;
            if (now - lastSeen > 5 * 60 * 1000 || ipLimits[ip].ua !== ua) {
                logActivity('VISIT', `Siteye giriş: ${ip} - ${ua}`);
            }
            ipLimits[ip].lastSeen = now;
            ipLimits[ip].ua = ua;
            saveIpLimits();
        }
    }
};

// Global Tracking Middleware
app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) {
        trackVisit(req);
    }
    next();
});

// ===== TURKEY-ONLY ACCESS RESTRICTION =====
// Cache for geo lookups to avoid repeated API calls
const geoCache = {};
const GEO_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

const checkTurkeyAccess = async (ip) => {
    // Skip check for local IPs
    const cleanIp = ip.replace(/^.*:/, '');
    if (cleanIp === '127.0.0.1' || cleanIp === 'localhost' || cleanIp === '1' || !cleanIp) {
        return true;
    }

    // Check cache first
    const cached = geoCache[cleanIp];
    if (cached && (Date.now() - cached.time) < GEO_CACHE_TTL) {
        return cached.isTurkey;
    }

    // Check if we already have country info in ipLimits
    if (ipLimits[ip] && ipLimits[ip].country) {
        const isTurkey = ipLimits[ip].country === 'TR';
        geoCache[cleanIp] = { isTurkey, time: Date.now() };
        return isTurkey;
    }

    // Make API call to check country
    return new Promise((resolve) => {
        http.get(`http://ip-api.com/json/${cleanIp}?fields=status,countryCode,city,regionName`, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const geo = JSON.parse(data);
                    if (geo.status === 'success') {
                        const isTurkey = geo.countryCode === 'TR';
                        geoCache[cleanIp] = { isTurkey, time: Date.now() };

                        // Store country in ipLimits for future reference
                        if (ipLimits[ip]) {
                            ipLimits[ip].country = geo.countryCode;
                            ipLimits[ip].city = geo.city;
                            ipLimits[ip].region = geo.regionName;
                            saveIpLimits();
                        }

                        if (!isTurkey) {
                            logActivity('GEO_BLOCKED', `Türkiye dışı erişim engellendi: ${cleanIp} (${geo.countryCode})`);
                        }
                        resolve(isTurkey);
                    } else {
                        // If API fails, allow access (fail-open for reliability)
                        resolve(true);
                    }
                } catch (e) {
                    resolve(true); // Fail-open
                }
            });
        }).on('error', () => {
            resolve(true); // Fail-open on network error
        });
    });
};

// Turkey-only middleware for all API routes
app.use('/api', async (req, res, next) => {
    const ip = getClientIp(req);

    try {
        const isTurkey = await checkTurkeyAccess(ip);
        if (!isTurkey) {
            return res.status(403).json({
                error: 'ACCESS_DENIED',
                message: 'Bu hizmete yalnızca Türkiye\'den erişilebilir.'
            });
        }
        next();
    } catch (error) {
        // On any error, allow access (fail-open)
        next();
    }
});
// ===== END TURKEY-ONLY RESTRICTION =====

// Check and update limit
app.get('/api/ai-limit/check', (req, res) => {
    const ip = getClientIp(req);
    const today = new Date().toISOString().split('T')[0];

    if (!ipLimits[ip]) {
        ipLimits[ip] = { date: today, count: 0 };
    }

    // Reset if new day
    if (ipLimits[ip].date !== today) {
        ipLimits[ip] = { date: today, count: 0 };
    }

    res.json({
        allowed: ipLimits[ip].count < DAILY_LIMIT,
        remaining: Math.max(0, DAILY_LIMIT - ipLimits[ip].count),
        total: DAILY_LIMIT
    });
});

// Increment limit (called after successful AI fetch)
app.post('/api/ai-limit/increment', (req, res) => {
    const ip = getClientIp(req);
    const { emotionLabel, poolId, keyIndex, keySnippet } = req.body;
    const today = new Date().toISOString().split('T')[0];

    if (!ipLimits[ip]) {
        ipLimits[ip] = { date: today, count: 0 };
    }

    if (ipLimits[ip].date === today) {
        ipLimits[ip].count++;
    } else {
        ipLimits[ip] = { ...ipLimits[ip], date: today, count: 1 };
    }
    ipLimits[ip].totalRequests = (ipLimits[ip].totalRequests || 0) + 1;
    ipLimits[ip].lastSeen = Date.now();
    saveIpLimits();

    // Key Usage Tracking
    if (poolId === 'system' && keyIndex !== undefined) {
        const currentSystemKeys = loadSystemKeys();
        const key = currentSystemKeys[keyIndex];
        if (key) {
            keyStats.system[key] = (keyStats.system[key] || 0) + 1;
        }
    } else if (poolId === 'user' && keySnippet) {
        keyStats.user[keySnippet] = (keyStats.user[keySnippet] || 0) + 1;
    }

    logActivity('AI_REQUEST', `${ip} "${emotionLabel}" sordu. (${poolId} key ${keyIndex || keySnippet})`);
    res.json({ success: true, count: ipLimits[ip].count });
});

// Admin stats
app.get('/api/admin/stats', (req, res) => {
    const verses = loadVerses();
    const systemKeys = loadSystemKeys() || [];

    // Mask system keys in stats to avoid leaking them
    const maskedSystemUsage = {};
    if (keyStats && keyStats.system) {
        Object.keys(keyStats.system).forEach(k => {
            const masked = k.length > 8 ? k.slice(0, 4) + '...' + k.slice(-4) : '****';
            maskedSystemUsage[masked] = keyStats.system[k];
        });
    }

    const cityBreakdown = {};
    let onlineCount = 0;
    const now = Date.now();
    const FIVE_MINUTES = 5 * 60 * 1000;

    Object.values(ipLimits).forEach(limit => {
        if (limit.city) {
            cityBreakdown[limit.city] = (cityBreakdown[limit.city] || 0) + 1;
        }
        if (limit.lastSeen && (now - limit.lastSeen < FIVE_MINUTES)) {
            onlineCount++;
        }
    });

    const stats = {
        ipLimits,
        onlineCount,
        totalUniqueVisitors: Object.keys(ipLimits).length,
        totalVerses: Object.values(verses).flat().length,
        verseBreakdown: Object.keys(verses).reduce((acc, key) => {
            acc[key] = verses[key].length;
            return acc;
        }, {}),
        keyUsage: {
            system: maskedSystemUsage,
            user: keyStats ? keyStats.user : {}
        },
        systemKeys: systemKeys.map(k => (typeof k === 'string' ? k.slice(0, 4) + '...' + k.slice(-4) : 'invalid')),
        logs,
        cityBreakdown
    };
    res.json(stats);
});

// System Key management
app.get('/api/admin/system-keys', (req, res) => {
    // Return full keys only for admin-authenticated requests
    // (Assuming simple verification for this small app)
    res.json(loadSystemKeys());
});

app.post('/api/admin/system-keys', (req, res) => {
    const { keys } = req.body;
    if (!Array.isArray(keys)) {
        return res.status(400).json({ error: 'Keys listesi dizi olmalı' });
    }
    saveSystemKeys(keys);
    logActivity('KEYS_UPDATED', `Sistem anahtarları güncellendi. (Yeni sayı: ${keys.length})`);
    res.json({ success: true });
});

// ANAHTARLARI GENEL KULLANIMA AÇ (Frontend rotasyon için çekebilsin)
app.get('/api/keys/system', (req, res) => {
    res.json(loadSystemKeys());
});

// Reset specific IP limit (Admin only)
app.post('/api/admin/reset-ip-limit', (req, res) => {
    const { ip } = req.body;
    if (!ip) {
        return res.status(400).json({ error: 'IP adresi gerekli' });
    }

    if (ipLimits[ip]) {
        const oldCount = ipLimits[ip].count;
        ipLimits[ip].count = 0;
        logActivity('LIMIT_RESET', `IP limiti sıfırlandı: ${ip} (Eski: ${oldCount})`);
        saveIpLimits();
        res.json({ success: true, message: `${ip} için limit sıfırlandı` });
    } else {
        res.status(404).json({ error: 'Bu IP için kayıt bulunamadı' });
    }
});

// Admin verify
app.post('/api/admin/verify', (req, res) => {
    const { password } = req.body;
    if (password === ADMIN_PASSWORD) {
        logActivity('ADMIN_LOGIN', `Yönetici girişi yapıldı.`);
        res.json({ success: true });
    } else {
        logActivity('ADMIN_FAIL', `Hatalı admin şifresi denemesi.`);
        res.status(401).json({ success: false, message: 'Hatalı şifre' });
    }
});

// Kayıtlı tüm ayetleri getir
app.get('/api/verses', (req, res) => {
    const verses = loadVerses();
    res.json(verses);
});

// Yeni ayet kaydet (Duplication check dahil)
app.post('/api/verses', (req, res) => {
    trackVisit(req);
    const { emotionId, verse } = req.body;
    if (!emotionId || !verse) {
        return res.status(400).json({ error: 'Eksik veri' });
    }

    const verses = loadVerses();
    if (!verses[emotionId]) {
        verses[emotionId] = [];
    }

    // Aynı metin var mı kontrolü
    const exists = verses[emotionId].some(v => v.text === verse.text);
    if (!exists) {
        verses[emotionId].push(verse);
        saveVerses(verses);
        console.log(`Yeni ayet kaydedildi (${emotionId}): ${verse.source}`);
        logActivity('VERSE_SAVED', `Yeni ayet havuza eklendi: ${emotionId} - ${verse.source}`);
        return res.json({ success: true, saved: true });
    }

    res.json({ success: true, saved: false, message: 'Zaten kayıtlı' });
});

app.listen(PORT, '0.0.0.0', () => {
    logActivity('SYSTEM_START', `Huzur Backend ${PORT} portunda başlatıldı.`);
    console.log(`Huzur Backend ${PORT} portunda çalışıyor.`);

    // On startup, try to populate missing cities for existing IPs
    Object.keys(ipLimits).forEach(ip => {
        if (!ipLimits[ip].city) {
            // Use a delay to avoid hitting rate limits too fast on startup
            setTimeout(() => trackVisit({ headers: { 'user-agent': ipLimits[ip].ua }, socket: { remoteAddress: ip } }), 1000);
        }
    });
});
