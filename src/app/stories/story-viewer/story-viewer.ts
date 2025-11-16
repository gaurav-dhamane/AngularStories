import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faTimes, faChevronLeft, faChevronRight, faTrash } from '@fortawesome/free-solid-svg-icons';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { StoryService, PublishedStory } from '../services/story.service';

@Component({
  selector: 'app-story-viewer',
  standalone: true,
  imports: [CommonModule, FontAwesomeModule],
  templateUrl: './story-viewer.html',
  styleUrl: './story-viewer.css',
})
export class StoryViewer implements OnInit, OnDestroy {
  faTimes = faTimes;
  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;
  faTrash = faTrash;

  stories: PublishedStory[] = [];
  currentStoryIndex: number = 0;
  progressPercentage: number = 0;
  imageWidth: number = 0;
  imageHeight: number = 0;
  imageOffsetTop: number = 0;
  imageOffsetLeft: number = 0;
  
  private progressInterval: any;
  private storyDuration: number = 5; // seconds
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    private router: Router,
    private storyService: StoryService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadStories();
    this.startStoryProgress();
    this.setupResizeObserver();
  }

  private setupResizeObserver(): void {
    // Watch for container size changes and recalculate image position
    setTimeout(() => {
      this.updateImageDimensions();
      
      this.resizeObserver = new ResizeObserver(() => {
        this.updateImageDimensions();
      });

      const container = document.querySelector('.story-content') as HTMLElement;
      if (container) {
        this.resizeObserver.observe(container);
      }
    }, 100);
  }

  private updateImageDimensions(): void {
    const image = document.querySelector('.story-image') as HTMLImageElement;
    const container = document.querySelector('.story-content') as HTMLElement;

    if (image && container) {
      // Get image actual rendered size
      const rect = image.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      this.imageWidth = rect.width;
      this.imageHeight = rect.height;
      this.imageOffsetTop = rect.top - containerRect.top;
      this.imageOffsetLeft = rect.left - containerRect.left;
    }
  }

  private loadStories(): void {
    this.storyService.getAllStories().subscribe((stories) => {
      if (stories.length > 0) {
        this.stories = stories.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      } else {
        // Fallback to demo stories if none exist
        this.stories = this.getDemoStories();
      }
    });
  }

  private getDemoStories(): PublishedStory[] {
    return [
      {
        id: 'demo_1',
        imageData: 'https://via.placeholder.com/400x600?text=Demo+Story+1',
        textLayers: [
          {
            id: 'layer_1',
            content: 'Welcome to Stories!',
            color: '#ffffff',
            fontSize: 24,
            alignment: 'center',
            position: { top: 50, left: 50 },
          },
        ],
        canvasDimensions: { width: 400, height: 600 },
        duration: 5,
        createdAt: new Date(Date.now() - 3600000),
        viewCount: 0,
      },
      {
        id: 'demo_2',
        imageData: 'https://via.placeholder.com/400x600?text=Demo+Story+2',
        textLayers: [
          {
            id: 'layer_1',
            content: 'Create your own stories',
            color: '#000000',
            fontSize: 20,
            alignment: 'center',
            position: { top: 60, left: 50 },
          },
        ],
        canvasDimensions: { width: 400, height: 600 },
        duration: 5,
        createdAt: new Date(Date.now() - 7200000),
        viewCount: 0,
      },
    ];
  }

  ngOnDestroy(): void {
    this.clearProgress();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  get currentStory(): PublishedStory {
    return this.stories[this.currentStoryIndex];
  }

  /**
   * Get absolute pixel position of text based on image dimensions
   * This ensures text stays in the exact same spot regardless of screen size
   */
  getAbsoluteTextPosition(position?: { top: number; left: number }) {
    const story = this.currentStory;
    if (!story || !story.canvasDimensions || this.imageWidth === 0) {
      return { top: 0, left: 0 };
    }

    // Use provided position or fall back to story's textPosition
    const textPos = position || story.textPosition || { top: 50, left: 50 };

    // Convert percentage position to pixels in the original canvas
    const originalTopPx = (textPos.top / 100) * story.canvasDimensions.height;
    const originalLeftPx = (textPos.left / 100) * story.canvasDimensions.width;

    // Scale to current image size
    const scaleX = this.imageWidth / story.canvasDimensions.width;
    const scaleY = this.imageHeight / story.canvasDimensions.height;

    const scaledTopPx = originalTopPx * scaleY;
    const scaledLeftPx = originalLeftPx * scaleX;

    // Add image offset to get absolute position in container
    return {
      top: this.imageOffsetTop + scaledTopPx,
      left: this.imageOffsetLeft + scaledLeftPx,
    };
  }

  /**
   * Calculate responsive font size based on image scale
   */
  getResponsiveFontSize(baseFontSize?: number): number {
    const story = this.currentStory;
    if (!story || !story.canvasDimensions || this.imageWidth === 0) {
      return baseFontSize || story?.textFontSize || 24;
    }

    // Use provided font size or fall back to story's textFontSize
    const fontSize = baseFontSize || story.textFontSize || 24;

    // Scale font size based on the smaller scale factor to maintain readability
    const scaleX = this.imageWidth / story.canvasDimensions.width;
    const scaleY = this.imageHeight / story.canvasDimensions.height;
    const scale = Math.min(scaleX, scaleY); // Use smaller scale to keep text readable

    const scaledSize = fontSize * scale;
    return Math.max(10, Math.min(96, scaledSize)); // Constrain between 10-96px
  }

  startStoryProgress(): void {
    this.clearProgress();
    this.progressPercentage = 0;
    this.storyDuration = this.currentStory.duration;
    const increment = 100 / (this.storyDuration * 100);

    this.progressInterval = setInterval(() => {
      this.progressPercentage += increment;

      if (this.progressPercentage >= 100) {
        this.nextStory();
      }
    }, 10);
  }

  clearProgress(): void {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
    }
  }

  nextStory(): void {
    if (this.currentStoryIndex < this.stories.length - 1) {
      this.currentStoryIndex++;
      this.startStoryProgress();
    } else {
      this.closeViewer();
    }
  }

  previousStory(): void {
    if (this.currentStoryIndex > 0) {
      this.currentStoryIndex--;
      this.startStoryProgress();
    }
  }

  closeViewer(): void {
    this.clearProgress();
    this.router.navigateByUrl('/');
  }

  onStoryImageClick(event: MouseEvent): void {
    const image = event.currentTarget as HTMLElement;
    const clickX = (event as MouseEvent).offsetX;
    const imageWidth = image.offsetWidth;

    if (clickX < imageWidth / 2) {
      this.previousStory();
    } else {
      this.nextStory();
    }
  }

  deleteCurrentStory(): void {
    const currentStory = this.currentStory;
    
    if (confirm(`Delete story by ${currentStory.id}? This cannot be undone.`)) {
      this.storyService.deleteStory(currentStory.id).subscribe(
        (success) => {
          if (success) {
            this.toastr.success('Story deleted', 'Success');
            this.clearProgress();
            
            // Reload stories
            this.storyService.getAllStories().subscribe((stories) => {
              this.stories = stories.sort((a, b) => 
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              );
              
              if (this.stories.length === 0) {
                // No more stories, go back
                this.router.navigateByUrl('/');
              } else if (this.currentStoryIndex >= this.stories.length) {
                // Adjust index if it's out of bounds
                this.currentStoryIndex = this.stories.length - 1;
              }
              
              this.startStoryProgress();
            });
          } else {
            this.toastr.error('Failed to delete story', 'Error');
          }
        }
      );
    }
  }
}

