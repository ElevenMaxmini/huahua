var LEADERBOARD_KEY = 'huahua_score';
var lastMessage = null;
var cachedEntries = [];
var loading = false;
var avatarCache = Object.create(null);

function getCanvas() {
    if (typeof sharedCanvas !== 'undefined') {
        return sharedCanvas;
    }
    if (typeof wx !== 'undefined' && typeof wx.getSharedCanvas === 'function') {
        return wx.getSharedCanvas();
    }
    return null;
}

function getContext() {
    var canvas = getCanvas();
    if (!canvas || typeof canvas.getContext !== 'function') {
        return null;
    }
    return canvas.getContext('2d');
}

function safeParseRecord(value) {
    if (!value || typeof value !== 'string') {
        return null;
    }
    try {
        var parsed = JSON.parse(value);
        if (!parsed || typeof parsed.score !== 'number') {
            return null;
        }
        return parsed;
    } catch (error) {
        return null;
    }
}

function normalizeCloudEntry(entry) {
    var kvList = entry && entry.KVDataList ? entry.KVDataList : [];
    var kv = null;
    for (var i = 0; i < kvList.length; i += 1) {
        if (kvList[i] && kvList[i].key === LEADERBOARD_KEY) {
            kv = kvList[i];
            break;
        }
    }
    var record = safeParseRecord(kv && kv.value);
    if (!record) {
        return null;
    }
    return {
        openId: record.openId || entry.openid || entry.openId || '',
        name: record.nickName || entry.nickname || '\u5fae\u4fe1\u73a9\u5bb6',
        avatarUrl: entry.avatarUrl || '',
        score: record.score,
        level: typeof record.level === 'number' ? record.level : 1,
        stars: typeof record.stars === 'number' ? record.stars : 0,
        gardenLit: typeof record.gardenLit === 'number' ? record.gardenLit : 0,
        flowers: typeof record.flowers === 'number' ? record.flowers : 0,
        updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : 0,
    };
}

function normalizeFallbackEntry(entry) {
    return {
        openId: entry.openId || '',
        name: entry.name || '\u5fae\u4fe1\u73a9\u5bb6',
        avatarUrl: '',
        score: typeof entry.score === 'number' ? entry.score : 0,
        level: typeof entry.level === 'number' ? entry.level : 1,
        stars: typeof entry.stars === 'number' ? entry.stars : 0,
        gardenLit: typeof entry.gardenLit === 'number' ? entry.gardenLit : 0,
        flowers: typeof entry.flowers === 'number' ? entry.flowers : 0,
        updatedAt: 0,
        isPlayer: !!entry.isPlayer,
    };
}

function rankEntries(entries, playerOpenId) {
    var dedupedMap = Object.create(null);
    entries.forEach(function (entry, index) {
        if (!entry || typeof entry.score !== 'number') {
            return;
        }
        var rawId = entry.openId ? String(entry.openId) : '';
        var dedupeKey = rawId || 'fallback-' + index;
        var existing = dedupedMap[dedupeKey];
        if (!existing || entry.score > existing.score || (entry.score === existing.score && entry.updatedAt > existing.updatedAt)) {
            dedupedMap[dedupeKey] = entry;
        }
    });
    return Object.keys(dedupedMap)
        .map(function (key) {
            return dedupedMap[key];
        })
        .filter(function (entry) {
            return entry && typeof entry.score === 'number';
        })
        .sort(function (a, b) {
            if (b.score !== a.score) {
                return b.score - a.score;
            }
            if (b.level !== a.level) {
                return b.level - a.level;
            }
            return b.updatedAt - a.updatedAt;
        })
        .slice(0, 20)
        .map(function (entry, index) {
            entry.rank = index + 1;
            entry.isPlayer = entry.isPlayer || (!!playerOpenId && entry.openId === playerOpenId);
            return entry;
        });
}

