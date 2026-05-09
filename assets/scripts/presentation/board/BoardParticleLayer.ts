import { _decorator, Color, Component, Graphics, UITransform, Vec3 } from 'cc';
import { BoardModel } from '../domain/board/BoardModel';

const { ccclass } = _decorator;

interface SunFlightParticle {
    startWorld: Vec3;
    controlWorld: Vec3;
    endWorld: Vec3;
    startedAt: number;
    durationMs: number;
    seed: number;
    onComplete?: () => void;
}

interface FloatingLifeLossParticle {
    world: Vec3;
    startedAt: number;
    durationMs: number;
}

@ccclass('BoardParticleLayer')
export class BoardParticleLayer extends Component {
    private boardModel: BoardModel | null = null;
    private readonly flights: SunFlightParticle[] = [];
    private readonly lifeLosses: FloatingLifeLossParticle[] = [];

    public bind(boardModel: BoardModel): void {
        this.boardModel = boardModel;
    }

    update(): void {
        this.refresh();
    }

    public refresh(): void {
        const graphics = this.getComponent(Graphics) ?? this.addComponent(Graphics);
        graphics.clear();

        if (this.flights.length === 0 && this.lifeLosses.length === 0) {
            return;
        }

        const uiTransform = this.getComponent(UITransform);
        if (!uiTransform) return;

        const now = Date.now();
        for (let index = this.flights.length - 1; index >= 0; index -= 1) {
            const flight = this.flights[index];
            const rawT = (now - flight.startedAt) / flight.durationMs;
            if (rawT < 0) {
                continue;
            }
            const t = Math.min(1, rawT);
            const worldPoint = this.sampleQuadratic(flight.startWorld, flight.controlWorld, flight.endWorld, t);
            const localPoint = uiTransform.convertToNodeSpaceAR(worldPoint);

            this.drawSunTrail(graphics, uiTransform, flight, t);
            this.drawSunshine(
                graphics,
                localPoint.x,
                localPoint.y,
                (12 + Math.sin(t * Math.PI) * 3.4) * (1 + Math.sin(now / 220 + flight.seed) * 0.05),
                1 - Math.max(0, t - 0.82) / 0.18,
                now / 540 + flight.seed,
            );

            if (t < 1) {
                continue;
            }

            this.flights.splice(index, 1);
            flight.onComplete?.();
        }

        for (let index = this.lifeLosses.length - 1; index >= 0; index -= 1) {
            const particle = this.lifeLosses[index];
            const rawT = (now - particle.startedAt) / particle.durationMs;
            const t = Math.min(1, Math.max(0, rawT));
            const localPoint = uiTransform.convertToNodeSpaceAR(particle.world);
            this.drawLifeLoss(graphics, localPoint.x, localPoint.y + this.easeOutCubic(t) * 34, t);
            if (t >= 1) {
                this.lifeLosses.splice(index, 1);
            }
        }
    }

    public playSunFlight(startWorld: Vec3, endWorld: Vec3, onComplete?: () => void, delayMs = 0): void {
        const distance = Vec3.distance(startWorld, endWorld);
        const highestY = Math.max(startWorld.y, endWorld.y);
        const controlWorld = new Vec3(
            (startWorld.x + endWorld.x) / 2,
            highestY + Math.max(58, distance * 0.14),
            0,
        );

        this.flights.push({
            startWorld: startWorld.clone(),
            controlWorld,
            endWorld: endWorld.clone(),
            startedAt: Date.now() + delayMs,
            durationMs: Math.max(520, Math.min(760, distance * 1.05)),
            seed: this.flights.length * 0.67 + distance * 0.01,
            onComplete,
        });
    }

    public playLifeLoss(world: Vec3): void {
        this.lifeLosses.push({
            world: world.clone(),
            startedAt: Date.now(),
            durationMs: 720,
        });
        this.refresh();
    }

    private drawLifeLoss(graphics: Graphics, centerX: number, centerY: number, t: number): void {
        const alpha = Math.round(255 * Math.max(0, 1 - Math.max(0, t - 0.68) / 0.32));
        const scale = 1 + Math.sin(Math.min(1, t) * Math.PI) * 0.12;
        const heartSize = 10.8 * scale;
        graphics.fillColor = new Color(255, 116, 148, alpha);
        this.drawHeart(graphics, centerX - 14 * scale, centerY + 1 * scale, heartSize);
        graphics.fillColor = new Color(118, 70, 82, alpha);
        this.drawMinusOne(graphics, centerX + 7 * scale, centerY, scale, alpha);
    }

    private drawHeart(graphics: Graphics, centerX: number, centerY: number, size: number): void {
        graphics.moveTo(centerX, centerY - size * 0.7);
        graphics.bezierCurveTo(centerX - size * 0.64, centerY - size * 0.18, centerX - size * 0.9, centerY + size * 0.34, centerX - size * 0.34, centerY + size * 0.5);
        graphics.bezierCurveTo(centerX - size * 0.08, centerY + size * 0.58, centerX - size * 0.02, centerY + size * 0.26, centerX, centerY + size * 0.16);
        graphics.bezierCurveTo(centerX + size * 0.02, centerY + size * 0.26, centerX + size * 0.08, centerY + size * 0.58, centerX + size * 0.34, centerY + size * 0.5);
        graphics.bezierCurveTo(centerX + size * 0.9, centerY + size * 0.34, centerX + size * 0.64, centerY - size * 0.18, centerX, centerY - size * 0.7);
        graphics.close();
        graphics.fill();
        graphics.fillColor = new Color(255, 228, 235, 150);
        graphics.circle(centerX - size * 0.18, centerY + size * 0.16, size * 0.1);
        graphics.fill();
    }

