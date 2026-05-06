var LEADERBOARD_KEY = 'huahua_score';
var lastMessage = null;
var cachedEntries = [];
var loading = false;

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
        name: record.nickName || entry.nickname || '微信玩家',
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
        name: entry.name || '微信玩家',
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
    return entries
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

function drawEmpty(ctx, width, height, message) {
    clearCanvas(ctx);
    drawText(ctx, message || '暂无好友排行', width / 2, height / 2 - 10, 20, '#6f6254', 'center', '600');
    drawText(ctx, '邀请好友一起点亮花房', width / 2, height / 2 + 22, 14, '#9b8b78', 'center', 'normal');
}

function drawLeaderboard(entries, message) {
    var canvas = getCanvas();
    var ctx = getContext();
    if (!canvas || !ctx) {
        return;
    }
    var viewSize = message && message.viewSize ? message.viewSize : null;
    if (viewSize && viewSize.width > 0 && viewSize.height > 0) {
        var nextWidth = Math.max(1, Math.round(viewSize.width));
        var nextHeight = Math.max(1, Math.round(viewSize.height));
        if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
            canvas.width = nextWidth;
            canvas.height = nextHeight;
            ctx = getContext();
            if (!ctx) {
                return;
            }
        }
    }
    clearCanvas(ctx);
    var ranked = rankEntries(entries, message && message.playerOpenId);
    if (ranked.length === 0) {
        drawEmpty(ctx, canvas.width, canvas.height, loading ? '正在读取好友排行' : '暂无好友排行');
        return;
    }

    var width = canvas.width;
    var height = canvas.height;
    var padding = Math.max(16, Math.round(width * 0.035));
    var gap = Math.max(8, Math.round(height * 0.018));
    var rowHeight = Math.min(92, Math.floor((height - padding * 2 - gap * 4) / 5));
    var top = padding;
    var rowWidth = width - padding * 2;

    ranked.slice(0, 5).forEach(function (entry, index) {
        var y = top + index * (rowHeight + gap);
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
            isFirst ? '#dfbd64' : isPlayer ? '#a6c9e4' : '#e7dccb',
        );
        fillRoundRect(ctx, padding + 12, y + rowHeight / 2 - 17, 34, 34, 17, isFirst ? '#ffd76a' : '#f2eee6', isFirst ? '#d8a33c' : '#dfd3c2');
        drawText(ctx, '#' + entry.rank, padding + 29, y + rowHeight / 2, 15, isFirst ? '#5f4320' : '#746858', 'center', '700');
        drawText(ctx, entry.name, padding + 60, y + rowHeight * 0.35, 18, isPlayer ? '#4386c9' : '#453b31', 'left', '700');
        drawText(
            ctx,
            '主线' + entry.level + '  星' + entry.stars + '  花园' + entry.gardenLit,
            padding + 60,
            y + rowHeight * 0.68,
            13,
            '#8c7d6b',
            'left',
            'normal',
        );
        drawText(ctx, entry.score, padding + rowWidth - 18, y + rowHeight / 2, 17, '#a66f20', 'right', '700');
    });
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
    drawEmpty(ctx, getCanvas().width, getCanvas().height, '正在读取好友排行');
}
