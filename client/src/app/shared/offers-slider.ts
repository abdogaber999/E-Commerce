import { CurrencyPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../core/models';

/**
 * Auto-rotating showcase of the biggest current offers.
 * Advances every 4 seconds, pauses on hover/touch/focus, and
 * respects prefers-reduced-motion.
 */
@Component({
  selector: 'app-offers-slider',
  imports: [RouterLink, CurrencyPipe],
  template: `
    @if (offers().length) {
      <section
        class="offers"
        aria-roledescription="carousel"
        aria-label="Current offers"
        (mouseenter)="pause()"
        (mouseleave)="resume()"
        (focusin)="pause()"
        (focusout)="resume()"
        (touchstart)="pause()"
        (touchend)="resume()"
      >
        <div class="offers-head">
          <div>
            <span class="eyebrow">Limited time</span>
            <h2>Offers you don't want to miss</h2>
          </div>
          <div class="offers-nav">
            <button type="button" (click)="prev()" aria-label="Previous offer">&larr;</button>
            <button type="button" (click)="next()" aria-label="Next offer">&rarr;</button>
          </div>
        </div>

        <div class="slides" aria-live="polite">
          @for (offer of offers(); track offer.id; let i = $index) {
            <article class="slide" [class.active]="i === current()" [attr.aria-hidden]="i !== current()">
              <a class="slide-photo" [routerLink]="['/shop', offer.id]" [tabIndex]="i === current() ? 0 : -1">
                <img [src]="offer.pictureUrl" [alt]="offer.name" [loading]="i === 0 ? 'eager' : 'lazy'" />
                <span class="save-badge">Save {{ offer.discountPercentage }}%</span>
              </a>
              <div class="slide-info">
                <span class="brand">{{ offer.productBrand }} &middot; {{ offer.productType }}</span>
                <h3>{{ offer.name }}</h3>
                <p>{{ offer.description }}</p>
                <div class="price-row">
                  <span class="price">{{ offer.price | currency: 'EGP' : 'symbol' : '1.0-0' }}</span>
                  @if (offer.oldPrice) {
                    <span class="old-price">{{ offer.oldPrice | currency: 'EGP' : 'symbol' : '1.0-0' }}</span>
                  }
                </div>
                <a class="btn btn-accent" [routerLink]="['/shop', offer.id]" [tabIndex]="i === current() ? 0 : -1">
                  Shop this offer
                </a>
              </div>
            </article>
          }
        </div>

        <div class="dots" role="tablist" aria-label="Choose offer">
          @for (offer of offers(); track offer.id; let i = $index) {
            <button
              type="button"
              role="tab"
              [class.active]="i === current()"
              [attr.aria-selected]="i === current()"
              [attr.aria-label]="'Offer ' + (i + 1) + ': ' + offer.name"
              (click)="goTo(i)"
            ></button>
          }
        </div>
        <div class="progress" aria-hidden="true">
          <span [style.animation-play-state]="paused() ? 'paused' : 'running'" [attr.data-slide]="current()"></span>
        </div>
      </section>
    }
  `,
  styles: `
    .offers { margin-top: 3.2rem; }
    .offers-head { display: flex; justify-content: space-between; align-items: end; margin-bottom: 1.4rem; }
    .offers-head h2 { font-size: 2rem; margin: .2rem 0 0; }
    .offers-nav { display: flex; gap: .5rem; }
    .offers-nav button {
      width: 44px; height: 44px; border-radius: 999px; cursor: pointer;
      border: 1px solid var(--line); background: var(--surface); font-size: 1.1rem;
      transition: background .2s, color .2s;
    }
    .offers-nav button:hover { background: var(--accent); border-color: var(--accent); color: #fff; }
    .slides {
      position: relative; border-radius: 22px; overflow: hidden;
      background: linear-gradient(120deg, #2a1c14, #4a2417 70%, #9a3b26);
      box-shadow: var(--shadow); min-height: 380px;
    }
    .slide {
      position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 1fr;
      opacity: 0; transform: translateX(48px); pointer-events: none;
      transition: opacity .65s ease, transform .65s ease;
    }
    .slide.active { position: relative; opacity: 1; transform: none; pointer-events: auto; }
    .slide-photo { position: relative; display: block; min-height: 380px; }
    .slide-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .save-badge {
      position: absolute; top: 1.1rem; left: 1.1rem; background: var(--accent); color: #fff;
      padding: .4rem .9rem; border-radius: 999px; font-weight: 800; font-size: .9rem;
      box-shadow: var(--shadow); transform: rotate(-3deg);
    }
    .slide-info { color: #faf7f2; padding: 2.6rem 2.8rem; display: flex; flex-direction: column; justify-content: center; gap: .7rem; }
    .slide-info .brand { font-size: .74rem; text-transform: uppercase; letter-spacing: .16em; color: var(--gold); font-weight: 700; }
    .slide-info h3 { font-size: clamp(1.7rem, 3.4vw, 2.5rem); margin: 0; }
    .slide-info p { color: rgba(250,247,242,.82); margin: 0; max-width: 26rem; }
    .price-row { display: flex; align-items: baseline; gap: .8rem; margin: .4rem 0 .8rem; }
    .price { font-size: 1.9rem; font-weight: 800; }
    .old-price { text-decoration: line-through; color: rgba(250,247,242,.6); font-size: 1.15rem; }
    .slide-info .btn { align-self: flex-start; }
    .dots { display: flex; justify-content: center; gap: .5rem; margin-top: 1rem; }
    .dots button {
      width: 10px; height: 10px; border-radius: 999px; border: none; cursor: pointer; padding: 0;
      background: var(--line); transition: width .3s, background .3s;
    }
    .dots button.active { width: 30px; background: var(--accent); }
    .progress { height: 3px; background: var(--line); border-radius: 999px; margin-top: .8rem; overflow: hidden; }
    .progress span { display: block; height: 100%; background: var(--accent); transform-origin: left; animation: offer-progress 4s linear infinite; }
    @keyframes offer-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @media (max-width: 820px) {
      .slide { grid-template-columns: 1fr; }
      .slide-photo { min-height: 260px; }
      .slide-info { padding: 1.6rem; }
    }
    @media (prefers-reduced-motion: reduce) {
      .slide { transition: none; transform: none; }
      .progress { display: none; }
    }
  `,
})
export class OffersSlider implements OnInit {
  offers = input.required<Product[]>();
  current = signal(0);
  paused = signal(false);
  private timer: ReturnType<typeof setInterval> | null = null;
  private destroyRef = inject(DestroyRef);
  private reducedMotion = computed(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  ngOnInit(): void {
    this.start();
    this.destroyRef.onDestroy(() => this.stop());
  }

  private start(): void {
    this.stop();
    if (this.reducedMotion() || this.offers().length < 2) return;
    this.timer = setInterval(() => {
      if (!this.paused()) this.next();
    }, 4000);
  }

  private stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  next(): void {
    this.current.update((i) => (i + 1) % this.offers().length);
  }

  prev(): void {
    this.current.update((i) => (i - 1 + this.offers().length) % this.offers().length);
    this.start();
  }

  goTo(index: number): void {
    this.current.set(index);
    this.start();
  }

  pause(): void {
    this.paused.set(true);
  }

  resume(): void {
    this.paused.set(false);
  }
}
