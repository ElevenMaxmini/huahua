import { Color, Graphics } from 'cc';

export function drawSunflowerArt(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    cellSize: number,
    isPreset: boolean,
    phase: number,
    bloomT: number,
    motionSpeed = 1,
    motionAmount = 1,
): void {
    const now = Date.now() * motionSpeed;
    const idleSway = Math.sin(now / 780 + phase) * cellSize * 0.02 * motionAmount;
    const idleLift = Math.sin(now / 620 + phase * 0.7) * cellSize * 0.018 * motionAmount;
    const petalBreath = Math.sin(now / 360 + phase * 1.1) * motionAmount;
    const petalBreathOpen = 0.26 + petalBreath * 0.4;
    const bloomPop = bloomT <= 0 ? 0 : Math.sin(Math.min(1, bloomT) * Math.PI);
    const bloomOpen = bloomT <= 0 ? 0 : Math.sin(Math.min(1, bloomT) * Math.PI * 0.9);
    const bloomTilt = bloomT <= 0 ? 0 : Math.sin(Math.min(1, bloomT) * Math.PI * 1.15) * 0.08;
    const anchoredFlowerSize = cellSize * 0.81;
    const flowerScale = 1.04 + bloomPop * 0.12 + petalBreath * 0.035;
    const flowerSize = anchoredFlowerSize * flowerScale;
    const headRadius = flowerSize * 0.182;
    // Keep the root planted while only the upper stem/head breathes.
    const rootY = centerY - anchoredFlowerSize * 0.38;
    const stemHeight = anchoredFlowerSize * 0.48;
    const stemTopX = centerX + idleSway;
    const stemTopY = rootY + stemHeight + idleLift + bloomPop * flowerSize * 0.06;
    const petalOrbit = headRadius * 1.14;
    const headTilt = Math.sin(now / 860 + phase * 0.8) * 0.06 * motionAmount + bloomTilt;
    const faceOuter = isPreset ? new Color(141, 78, 48, 255) : new Color(110, 59, 30, 255);
    const faceInner = isPreset ? new Color(183, 114, 67, 255) : new Color(166, 100, 44, 255);
    const petalA = isPreset ? new Color(255, 208, 102, 255) : new Color(255, 216, 78, 255);
    const petalB = new Color(255, 184, 61, 255);
    const petalStroke = new Color(216, 135, 32, 255);
    const leafA = new Color(125, 211, 112, 255);
    const leafB = new Color(144, 222, 121, 255);
    const stem = new Color(79, 168, 91, 255);
    const cheek = new Color(255, 191, 142, 80);

    graphics.fillColor = new Color(0, 0, 0, 18);
    graphics.ellipse(centerX, rootY + anchoredFlowerSize * 0.03, anchoredFlowerSize * 0.18, anchoredFlowerSize * 0.05);
    graphics.fill();

    graphics.lineWidth = Math.max(2, cellSize * 0.04);
    graphics.strokeColor = stem;
    graphics.moveTo(centerX, rootY);
    graphics.bezierCurveTo(
        centerX + idleSway * 0.2,
        rootY + flowerSize * 0.06,
        stemTopX - idleSway * 0.3,
        stemTopY - headRadius * 1.2,
        stemTopX,
        stemTopY - headRadius * 0.74,
    );
    graphics.stroke();

    graphics.fillColor = leafA;
    graphics.ellipse(
        centerX - anchoredFlowerSize * 0.135,
        rootY + anchoredFlowerSize * 0.1,
        anchoredFlowerSize * 0.128,
        anchoredFlowerSize * 0.06,
    );
    graphics.fill();
    graphics.fillColor = leafB;
    graphics.ellipse(
        centerX + anchoredFlowerSize * 0.135,
        rootY + anchoredFlowerSize * 0.155,
        anchoredFlowerSize * 0.126,
        anchoredFlowerSize * 0.058,
    );
    graphics.fill();

    for (let index = 0; index < 9; index += 1) {
        const angle = (Math.PI * 2 * index) / 9 - Math.PI * 0.5;
        const wave = petalBreathOpen + Math.sin(now / 540 + index * 0.88 + phase) * 0.24 * motionAmount + bloomOpen * 0.48;
        const orbit = petalOrbit + flowerSize * wave * 0.015;
        const px = stemTopX + Math.cos(angle + headTilt * 0.3) * orbit;
        const py = stemTopY + Math.sin(angle + headTilt * 0.3) * orbit;
        drawSunflowerPetal(
            graphics,
            px,
            py,
            flowerSize * 0.19,
            flowerSize * 0.116,
            angle + headTilt + Math.sin(now / 820 + index + phase) * 0.025 * motionAmount,
            wave,
            index % 2 === 0 ? petalA : petalB,
            petalStroke,
            Math.max(0.8, cellSize * 0.02),
        );
    }

    graphics.fillColor = faceOuter;
    graphics.circle(stemTopX, stemTopY, headRadius);
    graphics.fill();
    graphics.lineWidth = Math.max(1.2, cellSize * 0.024);
    graphics.strokeColor = new Color(93, 50, 27, 255);
    graphics.circle(stemTopX, stemTopY, headRadius);
    graphics.stroke();
    graphics.fillColor = faceInner;
    graphics.circle(stemTopX, stemTopY, headRadius * 0.81);
    graphics.fill();
    graphics.fillColor = new Color(255, 218, 150, 56);
    graphics.ellipse(stemTopX, stemTopY - headRadius * 0.34, headRadius * 0.56, headRadius * 0.22);
    graphics.fill();
    graphics.fillColor = cheek;
    graphics.circle(stemTopX - headRadius * 0.62, stemTopY - headRadius * 0.18, headRadius * 0.22);
    graphics.fill();
    graphics.circle(stemTopX + headRadius * 0.62, stemTopY - headRadius * 0.18, headRadius * 0.22);
    graphics.fill();

    graphics.fillColor = new Color(47, 36, 24, 255);
    graphics.ellipse(stemTopX - headRadius * 0.36, stemTopY - headRadius * 0.06, headRadius * 0.11, headRadius * 0.135);
    graphics.fill();
    graphics.ellipse(stemTopX + headRadius * 0.36, stemTopY - headRadius * 0.06, headRadius * 0.11, headRadius * 0.135);
    graphics.fill();
    graphics.fillColor = new Color(255, 255, 255, 255);
    graphics.circle(stemTopX - headRadius * 0.31, stemTopY + headRadius * 0.01, headRadius * 0.042);
    graphics.fill();
    graphics.circle(stemTopX + headRadius * 0.31, stemTopY + headRadius * 0.01, headRadius * 0.042);
    graphics.fill();

    graphics.lineWidth = Math.max(1.2, cellSize * 0.02);
    graphics.strokeColor = new Color(47, 36, 24, 255);
    graphics.moveTo(stemTopX - headRadius * 0.46, stemTopY - headRadius * 0.22);
    graphics.quadraticCurveTo(
        stemTopX,
        stemTopY - headRadius * (0.84 + bloomOpen * 0.08) + bloomTilt * flowerSize,
        stemTopX + headRadius * 0.46,
        stemTopY - headRadius * 0.22,
    );
    graphics.stroke();
}