function clearCanvas(ctx) {
    var canvas = getCanvas();
    if (!ctx || !canvas) {
        return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function roundRect(ctx, x, y, width, height, radius) {
    var r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function fillRoundRect(ctx, x, y, width, height, radius, fill, stroke) {
    roundRect(ctx, x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

function drawText(ctx, text, x, y, size, color, align, weight) {
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.font = (weight || 'normal') + ' ' + size + 'px sans-serif';
    ctx.fillText(String(text), x, y);
}

function drawAvatar(ctx, entry, x, y, size, fill, stroke) {
    var radius = size / 2;
    fillRoundRect(ctx, x - radius, y - radius, size, size, radius, fill, stroke);
    var name = entry && entry.name ? String(entry.name) : '';
    var avatarUrl = entry && entry.avatarUrl ? String(entry.avatarUrl) : '';
    var cached = avatarUrl ? avatarCache[avatarUrl] : null;
    if (cached && cached.loaded && cached.image) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(cached.image, x - radius, y - radius, size, size);
        ctx.restore();
        return;
    }
    drawText(ctx, name ? name.slice(0, 1) : '', x, y + 1, 14, '#8e774f', 'center', '700');
    if (!avatarUrl || cached || typeof wx === 'undefined' || typeof wx.createImage !== 'function') {
        return;
    }
    var image = wx.createImage();
    avatarCache[avatarUrl] = { loaded: false, image: image };
    image.onload = function () {
        avatarCache[avatarUrl].loaded = true;
        if (lastMessage) {
            drawLeaderboard(cachedEntries, lastMessage);
        }
    };
    image.onerror = function () {
        avatarCache[avatarUrl].loaded = false;
    };
    image.src = avatarUrl;
}

function drawPlaceholderRow(ctx, x, y, width, height, rank) {
    fillRoundRect(ctx, x, y, width, height, Math.min(22, height / 2), '#fbf6ef', '#e7dccb');
    fillRoundRect(ctx, x + 12, y + height / 2 - 17, 34, 34, 17, '#f2eee6', '#dfd3c2');
    drawText(ctx, '#' + rank, x + 29, y + height / 2, 15, '#746858', 'center', '700');
    drawText(ctx, '\u672a\u4e0a\u699c\u597d\u53cb', x + 60, y + height * 0.42, 16, '#8d7e6c', 'left', '700');
    drawText(ctx, '\u9080\u8bf7\u597d\u53cb\u4e00\u8d77\u70b9\u4eae\u82b1\u623f', x + 60, y + height * 0.7, 12, '#b0a18f', 'left', 'normal');
}

function drawEmpty(ctx, width, height, message) {
    clearCanvas(ctx);
    drawText(ctx, message || '\u6682\u65e0\u597d\u53cb\u6392\u884c', width / 2, height / 2 - 10, 20, '#6f6254', 'center', '600');
    drawText(ctx, '\u9080\u8bf7\u597d\u53cb\u4e00\u8d77\u70b9\u4eae\u82b1\u623f', width / 2, height / 2 + 22, 14, '#9b8b78', 'center', 'normal');
}

function drawLeaderboard(entries, message) {
    var canvas = getCanvas();
    var ctx = getContext();
    if (!canvas || !ctx) {
        return;
    }
    var viewSize = message && message.viewSize ? message.viewSize : null;
    var layoutWidth = viewSize && viewSize.width > 0 ? Math.max(1, Math.round(viewSize.width)) : canvas.width;
    var layoutHeight = viewSize && viewSize.height > 0 ? Math.max(1, Math.round(viewSize.height)) : canvas.height;
    var scaleX = layoutWidth > 0 ? canvas.width / layoutWidth : 1;
    var scaleY = layoutHeight > 0 ? canvas.height / layoutHeight : 1;
    clearCanvas(ctx);
    var ranked = rankEntries(entries, message && message.playerOpenId);
    ctx.save();
    if (scaleX !== 1 || scaleY !== 1) {
        ctx.scale(scaleX, scaleY);
    }
    if (ranked.length === 0) {
        drawEmpty(ctx, layoutWidth, layoutHeight, loading ? '\u6b63\u5728\u8bfb\u53d6\u6392\u884c\u699c' : '\u6682\u65e0\u699c\u5355\u6570\u636e');
        ctx.restore();
        return;
    }

    var width = layoutWidth;
    var height = layoutHeight;
    var padding = Math.max(10, Math.round(width * 0.022));
    var gap = Math.max(7, Math.round(height * 0.016));
    var rowHeight = Math.min(92, Math.floor((height - padding * 2 - gap * 4) / 5));
    var top = padding;
    var rowWidth = width - padding * 2;

    for (var index = 0; index < 5; index += 1) {
        var entry = ranked[index] || null;
        var y = top + index * (rowHeight + gap);
        if (!entry) {
            drawPlaceholderRow(ctx, padding, y, rowWidth, rowHeight, index + 1);
            continue;
        }
        var isFirst = entry.rank === 1;
        var isPlayer = !!entry.isPlayer;
        fillRoundRect(
            ctx,
            padding,
            y,
            rowWidth,
            rowHeight,
            Math.min(22, rowHeight / 2),
            isFirst ? '#fff1c8' : isPlayer ? '#edf7ff' : '#fbf6ef',
            isFirst ? '#dfbd64' : isPlayer ? '#a6c9e4' : '#e7dccb'
        );
        drawAvatar(ctx, entry, padding + 29, y + rowHeight / 2, 34, isFirst ? '#ffd76a' : '#f2eee6', isFirst ? '#d8a33c' : '#dfd3c2');
        drawText(ctx, '#' + entry.rank, padding + 60, y + rowHeight * 0.22, 11, isFirst ? '#a66f20' : '#746858', 'left', '700');
        drawText(ctx, entry.name, padding + 60, y + rowHeight * 0.42, 18, isPlayer ? '#4386c9' : '#453b31', 'left', '700');
        drawText(
            ctx,
            '\u4e3b\u7ebf ' + entry.level + '  \u661f\u7ea7 ' + entry.stars + '  \u82b1\u56ed ' + entry.gardenLit,
            padding + 60,
            y + rowHeight * 0.72,
            13,
            '#8c7d6b',
            'left',
            'normal'
        );
        drawText(ctx, entry.score, padding + rowWidth - 14, y + rowHeight / 2, 17, '#a66f20', 'right', '700');
    }
    ctx.restore();
}

function requestFriendLeaderboard(message) {
    if (loading) {
        drawLeaderboard(cachedEntries, message);
        return;
    }
    if (typeof wx === 'undefined' || typeof wx.getFriendCloudStorage !== 'function') {
        cachedEntries = (message.fallbackEntries || []).map(normalizeFallbackEntry);
        drawLeaderboard(cachedEntries, message);
        return;
    }

    loading = true;
    drawLeaderboard(cachedEntries, message);
    wx.getFriendCloudStorage({
        keyList: message.keyList || [LEADERBOARD_KEY],
        success: function (result) {
            var data = result && result.data ? result.data : [];
            cachedEntries = data.map(normalizeCloudEntry).filter(Boolean);
            loading = false;
            drawLeaderboard(cachedEntries, message);
        },
        fail: function () {
            cachedEntries = (message.fallbackEntries || []).map(normalizeFallbackEntry);
            loading = false;
            drawLeaderboard(cachedEntries, message);
        },
    });
}

function handleMessage(message) {
    if (!message || message.scope !== 'huahua-leaderboard') {
        return;
    }
    lastMessage = message;
    if (message.type === 'hide') {
        clearCanvas(getContext());
        return;
    }
    if (message.type === 'render' || message.type === 'refresh') {
        requestFriendLeaderboard(message);
    }
}

if (typeof wx !== 'undefined' && typeof wx.onMessage === 'function') {
    wx.onMessage(handleMessage);
}

var ctx = getContext();
if (ctx) {
    drawEmpty(ctx, getCanvas().width, getCanvas().height, '\u6b63\u5728\u8bfb\u53d6\u597d\u53cb\u6392\u884c');
}
