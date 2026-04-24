import { Color, Graphics } from 'cc';
import { FormalRuntimeLayout } from './LevelRuntimeLayout';

export class LevelGlyphRenderer {
    drawFlowerGlyph(graphics: Graphics, centerScreenX: number, centerScreenY: number, size: number, layout: FormalRuntimeLayout): void {
        const center = this.toLocalPoint(centerScreenX, centerScreenY, layout);
        const petalOrbit = size * 0.22;
        const petalLength = size * 0.17;
        const petalWidth = size * 0.095;
        for (let index = 0; index < 9; index += 1) {
            const angle = (Math.PI * 2 * index) / 9 - Math.PI * 0.5;
            const px = center.x + Math.cos(angle) * petalOrbit;
            const py = center.y + Math.sin(angle) * petalOrbit;
            graphics.fillColor = index % 2 === 0 ? new Color(255, 216, 78, 255) : new Color(255, 184, 61, 255);
            graphics.ellipse(px, py, petalLength * 0.72, petalWidth);
            graphics.fill();
            graphics.strokeColor = new Color(216, 135, 32, 255);
            graphics.lineWidth = Math.max(0.7 * layout.scale, size * 0.022);
            graphics.ellipse(px, py, petalLength * 0.72, petalWidth);
            graphics.stroke();
        }
        graphics.fillColor = new Color(110, 59, 30, 255);
        graphics.circle(center.x, center.y, size * 0.19);
        graphics.fill();
        graphics.strokeColor = new Color(93, 50, 27, 255);
        graphics.lineWidth = Math.max(1.1 * layout.scale, size * 0.03);
        graphics.circle(center.x, center.y, size * 0.19);
        graphics.stroke();
        graphics.fillColor = new Color(166, 100, 44, 255);
        graphics.circle(center.x, center.y, size * 0.145);
        graphics.fill();
        graphics.fillColor = new Color(255, 218, 150, 64);
        graphics.ellipse(center.x, center.y + size * 0.055, size * 0.11, size * 0.045);
        graphics.fill();
        graphics.fillColor = new Color(47, 36, 24, 255);
        graphics.ellipse(center.x - size * 0.06, center.y + size * 0.03, size * 0.02, size * 0.026);
        graphics.fill();
        graphics.ellipse(center.x + size * 0.06, center.y + size * 0.03, size * 0.02, size * 0.026);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 255);
        graphics.circle(center.x - size * 0.05, center.y + size * 0.05, size * 0.01);
        graphics.fill();
        graphics.circle(center.x + size * 0.05, center.y + size * 0.05, size * 0.01);
        graphics.fill();
        graphics.lineWidth = Math.max(0.9 * layout.scale, size * 0.022);
        graphics.strokeColor = new Color(47, 36, 24, 255);
        graphics.arc(center.x, center.y - size * 0.04, size * 0.05, Math.PI + 0.2, Math.PI * 2 - 0.2, false);
        graphics.stroke();
    }

    drawHintGlyph(graphics: Graphics, centerScreenX: number, centerScreenY: number, size: number, layout: FormalRuntimeLayout): void {
        const center = this.toLocalPoint(centerScreenX, centerScreenY, layout);
        const bulbRadius = size * 0.19;
        const bulbCenterY = center.y + size * 0.02;
        const neckTop = center.y - size * 0.08;
        const baseTop = center.y - size * 0.24;
        graphics.fillColor = new Color(255, 243, 176, 255);
        graphics.strokeColor = new Color(122, 74, 0, 255);
        graphics.lineWidth = 2.1 * layout.scale;
        graphics.circle(center.x, bulbCenterY, bulbRadius);
        graphics.fill();
        graphics.stroke();
        graphics.fillColor = new Color(255, 255, 255, 92);
        graphics.ellipse(center.x - size * 0.08, center.y - size * 0.02, size * 0.07, size * 0.11);
        graphics.fill();
        graphics.fillColor = new Color(255, 231, 126, 255);
        graphics.moveTo(center.x - size * 0.08, neckTop);
        graphics.lineTo(center.x + size * 0.08, neckTop);
        graphics.lineTo(center.x + size * 0.05, baseTop);
        graphics.lineTo(center.x - size * 0.05, baseTop);
        graphics.close();
        graphics.fill();
        graphics.lineWidth = 1.9 * layout.scale;
        graphics.strokeColor = new Color(122, 74, 0, 255);
        graphics.moveTo(center.x - size * 0.08, neckTop);
        graphics.lineTo(center.x + size * 0.08, neckTop);
        graphics.lineTo(center.x + size * 0.05, baseTop);
        graphics.lineTo(center.x - size * 0.05, baseTop);
        graphics.close();
        graphics.stroke();
        graphics.lineWidth = 1.7 * layout.scale;
        graphics.moveTo(center.x - size * 0.07, center.y - size * 0.26);
        graphics.lineTo(center.x + size * 0.07, center.y - size * 0.26);
        graphics.moveTo(center.x - size * 0.05, center.y - size * 0.34);
        graphics.lineTo(center.x + size * 0.05, center.y - size * 0.34);
        graphics.stroke();
        graphics.lineWidth = 1.8 * layout.scale;
        graphics.strokeColor = new Color(157, 110, 0, 255);
        graphics.moveTo(center.x - size * 0.06, center.y - size * 0.02);
        graphics.lineTo(center.x, center.y - size * 0.1);
        graphics.lineTo(center.x + size * 0.06, center.y - size * 0.02);
        graphics.stroke();
        graphics.strokeColor = new Color(255, 255, 255, 255);
        graphics.lineWidth = 2 * layout.scale;
        graphics.moveTo(center.x, center.y + size * 0.32);
        graphics.lineTo(center.x, center.y + size * 0.4);
        graphics.moveTo(center.x - size * 0.2, center.y + size * 0.22);
        graphics.lineTo(center.x - size * 0.28, center.y + size * 0.3);
        graphics.moveTo(center.x + size * 0.2, center.y + size * 0.22);
        graphics.lineTo(center.x + size * 0.28, center.y + size * 0.3);
        graphics.stroke();
    }

    drawEraseGlyph(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        stroke: Color,
        highlight: Color,
        layout: FormalRuntimeLayout,
    ): void {
        const cellSize = size * 0.5;
        const cellX = centerX - size * 0.34;
        const cellY = centerY + size * 0.18;
        const eraserWidth = size * 0.5;
        const eraserHeight = size * 0.24;
        const angle = -Math.PI / 5.4;
        const eraserCenterX = centerX + size * 0.13;
        const eraserCenterY = centerY - size * 0.16;
        const halfWidth = eraserWidth / 2;
        const halfHeight = eraserHeight / 2;
        const frontCut = eraserWidth * 0.22;
        const rotatePoint = (px: number, py: number): { x: number; y: number } => ({
            x: eraserCenterX + px * Math.cos(angle) - py * Math.sin(angle),
            y: eraserCenterY + px * Math.sin(angle) + py * Math.cos(angle),
        });
        const points = [
            rotatePoint(-halfWidth, -halfHeight * 0.7),
            rotatePoint(halfWidth - frontCut, -halfHeight),
            rotatePoint(halfWidth, 0),
            rotatePoint(halfWidth - frontCut, halfHeight),
            rotatePoint(-halfWidth, halfHeight * 0.7),
            rotatePoint(-halfWidth + eraserWidth * 0.16, 0),
        ];
        const drawMark = (markX: number, markY: number, markSize: number, color: Color, lineWidth: number): void => {
            graphics.lineWidth = lineWidth * layout.scale;
            graphics.strokeColor = color;
            graphics.moveTo(markX - markSize, markY - markSize);
            graphics.lineTo(markX + markSize, markY + markSize);
            graphics.moveTo(markX + markSize, markY - markSize);
            graphics.lineTo(markX - markSize, markY + markSize);
            graphics.stroke();
        };
        const drawBrokenMark = (markX: number, markY: number, markSize: number, color: Color, lineWidth: number): void => {
            graphics.lineWidth = lineWidth * layout.scale;
            graphics.strokeColor = color;
            graphics.moveTo(markX - markSize, markY - markSize);
            graphics.lineTo(markX - markSize * 0.18, markY - markSize * 0.18);
            graphics.moveTo(markX + markSize * 0.28, markY + markSize * 0.28);
            graphics.lineTo(markX + markSize * 0.78, markY + markSize * 0.78);
            graphics.moveTo(markX + markSize, markY - markSize);
            graphics.lineTo(markX + markSize * 0.4, markY - markSize * 0.4);
            graphics.moveTo(markX - markSize * 0.74, markY + markSize * 0.74);
            graphics.lineTo(markX - markSize * 0.34, markY + markSize * 0.34);
            graphics.stroke();
        };

        graphics.fillColor = new Color(244, 248, 255, 255);
        graphics.roundRect(cellX, cellY - cellSize, cellSize, cellSize, size * 0.08);
        graphics.fill();
        graphics.lineWidth = 2 * layout.scale;
        graphics.strokeColor = new Color(166, 177, 194, 255);
        graphics.roundRect(cellX, cellY - cellSize, cellSize, cellSize, size * 0.08);
        graphics.stroke();
        drawMark(cellX + cellSize * 0.3, cellY - cellSize * 0.28, size * 0.07, new Color(159, 169, 184, 215), 1.9);
        drawMark(cellX + cellSize * 0.69, cellY - cellSize * 0.33, size * 0.055, new Color(170, 179, 193, 180), 1.6);
        drawMark(cellX + cellSize * 0.42, cellY - cellSize * 0.69, size * 0.06, new Color(171, 181, 196, 175), 1.6);
        drawBrokenMark(cellX + cellSize * 0.57, cellY - cellSize * 0.58, size * 0.078, new Color(126, 139, 158, 255), 2.6);

        graphics.lineWidth = 5 * layout.scale;
        graphics.strokeColor = new Color(244, 248, 255, 235);
        graphics.moveTo(cellX + cellSize * 0.63, cellY - cellSize * 0.72);
        graphics.lineTo(cellX + cellSize * 0.9, cellY - cellSize * 0.5);
        graphics.stroke();
        graphics.lineWidth = 2.3 * layout.scale;
        graphics.strokeColor = new Color(224, 232, 241, 220);
        graphics.moveTo(cellX + cellSize * 0.65, cellY - cellSize * 0.76);
        graphics.lineTo(cellX + cellSize * 0.93, cellY - cellSize * 0.54);
        graphics.stroke();

        graphics.fillColor = new Color(246, 227, 197, 255);
        graphics.moveTo(points[0].x, points[0].y);
        for (let index = 1; index < points.length; index += 1) {
            graphics.lineTo(points[index].x, points[index].y);
        }
        graphics.close();
        graphics.fill();
        graphics.lineWidth = 2.2 * layout.scale;
        graphics.strokeColor = stroke;
        graphics.moveTo(points[0].x, points[0].y);
        for (let index = 1; index < points.length; index += 1) {
            graphics.lineTo(points[index].x, points[index].y);
        }
        graphics.close();
        graphics.stroke();

        const colorBandStart = rotatePoint(halfWidth - frontCut - eraserWidth * 0.18, -halfHeight);
        const colorBandEnd = rotatePoint(halfWidth - frontCut - eraserWidth * 0.18, halfHeight);
        graphics.fillColor = new Color(255, 198, 182, 255);
        graphics.moveTo(points[1].x, points[1].y);
        graphics.lineTo(points[2].x, points[2].y);
        graphics.lineTo(points[3].x, points[3].y);
        graphics.lineTo(colorBandEnd.x, colorBandEnd.y);
        graphics.lineTo(colorBandStart.x, colorBandStart.y);
        graphics.close();
        graphics.fill();

        graphics.lineWidth = 1.3 * layout.scale;
        graphics.strokeColor = highlight;
        const shineStart = rotatePoint(-eraserWidth * 0.18, -eraserHeight * 0.16);
        const shineEnd = rotatePoint(eraserWidth * 0.1, -eraserHeight * 0.16);
        graphics.moveTo(shineStart.x, shineStart.y);
        graphics.lineTo(shineEnd.x, shineEnd.y);
        graphics.stroke();
        graphics.fillColor = new Color(236, 241, 247, 255);
        graphics.circle(centerX + size * 0.18, centerY + size * 0.22, size * 0.05);
        graphics.fill();
        graphics.circle(centerX + size * 0.05, centerY + size * 0.28, size * 0.038);
        graphics.fill();
    }

    drawCoordinateGlyph(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        stroke: Color,
        highlight: Color,
        layout: FormalRuntimeLayout,
    ): void {
        const left = centerX - size * 0.28;
        const top = centerY - size * 0.28;
        const grid = size * 0.56;
        graphics.fillColor = new Color(245, 252, 241, 82);
        graphics.roundRect(left, top, grid, grid, size * 0.05);
        graphics.fill();
        graphics.lineWidth = 3.3 * layout.scale;
        graphics.strokeColor = highlight;
        graphics.roundRect(left, top, grid, grid, size * 0.05);
        graphics.stroke();
        graphics.moveTo(left + grid / 3, top);
        graphics.lineTo(left + grid / 3, top + grid);
        graphics.moveTo(left + (grid / 3) * 2, top);
        graphics.lineTo(left + (grid / 3) * 2, top + grid);
        graphics.moveTo(left, top + grid / 3);
        graphics.lineTo(left + grid, top + grid / 3);
        graphics.moveTo(left, top + (grid / 3) * 2);
        graphics.lineTo(left + grid, top + (grid / 3) * 2);
        graphics.stroke();

        graphics.lineWidth = 2.15 * layout.scale;
        graphics.strokeColor = stroke;
        graphics.roundRect(left, top, grid, grid, size * 0.05);
        graphics.stroke();
        graphics.lineWidth = 1.7 * layout.scale;
        graphics.moveTo(left + grid / 3, top);
        graphics.lineTo(left + grid / 3, top + grid);
        graphics.moveTo(left + (grid / 3) * 2, top);
        graphics.lineTo(left + (grid / 3) * 2, top + grid);
        graphics.moveTo(left, top + grid / 3);
        graphics.lineTo(left + grid, top + grid / 3);
        graphics.moveTo(left, top + (grid / 3) * 2);
        graphics.lineTo(left + grid, top + (grid / 3) * 2);
        graphics.stroke();
    }

    drawMiniSunshineGlyph(graphics: Graphics, centerX: number, centerY: number, radius: number, rotation: number): void {
        const highlightAngle = rotation - Math.PI * 0.3;
        const highlightX = centerX + Math.cos(highlightAngle) * radius * 0.28;
        const highlightY = centerY + Math.sin(highlightAngle) * radius * 0.28;
        const accentX = centerX + Math.cos(highlightAngle + Math.PI * 0.42) * radius * 0.16;
        const accentY = centerY + Math.sin(highlightAngle + Math.PI * 0.42) * radius * 0.16;
        graphics.fillColor = new Color(255, 223, 120, 38);
        graphics.circle(centerX, centerY, radius * 2.26);
        graphics.fill();
        graphics.fillColor = new Color(255, 232, 132, 48);
        graphics.circle(centerX, centerY, radius * 1.82);
        graphics.fill();
        graphics.fillColor = new Color(255, 238, 143, 56);
        graphics.circle(centerX, centerY, radius * 1.64);
        graphics.fill();
        for (let index = 0; index < 10; index += 1) {
            const angle = (Math.PI * 2 * index) / 10 + rotation;
            const px = centerX + Math.cos(angle) * radius;
            const py = centerY + Math.sin(angle) * radius;
            this.drawSunRayGlyph(
                graphics,
                px,
                py,
                radius * 0.58,
                radius * 0.24,
                angle,
                index % 2 ? new Color(255, 197, 61, 255) : new Color(255, 224, 107, 255),
                new Color(234, 165, 42, 76),
                Math.max(0.7, radius * 0.08),
            );
        }
        graphics.fillColor = new Color(255, 246, 171, 242);
        graphics.circle(centerX, centerY, radius * 0.88);
        graphics.fill();
        graphics.fillColor = new Color(255, 213, 83, 255);
        graphics.circle(centerX, centerY, radius * 0.94);
        graphics.fill();
        graphics.fillColor = new Color(255, 231, 122, 210);
        graphics.circle(centerX, centerY, radius * 0.68);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 88);
        graphics.circle(centerX - radius * 0.22, centerY - radius * 0.22, radius * 0.17);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 42);
        graphics.circle(centerX - radius * 0.05, centerY - radius * 0.03, radius * 0.09);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 168);
        graphics.circle(highlightX, highlightY, radius * 0.12);
        graphics.fill();
        graphics.fillColor = new Color(255, 241, 176, 92);
        graphics.circle(accentX, accentY, radius * 0.07);
        graphics.fill();
    }

    private drawSunRayGlyph(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        length: number,
        width: number,
        angle: number,
        fillColor: Color,
        strokeColor: Color,
        lineWidth: number,
    ): void {
        const dirX = Math.cos(angle + Math.PI / 2);
        const dirY = Math.sin(angle + Math.PI / 2);
        const perpX = -dirY;
        const perpY = dirX;
        const point = (along: number, across: number): { x: number; y: number } => ({
            x: centerX + dirX * along + perpX * across,
            y: centerY + dirY * along + perpY * across,
        });
        const start = point(length * 0.2, 0);
        const leftCp1 = point(-length * 0.08, -width * 1.18);
        const leftCp2 = point(-length * 0.62, -width);
        const tip = point(-length * 0.86, 0);
        const rightCp1 = point(-length * 0.62, width);
        const rightCp2 = point(-length * 0.08, width * 1.18);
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

    private toLocalPoint(x: number, y: number, layout: Pick<FormalRuntimeLayout, 'canvasWidth' | 'canvasHeight'>): { x: number; y: number } {
        return {
            x: x - layout.canvasWidth / 2,
            y: layout.canvasHeight / 2 - y,
        };
    }
}
