import { Component, ElementRef, Input, OnDestroy, AfterViewInit } from '@angular/core';
import { mountScene, type Kind } from './scene-core';

@Component({
  selector: 'app-scene3d',
  standalone: true,
  template: '',
  host: { class: 'scene3d', 'aria-hidden': 'true' }
})
export class Scene3d implements AfterViewInit, OnDestroy {
  @Input() kind: Kind = 'estate';
  @Input() accent = '#0f766e';
  @Input() shift = false;
  private dispose?: () => void;
  constructor(private ref: ElementRef<HTMLElement>) {}
  ngAfterViewInit() { this.dispose = mountScene(this.ref.nativeElement, this.kind, this.accent, this.shift); }
  ngOnDestroy() { this.dispose?.(); }
}
