import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faTimes, faPlus, faArrowUp, faArrowDown, faArrowLeft, faArrowRight, faSmile, faImages, faTrash, faCheck } from '@fortawesome/free-solid-svg-icons';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { DraggableTextDirective } from './draggable-text.directive';
import { StoryService } from '../services/story.service';

interface TextPosition {
  top: number;
  left: number;
}

interface TextLayer {
  id: string;
  content: string;
  color: string;
  fontSize: number;
  position: TextPosition;
  alignment: 'left' | 'center' | 'right';
}

@Component({
  selector: 'app-story-maker',
  standalone: true,
  imports: [CommonModule, FormsModule, FontAwesomeModule, DraggableTextDirective],
  templateUrl: './story-maker.html',
  styleUrl: './story-maker.css',
})
export class StoryMaker {
  faTimes = faTimes;
  faPlus = faPlus;
  faArrowUp = faArrowUp;
  faArrowDown = faArrowDown;
  faArrowLeft = faArrowLeft;
  faArrowRight = faArrowRight;
  faSmile = faSmile;
  faImages = faImages;
  faTrash = faTrash;
  faCheck = faCheck;

  // Multiple text layers
  textLayers: TextLayer[] = [];
  currentTextLayerId: string | null = null;
  inputText: string = '';
  selectedColor: string = '#000000';
  selectedFontSize: number = 24;
  previewImage: string | null = null;
  isPublishing: boolean = false;
  showEmojiPicker: boolean = false;
  // Modal state for on-canvas text input
  showTextModal: boolean = false;

  // Popular emojis for quick access
  popularEmojis = ['😀', '😂', '😍', '🎉', '🔥', '✨', '👍', '💯', '🎨', '📸', '🌟', '💬', '👏', '🎭', '🎪', '🎯'];

  // All emoji categories
  emojiCategories = {
    smileys: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '🥲', '😋', '😛', '😜', '🤪', '😌', '😔', '😑', '😐', '😶', '🥱', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤮', '🤮', '🤮'],
    hearts: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '💌', '💋', '💯'],
    gestures: ['👋', '🤚', '🖐', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👍', '👎', '👊', '👏', '🙌', '👐', '🤲', '🤝', '🤜', '🤛', '🫱', '🫲'],
    celebration: ['🎉', '🎊', '🎈', '🎀', '🎁', '🏆', '🥇', '🥈', '🥉', '⭐', '🌟', '✨', '⚡', '💫', '🎆', '🎇', '🎃', '🎄', '🎋', '🎍', '🎎', '🎏'],
    symbols: ['❤️', '💔', '💕', '💖', '💗', '💘', '💝', '💞', '💓', '✨', '🔥', '💯', '💢', '⭐', '🌟', '✌️', '👍', '👌', '🤐', '🤫', '🤬'],
  };

  constructor(
    private router: Router,
    private toastr: ToastrService,
    private storyService: StoryService
  ) {}