export function drawSunflowerFaceArt(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    size: number,
    isPreset = false,
    phase = 0,
): void {
    const now = Date.now();
    const petalBreath = Math.sin(now / 360 + phase * 1.1);
    const flowerSize = size;
    const headRadius = flowerSize * 0.182;
    const petalOrbit = headRadius * 1.14;
    const headTilt = Math.sin(now / 860 + phase * 0.8) * 0.06;
    const petalA = isPreset ? new Color(255, 208, 102, 255) : new Color(255, 216, 78, 255);
    const petalB = new Color(255, 184, 61, 255);
    const petalStroke = new Color(216, 135, 32, 255);
    const faceOuter = isPreset ? new Color(141, 78, 48, 255) : new Color(110, 59, 30, 255);
    const faceInner = isPreset ? new Color(183, 114, 67, 255) : new Color(166, 100, 44, 255);
    const cheek = new Color(255, 191, 142, 80);

    graphics.fillColor = new Color(0, 0, 0, 14);
    graphics.ellipse(centerX, centerY - flowerSize * 0.2, flowerSize * 0.22, flowerSize * 0.055);
    graphics.fill();

    for (let index = 0; index < 9; index += 1) {
        const angle = (Math.PI * 2 * index) / 9 - Math.PI * 0.5;
        const wave = 0.26 + petalBreath * 0.4 + Math.sin(now / 540 + index * 0.88 + phase) * 0.24;
        const orbit = petalOrbit + flowerSize * wave * 0.015;
        const px = centerX + Math.cos(angle + headTilt * 0.3) * orbit;
        const py = centerY + Math.sin(angle + headTilt * 0.3) * orbit;
        drawSunflowerPetal(
            graphics,
            px,
            py,
            flowerSize * 0.19,
            flowerSize * 0.116,
            angle + headTilt + Math.sin(now / 820 + index + phase) * 0.025,
            wave,
            index % 2 === 0 ? petalA : petalB,
            petalStroke,
            Math.max(0.8, size * 0.02),
        );
    }

    graphics.fillColor = faceOuter;
    graphics.circle(centerX, centerY, headRadius);
    graphics.fill();
    graphics.lineWidth = Math.max(1, size * 0.024);
    graphics.strokeColor = new Color(93, 50, 27, 255);
    graphics.circle(centerX, centerY, headRadius);
    graphics.stroke();
    graphics.fillColor = faceInner;
    graphics.circle(centerX, centerY, headRadius * 0.81);
    graphics.fill();
    graphics.fillColor = new Color(255, 218, 150, 56);
    graphics.ellipse(centerX, centerY - headRadius * 0.34, headRadius * 0.56, headRadius * 0.22);
    graphics.fill();
    graphics.fillColor = cheek;
    graphics.circle(centerX - headRadius * 0.62, centerY - headRadius * 0.18, headRadius * 0.22);
    graphics.fill();
    graphics.circle(centerX + headRadius * 0.62, centerY - headRadius * 0.18, headRadius * 0.22);
    graphics.fill();

    graphics.fillColor = new Color(47, 36, 24, 255);
    graphics.ellipse(centerX - headRadius * 0.36, centerY - headRadius * 0.06, headRadius * 0.11, headRadius * 0.135);
    graphics.fill();
    graphics.ellipse(centerX + headRadius * 0.36, centerY - headRadius * 0.06, headRadius * 0.11, headRadius * 0.135);
    graphics.fill();
    graphics.fillColor = new Color(255, 255, 255, 255);
    graphics.circle(centerX - headRadius * 0.31, centerY + headRadius * 0.01, headRadius * 0.042);
    graphics.fill();
    graphics.circle(centerX + headRadius * 0.31, centerY + headRadius * 0.01, headRadius * 0.042);
    graphics.fill();

    graphics.lineWidth = Math.max(1, size * 0.02);
    graphics.strokeColor = new Color(47, 36, 24, 255);
    graphics.moveTo(centerX - headRadius * 0.46, centerY - headRadius * 0.22);
    graphics.quadraticCurveTo(centerX, centerY - headRadius * 0.84, centerX + headRadius * 0.46, centerY - headRadius * 0.22);
    graphics.stroke();
}

