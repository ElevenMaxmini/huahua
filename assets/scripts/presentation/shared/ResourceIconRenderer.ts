import { Color, Graphics } from 'cc';

export type ResourceIconKind = 'stamina' | 'coins' | 'sunshine' | 'life';

export interface ResourceIconOptions {
    alpha?: number;
    stroke?: boolean;
}

export function drawResourceIcon(
    graphics: Graphics,
    kind: ResourceIconKind,
    centerX: number,
    centerY: number,
    size: number,
    options: ResourceIconOptions = {},
): void {
    const alpha = options.alpha ?? 1;
    switch (kind) {
        case 'stamina':
            drawStaminaIcon(graphics, centerX, centerY, size, alpha, options.stroke ?? true);
            return;
        case 'coins':
            drawCoinIcon(graphics, centerX, centerY, size, alpha, options.stroke ?? true);
            return;
        case 'sunshine':
            drawSunshineIcon(graphics, centerX, centerY, size, alpha);
            return;
        case 'life':
            drawLifeIcon(graphics, centerX, centerY, size, alpha);
            return;
    }
}

function drawStaminaIcon(graphics: Graphics, centerX: number, centerY: number, size: number, alpha: number, stroke: boolean): void {
    graphics.fillColor = withAlpha(new Color(255, 216, 78, 255), alpha);
    graphics.strokeColor = withAlpha(new Color(223, 165, 42, 255), alpha);
    graphics.lineWidth = Math.max(1, size * 0.1);
    graphics.moveTo(centerX + size * 0.14, centerY + size * 0.72);
    graphics.lineTo(centerX - size * 0.5, centerY - size * 0.08);
    graphics.lineTo(centerX - size * 0.07, centerY - size * 0.08);
    graphics.lineTo(centerX - size * 0.29, centerY - size * 0.72);
    graphics.lineTo(centerX + size * 0.5, centerY + size * 0.14);
    graphics.lineTo(centerX + size * 0.07, centerY + size * 0.14);
    graphics.close();
    graphics.fill();
    if (stroke) {
        graphics.stroke();
    }
    graphics.fillColor = withAlpha(new Color(255, 255, 255, 166), alpha);
    graphics.moveTo(centerX, centerY + size * 0.5);
    graphics.lineTo(centerX - size * 0.29, centerY + size * 0.07);
    graphics.lineTo(centerX - size * 0.07, centerY + size * 0.07);
    graphics.close();
    graphics.fill();
}

function drawCoinIcon(graphics: Graphics, centerX: number, centerY: number, size: number, alpha: number, stroke: boolean): void {
    const radius = size * 0.72;
    graphics.fillColor = withAlpha(new Color(255, 206, 72, 255), alpha);
    graphics.circle(centerX, centerY, radius);
    graphics.fill();
    if (stroke) {
        graphics.strokeColor = withAlpha(new Color(210, 135, 28, 255), alpha);
        graphics.lineWidth = Math.max(1, size * 0.14);
        graphics.circle(centerX, centerY, radius * 0.97);
        graphics.stroke();
        graphics.strokeColor = withAlpha(new Color(255, 235, 132, 255), alpha * 0.82);
        graphics.lineWidth = Math.max(1, size * 0.07);
        graphics.circle(centerX, centerY, radius * 0.58);
        graphics.stroke();
    }
    graphics.fillColor = withAlpha(new Color(225, 146, 32, 255), alpha * 0.5);
    graphics.roundRect(centerX + radius * 0.18, centerY - radius * 0.5, Math.max(1, size * 0.08), radius, size * 0.04);
    graphics.fill();
    graphics.fillColor = withAlpha(new Color(255, 244, 156, 255), alpha * 0.9);
    graphics.circle(centerX - size * 0.18, centerY + size * 0.18, size * 0.18);
    graphics.fill();
}

function drawSunshineIcon(graphics: Graphics, centerX: number, centerY: number, size: number, alpha: number): void {
    graphics.fillColor = withAlpha(new Color(255, 223, 104, 255), alpha);
    graphics.circle(centerX, centerY, size * 0.72);
    graphics.fill();
    graphics.fillColor = withAlpha(new Color(165, 104, 47, 255), alpha);
    graphics.circle(centerX, centerY, size * 0.36);
    graphics.fill();
}

function drawLifeIcon(graphics: Graphics, centerX: number, centerY: number, size: number, alpha: number): void {
    graphics.fillColor = withAlpha(new Color(250, 141, 163, 255), alpha);
    graphics.moveTo(centerX, centerY - size * 0.82);
    graphics.bezierCurveTo(
        centerX - size * 0.76,
        centerY - size * 0.2,
        centerX - size * 0.98,
        centerY + size * 0.48,
        centerX - size * 0.34,
        centerY + size * 0.56,
    );
    graphics.bezierCurveTo(
        centerX - size * 0.08,
        centerY + size * 0.6,
        centerX - size * 0.02,
        centerY + size * 0.34,
        centerX,
        centerY + size * 0.2,
    );
    graphics.bezierCurveTo(
        centerX + size * 0.02,
        centerY + size * 0.34,
        centerX + size * 0.08,
        centerY + size * 0.6,
        centerX + size * 0.34,
        centerY + size * 0.56,
    );
    graphics.bezierCurveTo(
        centerX + size * 0.98,
        centerY + size * 0.48,
        centerX + size * 0.76,
        centerY - size * 0.2,
        centerX,
        centerY - size * 0.82,
    );
    graphics.close();
    graphics.fill();
    graphics.fillColor = withAlpha(new Color(255, 225, 232, 255), alpha * 0.66);
    graphics.circle(centerX - size * 0.22, centerY + size * 0.18, size * 0.1);
    graphics.fill();
}

function withAlpha(color: Color, alpha: number): Color {
    return new Color(color.r, color.g, color.b, Math.round(color.a * Math.max(0, Math.min(1, alpha))));
}
