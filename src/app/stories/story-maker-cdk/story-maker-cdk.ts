import { Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DragDropModule, CdkDragMove } from '@angular/cdk/drag-drop';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faPlus, faTimes, faImages, faSmile, faCheck } from '@fortawesome/free-solid-svg-icons';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { StoryService } from '../services/story.service';

interface TextLayerPx {
  id: string;
  content: string;
  color: string;
  fontSize: number;
  alignment: 'left' | 'center' | 'right';
  // position in pixels relative to canvas at time of editing
  leftPx: number;
  topPx: number;
  // the canvas dimensions when these pixels were recorded
  recordedCanvasWidth: number;
  recordedCanvasHeight: number;
}

@Component({
  selector: 'app-story-maker-cdk',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule, FontAwesomeModule],
  templateUrl: './story-maker-cdk.html',
  styleUrls: ['./story-maker-cdk.css'],
})
export class StoryMakerCdk {
  @ViewChild('previewCanvas', { static: true }) previewCanvas!: ElementRef<HTMLElement>;

  faPlus = faPlus;
  faTimes = faTimes;
  faImages = faImages;
  faSmile = faSmile;
  faCheck = faCheck;

  previewImage: string | null = null;
  textLayers: TextLayerPx[] = [];

  inputText: string = '';
  selectedColor: string = '#ffffff';
  selectedFontSize: number = 24;

  isPublishing = false;

  popularEmojis = ['😀','🎉','🔥','👍','💯','✨','📈','🎂','🎁','👏'];
  showTextModal = false;
  selectedLayerId: string | null = null;

  constructor(private router: Router, private toastr: ToastrService, private storyService: StoryService) {}

  onDragEnded(event: any, layer: TextLayerPx): void {
    // Use ONLY the inner text element's position (it has the correct visual location)
    try {
      const wrapper = event.source?.element?.nativeElement as HTMLElement | undefined;
      if (wrapper) {
        const textEl = wrapper.querySelector('.text-layer') as HTMLElement | null;
        if (textEl) {
        //   const textRect = textEl.getBoundingClientRect();
        //   const canvasRect = this.getCanvasRect();

        //   // The text element already has transform: translate(-50%, -50%)
        //   // Its bounding rect center IS the visual center we want to store
        //   const centerX = (textRect.left - canvasRect.left) + textRect.width / 2;
        //   const centerY = (textRect.top - canvasRect.top) + textRect.height / 2;

        //   layer.leftPx = centerX;
        //   layer.topPx = centerY;
        //   layer.recordedCanvasWidth = canvasRect.width || 1;
        //   layer.recordedCanvasHeight = canvasRect.height || 1;

        //   console.log('onDragEnded: centerX=', centerX, 'centerY=', centerY);
        }
      }
    } catch (err) {
      console.error('Error in onDragEnded:', err);
    }
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => this.previewImage = e.target.result;
      reader.readAsDataURL(file);
    }
  }

  getCanvasRect() {
    const el = this.previewCanvas?.nativeElement;
    return el ? el.getBoundingClientRect() : { width: 0, height: 0, left: 0, top: 0 } as DOMRect;
  }

  addTextAtCenter(): void {
    const canvasRect = this.getCanvasRect();
    const newLayer: TextLayerPx = {
      id: Math.random().toString(36).slice(2, 9),
      content: this.inputText || 'New text',
      color: this.selectedColor,
      fontSize: this.selectedFontSize,
      alignment: 'center',
      leftPx: canvasRect.width / 2,
      topPx: canvasRect.height / 2,
      recordedCanvasWidth: canvasRect.width || 1,
      recordedCanvasHeight: canvasRect.height || 1,
    };

    this.textLayers.push(newLayer);
    this.inputText = '';
    this.toastr.success('Text added', 'Success');
  }

  // cdkDragMoved handler: do nothing (CDK handles the visual drag)
  onDragMoved(event: CdkDragMove, layer: TextLayerPx): void {
    // CDK's drag transform handles visual movement
    // We'll capture the position on drag end
  }

  // When rendering, position the wrapper at the stored pixel location
  // Apply scale only if canvas size has changed since the position was recorded
  renderLeft(layer: TextLayerPx): number {
    const canvasRect = this.getCanvasRect();
    const currentWidth = canvasRect.width || 1;
    const recordedWidth = layer.recordedCanvasWidth || 1;
    const scale = currentWidth / recordedWidth;
    const scaledLeft = layer.leftPx * scale;
    // Return the exact position for rendering (wrapper will be at this left position)
    return scaledLeft;
  }

  renderTop(layer: TextLayerPx): number {
    const canvasRect = this.getCanvasRect();
    const currentHeight = canvasRect.height || 1;
    const recordedHeight = layer.recordedCanvasHeight || 1;
    const scale = currentHeight / recordedHeight;
    const scaledTop = layer.topPx * scale;
    // Return the exact position for rendering (wrapper will be at this top position)
    return scaledTop;
  }

  addEmoji(emoji: string) {
    this.inputText += emoji;
  }

  openTextModal(): void {
    this.selectedLayerId = null;
    this.inputText = '';
    this.showTextModal = true;
  }

  closeTextModal(): void {
    this.showTextModal = false;
    this.inputText = '';
  }

  confirmAddOrUpdate(): void {
    // add new layer centered on confirm
    this.addTextAtCenter();
    this.closeTextModal();
  }

  publishStory(): void {
    if (!this.previewImage) { this.toastr.warning('Please select an image'); return; }
    if (this.textLayers.length === 0) { this.toastr.warning('Please add text'); return; }

    // Capture final positions from the DOM right before publishing
    this.textLayers.forEach(layer => {
      try {
        // Find the wrapper element for this layer
        const wrapperId = `text-layer-${layer.id}`;
        const wrapper = document.querySelector(`[data-layer-id="${layer.id}"]`) as HTMLElement | null;
        if (wrapper) {
          const textEl = wrapper.querySelector('.text-layer') as HTMLElement | null;
          if (textEl) {
            const textRect = textEl.getBoundingClientRect();
            const canvasRect = this.getCanvasRect();
            // Store the final visual center position
            layer.leftPx = (textRect.left - canvasRect.left) + textRect.width / 2;
            layer.topPx = (textRect.top - canvasRect.top) + textRect.height / 2;
            layer.recordedCanvasWidth = canvasRect.width || 1;
            layer.recordedCanvasHeight = canvasRect.height || 1;
          }
        }
      } catch (err) {
        console.error('Error capturing position for layer:', layer.id, err);
      }
    });

    this.isPublishing = true;
    const canvasRect = this.getCanvasRect();
    // Map our pixel-based TextLayerPx to the app's TextLayer shape
    const mappedLayers = this.textLayers.map(l => ({
      id: l.id,
      content: l.content,
      color: l.color,
      fontSize: l.fontSize,
      alignment: l.alignment,
      position: { top: l.topPx, left: l.leftPx },
    }));

    const storyData = {
      imageData: this.previewImage,
      textLayers: mappedLayers,
      canvasDimensions: { width: canvasRect.width || 1, height: canvasRect.height || 1 },
      duration: 5,
    };

    this.storyService.publishStory(storyData).subscribe(
      (res) => { this.isPublishing = false; this.toastr.success('Published'); this.router.navigateByUrl('/'); },
      (err) => { this.isPublishing = false; this.toastr.error('Publish failed'); }
    );
  }

  cancel(): void {
    this.router.navigateByUrl('/');
  }
}