function drawSunflowerPetal(
    graphics: Graphics,
    centerX: number,
    centerY: number,
    length: number,
    width: number,
    angle: number,
    open: number,
    fillColor: Color,
    strokeColor: Color,
    lineWidth: number,
): void {
    const openT = Math.max(-1, Math.min(1, open));
    const stretch = 1 + openT * 0.05;
    const spread = 1 - openT * 0.015;
    const petalLength = length * stretch;
    const petalWidth = width * spread;
    const dirX = Math.cos(angle + Math.PI / 2);
    const dirY = Math.sin(angle + Math.PI / 2);
    const perpX = -dirY;
    const perpY = dirX;
    const point = (along: number, across: number): { x: number; y: number } => ({
        x: centerX + dirX * along + perpX * across,
        y: centerY + dirY * along + perpY * across,
    });
    const start = point(petalLength * 0.2, 0);
    const leftCp1 = point(-petalLength * 0.08, -petalWidth * 1.18);
    const leftCp2 = point(-petalLength * 0.62, -petalWidth);
    const tip = point(-petalLength * 0.86, 0);
    const rightCp1 = point(-petalLength * 0.62, petalWidth);
    const rightCp2 = point(-petalLength * 0.08, petalWidth * 1.18);

    graphics.fillColor = fillColor;
    graphics.moveTo(start.x, start.y);
    graphics.bezierCurveTo(leftCp1.x, leftCp1.y, leftCp2.x, leftCp2.y, tip.x, tip.y);
    graphics.bezierCurveTo(rightCp1.x, rightCp1.y, rightCp2.x, rightCp2.y, start.x, start.y);
    graphics.close();
    graphics.fill();

    graphics.lineWidth = lineWidth;
    graphics.strokeColor = strokeColor;
    graphics.moveTo(start.x, start.y);
    graphics.bezierCurveTo(leftCp1.x, leftCp1.y, leftCp2.x, leftCp2.y, tip.x, tip.y);
    graphics.bezierCurveTo(rightCp1.x, rightCp1.y, rightCp2.x, rightCp2.y, start.x, start.y);
    graphics.close();
    graphics.stroke();
}