  // Cancel and go to main menu immediately (no confirmation)
  cancelToMain(): void {
    this.router.navigateByUrl('/');
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.previewImage = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  publishStory(): void {
    if (!this.previewImage) {
      this.toastr.warning('Please select an image for your story', 'Warning');
      return;
    }

    if (this.textLayers.length === 0) {
      this.toastr.warning('Please add some text to your story', 'Warning');
      return;
    }

    this.isPublishing = true;

    // Get canvas dimensions from preview element
    const previewCanvas = document.querySelector('.preview-canvas') as HTMLElement;
    const canvasDimensions = {
      width: previewCanvas?.offsetWidth || 400,
      height: previewCanvas?.offsetHeight || 600,
    };

    const storyData = {
      imageData: this.previewImage,
      textLayers: this.textLayers,
      canvasDimensions: canvasDimensions,
      duration: 5,
    };

    this.storyService.publishStory(storyData).subscribe(
      (story) => {
        this.isPublishing = false;
        this.toastr.success('Story published successfully!', 'Success');
        console.log('Published story:', story);
        setTimeout(() => {
          this.router.navigateByUrl('/');
        }, 1500);
      },
      (error) => {
        this.isPublishing = false;
        this.toastr.error('Error publishing story', 'Error');
        console.error('Error publishing story:', error);
      }
    );
  }

  closeBuilder(): void {
    if (this.textLayers.length > 0 || this.previewImage) {
      if (confirm('Are you sure? Your story will not be saved.')) {
        this.router.navigateByUrl('/');
      }
    } else {
      this.router.navigateByUrl('/');
    }
  }

  resetBuilder(): void {
    this.textLayers = [];
    this.currentTextLayerId = null;
    this.inputText = '';
    this.selectedColor = '#000000';
    this.selectedFontSize = 24;
    this.previewImage = null;
  }

  // Add a new text layer
  addTextLayer(): void {
    if (!this.inputText.trim()) {
      this.toastr.warning('Please enter text', 'Warning');
      return;
    }

    const newLayer: TextLayer = {
      id: Math.random().toString(36).substr(2, 9),
      content: this.inputText,
      color: this.selectedColor,
      fontSize: this.selectedFontSize,
      position: { top: 50, left: 50 },
      alignment: 'center',
    };

    this.textLayers.push(newLayer);
    this.currentTextLayerId = newLayer.id;
    this.inputText = '';
    this.toastr.success('Text layer added', 'Success');
  }

  // Select a text layer for editing
  selectTextLayer(id: string): void {
    const layer = this.textLayers.find(l => l.id === id);
    if (layer) {
      this.currentTextLayerId = id;
      this.inputText = layer.content;
      this.selectedColor = layer.color;
      this.selectedFontSize = layer.fontSize;
      // open the modal to edit this layer
      this.openTextModal(id);
    }
  }

  // Delete a text layer
  deleteTextLayer(id: string): void {
    this.textLayers = this.textLayers.filter(l => l.id !== id);
    if (this.currentTextLayerId === id) {
      this.currentTextLayerId = this.textLayers[0]?.id || null;
      if (this.currentTextLayerId) {
        this.selectTextLayer(this.currentTextLayerId);
      } else {
        this.inputText = '';
        this.selectedColor = '#000000';
        this.selectedFontSize = 24;
      }
    }
  }

  // Update current text layer
  updateCurrentLayer(): void {
    if (!this.currentTextLayerId) return;

    const layer = this.textLayers.find(l => l.id === this.currentTextLayerId);
    if (layer) {
      layer.color = this.selectedColor;
      layer.fontSize = this.selectedFontSize;
    }
  }

  moveTextUp(): void {
    if (!this.currentTextLayerId) return;
    const layer = this.textLayers.find(l => l.id === this.currentTextLayerId);
    if (layer && layer.position.top > 0) {
      layer.position.top -= 5;
    }
  }

  moveTextDown(): void {
    if (!this.currentTextLayerId) return;
    const layer = this.textLayers.find(l => l.id === this.currentTextLayerId);
    if (layer && layer.position.top < 100) {
      layer.position.top += 5;
    }
  }

  moveTextLeft(): void {
    if (!this.currentTextLayerId) return;
    const layer = this.textLayers.find(l => l.id === this.currentTextLayerId);
    if (layer && layer.position.left > 0) {
      layer.position.left -= 5;
    }
  }

  moveTextRight(): void {
    if (!this.currentTextLayerId) return;
    const layer = this.textLayers.find(l => l.id === this.currentTextLayerId);
    if (layer && layer.position.left < 100) {
      layer.position.left += 5;
    }
  }

  setTextAlignment(alignment: 'left' | 'center' | 'right'): void {
    if (!this.currentTextLayerId) return;
    const layer = this.textLayers.find(l => l.id === this.currentTextLayerId);
    if (layer) {
      layer.alignment = alignment;
    }
  }

  onTextPositionChange(newPosition: TextPosition): void {
    if (!this.currentTextLayerId) return;
    const layer = this.textLayers.find(l => l.id === this.currentTextLayerId);
    if (layer) {
      layer.position = newPosition;
    }
  }

  toggleEmojiPicker(): void {
    this.showEmojiPicker = !this.showEmojiPicker;
  }

  closeEmojiPicker(): void {
    this.showEmojiPicker = false;
  }

  addEmoji(emoji: string): void {
    this.inputText += emoji;
  }

  // Expose current layer for template convenience
  get currentTextLayer(): TextLayer | undefined {
    return this.currentLayer;
  }

  // Open the on-canvas text modal. If id provided, pre-fill for editing.
  openTextModal(editLayerId?: string): void {
    if (editLayerId) {
      const layer = this.textLayers.find(l => l.id === editLayerId);
      if (layer) {
        this.currentTextLayerId = layer.id;
        this.inputText = layer.content;
        this.selectedColor = layer.color;
        this.selectedFontSize = layer.fontSize;
      }
    } else {
      // new layer defaults
      this.currentTextLayerId = null;
      this.inputText = '';
      this.selectedColor = '#000000';
      this.selectedFontSize = 24;
    }

    this.showTextModal = true;
    // close emoji picker if open
    this.showEmojiPicker = false;
  }

  closeTextModal(): void {
    this.showTextModal = false;
    this.inputText = '';
  }

  confirmAddOrUpdate(): void {
    if (this.currentTextLayerId) {
      // update existing
      const layer = this.textLayers.find(l => l.id === this.currentTextLayerId);
      if (layer) {
        layer.content = this.inputText;
        layer.color = this.selectedColor;
        layer.fontSize = this.selectedFontSize;
        this.toastr.success('Text layer updated', 'Updated');
      }
    } else {
      // add new layer
      this.addTextLayer();
    }

    this.closeTextModal();
  }

  getCategoryEmojis(category: keyof typeof this.emojiCategories): string[] {
    return this.emojiCategories[category];
  }

  // Getter methods for template
  get currentLayer(): TextLayer | undefined {
    return this.textLayers.find(l => l.id === this.currentTextLayerId);
  }

  get currentAlignment(): 'left' | 'center' | 'right' {
    return this.currentLayer?.alignment || 'center';
  }

  get currentPosition(): TextPosition {
    return this.currentLayer?.position || { top: 0, left: 0 };
  }
}
