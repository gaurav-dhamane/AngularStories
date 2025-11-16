import { Directive, ElementRef, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';

interface TextPosition {
  top: number;
  left: number;
}

@Directive({
  selector: '[appDraggableText]',
  standalone: true,
})
export class DraggableTextDirective implements OnInit, OnDestroy {
  @Input() appDraggableText: boolean = false;
  @Output() positionChange = new EventEmitter<TextPosition>();

  private isDragging = false;
  private startX = 0;
  private startY = 0;
  private currentLeft = 0;
  private currentTop = 0;
  private rafId: number | null = null;
  // stable bound handlers so add/removeEventListener can reference same function
  private boundPointerDown: any;
  private boundPointerMove: any;
  private boundPointerUp: any;
  private pointerOffsetX: number = 0;
  private pointerOffsetY: number = 0;
  private activePointerId: number | null = null;

  constructor(private el: ElementRef) {}

  ngOnInit(): void {
    if (this.appDraggableText) {
      // prepare bound handlers
      this.boundPointerDown = this.onPointerDown.bind(this);
      this.boundPointerMove = this.onPointerMove; // arrow function already bound
      this.boundPointerUp = this.onPointerUp; // arrow function already bound
      this.setupDragHandlers();
    }
  }

  ngOnDestroy(): void {
    this.cleanupEventListeners();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
  }

  private setupDragHandlers(): void {
    const element = this.el.nativeElement;
    element.style.cursor = 'grab';
    element.style.touchAction = 'none'; // Prevent default touch behavior
    // Prefer pointer events when available
    if (window.PointerEvent) {
      element.addEventListener('pointerdown', this.boundPointerDown, { passive: false });
    } else {
      // Mouse
      element.addEventListener('mousedown', this.boundPointerDown, { passive: false });
      // Touch
      element.addEventListener('touchstart', this.boundPointerDown, { passive: false });
    }
  }

  private cleanupEventListeners(): void {
    // remove any document-level listeners using the same bound references
    try {
      if (window.PointerEvent) {
        document.removeEventListener('pointermove', this.boundPointerMove);
        document.removeEventListener('pointerup', this.boundPointerUp);
      } else {
        document.removeEventListener('mousemove', this.boundPointerMove);
        document.removeEventListener('mouseup', this.boundPointerUp);
        document.removeEventListener('touchmove', this.boundPointerMove);
        document.removeEventListener('touchend', this.boundPointerUp);
      }
    } catch (e) {
      // no-op
    }

    // and remove element listeners
    const element = this.el.nativeElement;
    if (window.PointerEvent) {
      element.removeEventListener('pointerdown', this.boundPointerDown);
    } else {
      element.removeEventListener('mousedown', this.boundPointerDown);
      element.removeEventListener('touchstart', this.boundPointerDown);
    }
  }

  private onPointerDown(event: any): void {
    // prevent text selection / page scroll
    if (event && event.cancelable) event.preventDefault();

    const element = this.el.nativeElement;
    const container = element.closest('.preview-canvas') as HTMLElement || element.parentElement as HTMLElement;

    if (!container) return;

    this.isDragging = true;

    const coords = this.getClientCoords(event);
    if (!coords) return;

    this.startX = coords.x;
    this.startY = coords.y;

    const rect = element.getBoundingClientRect();
    // compute pointer offset from element center (in client coords)
    const elementCenterClientX = rect.left + rect.width / 2;
    const elementCenterClientY = rect.top + rect.height / 2;
    this.pointerOffsetX = this.startX - elementCenterClientX;
    this.pointerOffsetY = this.startY - elementCenterClientY;
    const parentRect = container.getBoundingClientRect();

    // element has transform: translate(-50%, -50%) so left/top refer to center
    const centerX = (rect.left - parentRect.left) + rect.width / 2;
    const centerY = (rect.top - parentRect.top) + rect.height / 2;

    this.currentLeft = (centerX / (parentRect.width || 1)) * 100;
    this.currentTop = (centerY / (parentRect.height || 1)) * 100;

    element.style.cursor = 'grabbing';
    // If pointer events are used, capture the pointer to keep receiving events
    if (typeof (event as PointerEvent).pointerId !== 'undefined' && element.setPointerCapture) {
      try {
        element.setPointerCapture((event as PointerEvent).pointerId);
        this.activePointerId = (event as PointerEvent).pointerId;
      } catch (e) {}
    }

    // Add document-level listeners
    if (window.PointerEvent) {
      document.addEventListener('pointermove', this.boundPointerMove, { passive: false });
      document.addEventListener('pointerup', this.boundPointerUp, { passive: false });
    } else {
      document.addEventListener('mousemove', this.boundPointerMove, { passive: false });
      document.addEventListener('mouseup', this.boundPointerUp, { passive: false });
      document.addEventListener('touchmove', this.boundPointerMove, { passive: false });
      document.addEventListener('touchend', this.boundPointerUp, { passive: false });
    }
  }

  private onPointerMove = (event: any): void => {
    if (!this.isDragging) return;

    if (event && event.cancelable) event.preventDefault();

    // Use RAF for better performance
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }

    this.rafId = requestAnimationFrame(() => {
      const element = this.el.nativeElement;
      const container = element.closest('.preview-canvas') as HTMLElement || element.parentElement as HTMLElement;

      if (!container) return;

      const coords = this.getClientCoords(event);
      if (!coords) return;
      const clientX = coords.x;
      const clientY = coords.y;

      // compute desired center in client coords by keeping initial pointer offset
      const desiredCenterClientX = clientX - this.pointerOffsetX;
      const desiredCenterClientY = clientY - this.pointerOffsetY;

      const parentRect = container.getBoundingClientRect();
      const parentWidth = parentRect.width || 1;
      const parentHeight = parentRect.height || 1;

      const newLeft = ((desiredCenterClientX - parentRect.left) / parentWidth) * 100;
      const newTop = ((desiredCenterClientY - parentRect.top) / parentHeight) * 100;

      const clampedLeft = Math.max(0, Math.min(100, newLeft));
      const clampedTop = Math.max(0, Math.min(100, newTop));

      element.style.left = `${clampedLeft}%`;
      element.style.top = `${clampedTop}%`;

      this.positionChange.emit({ left: clampedLeft, top: clampedTop });
    });
  };

  private onPointerUp = (): void => {
    if (this.isDragging) {
      this.isDragging = false;
      const element = this.el.nativeElement;
      element.style.cursor = 'grab';

      // Remove document-level listeners using bound refs
      try {
        if (window.PointerEvent) {
          document.removeEventListener('pointermove', this.boundPointerMove);
          document.removeEventListener('pointerup', this.boundPointerUp);
        } else {
          document.removeEventListener('mousemove', this.boundPointerMove);
          document.removeEventListener('mouseup', this.boundPointerUp);
          document.removeEventListener('touchmove', this.boundPointerMove);
          document.removeEventListener('touchend', this.boundPointerUp);
        }
      } catch (e) {}

      // release pointer capture if we set it
      if (this.activePointerId !== null && element.releasePointerCapture) {
        try {
          element.releasePointerCapture(this.activePointerId);
        } catch (e) {}
        this.activePointerId = null;
      }

      // emit final position once more to ensure parent receives final values
      const rect = element.getBoundingClientRect();
      const container = element.closest('.preview-canvas') as HTMLElement || element.parentElement as HTMLElement;
      if (container) {
        const parentRect = container.getBoundingClientRect();
        const finalCenterLeft = ((rect.left - parentRect.left) + rect.width / 2) / (parentRect.width || 1) * 100;
        const finalCenterTop = ((rect.top - parentRect.top) + rect.height / 2) / (parentRect.height || 1) * 100;
        this.positionChange.emit({ left: Math.max(0, Math.min(100, finalCenterLeft)), top: Math.max(0, Math.min(100, finalCenterTop)) });
      }
    }
  };

  private getClientCoords(event: any): { x: number; y: number } | null {
    if (!event) return null;
    // PointerEvent or MouseEvent
    if (typeof (window as any).PointerEvent !== 'undefined' && event instanceof PointerEvent) {
      return { x: event.clientX, y: event.clientY };
    }
    if (event instanceof MouseEvent) {
      return { x: event.clientX, y: event.clientY };
    }
    // TouchEvent
    const touch = (event.touches && event.touches[0]) || (event.changedTouches && event.changedTouches[0]);
    if (touch) {
      return { x: touch.clientX, y: touch.clientY };
    }
    return null;
  }
}