    private drawMinusOne(graphics: Graphics, centerX: number, centerY: number, scale: number, alpha: number): void {
        graphics.lineWidth = Math.max(2, 2.8 * scale);
        graphics.strokeColor = new Color(118, 70, 82, alpha);
        graphics.moveTo(centerX - 6 * scale, centerY + 1 * scale);
        graphics.lineTo(centerX + 1 * scale, centerY + 1 * scale);
        graphics.stroke();
        graphics.lineWidth = Math.max(2, 2.4 * scale);
        graphics.moveTo(centerX + 8 * scale, centerY + 9 * scale);
        graphics.lineTo(centerX + 8 * scale, centerY - 9 * scale);
        graphics.stroke();
    }

    private drawSunTrail(graphics: Graphics, uiTransform: UITransform, flight: SunFlightParticle, t: number): void {
        const trailSteps = 3;
        for (let step = trailSteps; step >= 1; step -= 1) {
            const trailT = Math.max(0, t - step * 0.08);
            const worldPoint = this.sampleQuadratic(flight.startWorld, flight.controlWorld, flight.endWorld, trailT);
            const localPoint = uiTransform.convertToNodeSpaceAR(worldPoint);
            const alpha = Math.max(0, 90 - step * 22);
            graphics.fillColor = new Color(255, 221, 118, alpha);
            graphics.circle(localPoint.x, localPoint.y, 4 + step);
            graphics.fill();
        }
    }

    private drawSunshine(graphics: Graphics, centerX: number, centerY: number, radius: number, alpha: number, rotation: number): void {
        const fillAlpha = Math.round(255 * this.clamp(alpha, 0, 1));
        const glowAlpha = Math.round(126 * this.clamp(alpha, 0, 1));

        graphics.fillColor = new Color(255, 223, 120, Math.round(glowAlpha * 0.42));
        graphics.circle(centerX, centerY, radius * 2.34);
        graphics.fill();
        graphics.fillColor = new Color(255, 232, 132, Math.round(glowAlpha * 0.54));
        graphics.circle(centerX, centerY, radius * 1.92);
        graphics.fill();
        graphics.fillColor = new Color(255, 238, 143, Math.round(glowAlpha * 0.7));
        graphics.circle(centerX, centerY, radius * 1.68);
        graphics.fill();
        graphics.fillColor = new Color(255, 247, 191, Math.round(glowAlpha * 0.44));
        graphics.circle(centerX - radius * 0.16, centerY + radius * 0.12, radius * 1.08);
        graphics.fill();

        for (let index = 0; index < 10; index += 1) {
            const angle = (Math.PI * 2 * index) / 10 + rotation;
            const px = centerX + Math.cos(angle) * radius * 0.98;
            const py = centerY + Math.sin(angle) * radius * 0.98;
            this.drawSunRay(
                graphics,
                px,
                py,
                radius * 0.58,
                radius * 0.24,
                angle,
                index % 2 === 0
                    ? new Color(255, 224, 107, fillAlpha)
                    : new Color(255, 197, 61, fillAlpha),
                new Color(234, 165, 42, Math.round(fillAlpha * 0.38)),
                Math.max(0.7, radius * 0.08),
            );
        }

        graphics.fillColor = new Color(255, 246, 171, Math.round(fillAlpha * 0.96));
        graphics.circle(centerX, centerY, radius * 0.88);
        graphics.fill();
        graphics.fillColor = new Color(255, 213, 83, fillAlpha);
        graphics.circle(centerX, centerY, radius * 0.94);
        graphics.fill();
        graphics.fillColor = new Color(255, 231, 122, Math.round(fillAlpha * 0.78));
        graphics.circle(centerX, centerY, radius * 0.68);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, Math.round(fillAlpha * 0.28));
        graphics.circle(centerX - radius * 0.24, centerY + radius * 0.22, radius * 0.18);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, Math.round(fillAlpha * 0.16));
        graphics.circle(centerX - radius * 0.06, centerY + radius * 0.04, radius * 0.1);
        graphics.fill();
    }

    private drawSunRay(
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

    private sampleQuadratic(start: Vec3, control: Vec3, end: Vec3, t: number): Vec3 {
        const inv = 1 - t;
        return new Vec3(
            inv * inv * start.x + 2 * inv * t * control.x + t * t * end.x,
            inv * inv * start.y + 2 * inv * t * control.y + t * t * end.y,
            0,
        );
    }

    private clamp(value: number, min: number, max: number): number {
        return Math.max(min, Math.min(value, max));
    }

    private easeOutCubic(t: number): number {
        const inv = 1 - this.clamp(t, 0, 1);
        return 1 - inv * inv * inv;
    }
}
