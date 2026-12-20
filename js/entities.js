// Enemies. Each mirrors a class from the original main.py.
// `images` arrays hold sprites ({ image, mask, width, height }) from assets.sprite().
import { Rect, Vec2 } from './geometry.js';

// Stage 2 students walking back and forth.
export class MovingObstacle {
  constructor(startPos, endPos, imagesLeft, imagesRight) {
    this.startPos = startPos;
    this.endPos = endPos;
    this.imagesLeft = imagesLeft;
    this.imagesRight = imagesRight;
    this.rect = new Rect(startPos[0], startPos[1], imagesLeft[0].width, imagesLeft[0].height);
    this.speed = 3;
    this.movingRight = true;
    this.animationFrame = 0;
    this.animationSpeed = 15;
    this.animationTimer = 0;
    this.sprite = this.imagesRight[0];
  }

  update() {
    if (this.movingRight) {
      this.rect.x += this.speed;
      if (this.rect.x >= this.endPos[0]) this.movingRight = false;
    } else {
      this.rect.x -= this.speed;
      if (this.rect.x <= this.startPos[0]) this.movingRight = true;
    }

    this.animationTimer += 1;
    if (this.animationTimer >= this.animationSpeed) {
      this.animationTimer = 0;
      this.animationFrame = (this.animationFrame + 1) % 2;
      // Fix: the original only ever used the right-facing images.
      const images = this.movingRight ? this.imagesRight : this.imagesLeft;
      this.sprite = images[this.animationFrame];
    }
  }

  draw(ctx) {
    ctx.drawImage(this.sprite.image, this.rect.x, this.rect.y);
  }

  reset() {
    this.rect.setTopLeft(this.startPos[0], this.startPos[1]);
    this.movingRight = true;
    this.animationFrame = 0;
    this.sprite = this.imagesRight[0];
  }
}

// Stage 3 student who runs across once the player reaches the trigger.
export class TriggeredStudent {
  constructor(startPos, endPos, images) {
    this.startPos = startPos;
    this.images = images;
    this.targetPos = new Vec2(endPos[0], endPos[1]);
    this.currentPos = new Vec2(startPos[0], startPos[1]);
    this.rect = new Rect(startPos[0], startPos[1], images[0].width, images[0].height);
    this.speed = 5;
    this.state = 'idle'; // idle, moving, stopped
    this.animationFrame = 0;
    this.animationSpeed = 15;
    this.animationTimer = 0;
    this.sprite = images[0];
  }

  trigger() {
    if (this.state === 'idle') this.state = 'moving';
  }

  update() {
    if (this.state === 'moving') {
      const direction = this.targetPos.sub(this.currentPos);
      if (direction.length() > this.speed) {
        direction.scaleToLength(this.speed);
        this.currentPos.x += direction.x;
        this.currentPos.y += direction.y;
      } else {
        this.currentPos = this.targetPos.copy();
        this.state = 'stopped';
      }
      this.rect.setTopLeft(this.currentPos.x, this.currentPos.y);
    }

    this.animationTimer += 1;
    if (this.animationTimer >= this.animationSpeed) {
      this.animationTimer = 0;
      this.animationFrame = (this.animationFrame + 1) % 2;
      this.sprite = this.images[this.animationFrame];
    }
  }

  draw(ctx) {
    ctx.drawImage(this.sprite.image, this.rect.x, this.rect.y);
  }

  reset() {
    this.state = 'idle';
    this.currentPos = new Vec2(this.startPos[0], this.startPos[1]);
    this.rect.setTopLeft(this.currentPos.x, this.currentPos.y);
  }
}

// Stage 4 teachers who follow the player until they run into trash or a puddle.
export class ChasingTeacher {
  constructor(startPos, imagesLeft, imagesRight) {
    this.startPos = startPos;
    this.imagesLeft = imagesLeft;
    this.imagesRight = imagesRight;
    this.currentPos = new Vec2(startPos[0], startPos[1]);
    this.rect = new Rect(startPos[0], startPos[1], imagesLeft[0].width, imagesLeft[0].height);
    this.speed = 2;
    this.state = 'chasing'; // chasing, stopped
    this.animationFrame = 0;
    this.animationSpeed = 15;
    this.animationTimer = 0;
    this.images = imagesRight;
    this.sprite = this.images[0];
  }

  update(playerPos, trashObstacles) {
    if (this.state === 'chasing') {
      const direction = new Vec2(playerPos[0], playerPos[1]).sub(this.currentPos);
      if (direction.length() > 0) {
        this.images = direction.x < 0 ? this.imagesLeft : this.imagesRight;
      }

      if (direction.length() > this.speed) {
        direction.scaleToLength(this.speed);
        this.currentPos.x += direction.x;
        this.currentPos.y += direction.y;
        this.rect.setTopLeft(this.currentPos.x, this.currentPos.y);
      }

      // Stopped by trash: uses a box half the size of the trash, centred on it.
      for (const trash of trashObstacles) {
        const shrunken = new Rect(0, 0, trash.rect.w * 0.5, trash.rect.h * 0.5);
        shrunken.setCenter(trash.rect.centerx, trash.rect.centery);
        if (this.rect.colliderect(shrunken)) {
          this.state = 'stopped';
          break;
        }
      }
    }

    this.animationTimer += 1;
    if (this.animationTimer >= this.animationSpeed) {
      this.animationTimer = 0;
      this.animationFrame = (this.animationFrame + 1) % 2;
      this.sprite = this.images[this.animationFrame];
    }
  }

  draw(ctx) {
    ctx.drawImage(this.sprite.image, this.rect.x, this.rect.y);
  }

  reset() {
    this.state = 'chasing';
    this.currentPos = new Vec2(this.startPos[0], this.startPos[1]);
    this.rect.setTopLeft(this.currentPos.x, this.currentPos.y);
  }
}

// Stage 5 spider robots that slowly follow the player.
export class SpiderBot {
  constructor(startPos, imagesH, imagesV) {
    this.startPos = startPos;
    this.imagesH = imagesH;
    this.imagesV = imagesV;
    this.currentPos = new Vec2(startPos[0], startPos[1]);
    this.rect = new Rect(startPos[0], startPos[1], imagesH[0].width, imagesH[0].height);
    this.speed = 1.5;
    this.animationFrame = 0;
    this.animationSpeed = 15;
    this.animationTimer = 0;
    this.images = imagesH;
    this.sprite = this.images[0];
  }

  update(playerPos) {
    const direction = new Vec2(playerPos[0], playerPos[1]).sub(this.currentPos);
    if (direction.length() > 0) {
      this.images = Math.abs(direction.x) > Math.abs(direction.y) ? this.imagesH : this.imagesV;
      direction.scaleToLength(this.speed);
      this.currentPos.x += direction.x;
      this.currentPos.y += direction.y;
      this.rect.setTopLeft(this.currentPos.x, this.currentPos.y);
    }

    this.animationTimer += 1;
    if (this.animationTimer >= this.animationSpeed) {
      this.animationTimer = 0;
      this.animationFrame = (this.animationFrame + 1) % 2;
      this.sprite = this.images[this.animationFrame];
    }
  }

  draw(ctx) {
    ctx.drawImage(this.sprite.image, this.rect.x, this.rect.y);
  }

  reset() {
    this.currentPos = new Vec2(this.startPos[0], this.startPos[1]);
    this.rect.setTopLeft(this.currentPos.x, this.currentPos.y);
  }
}
