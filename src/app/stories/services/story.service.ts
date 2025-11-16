import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';

export interface TextPosition {
  top: number;
  left: number;
}

export interface CanvasDimensions {
  width: number;
  height: number;
}

export interface TextLayer {
  id: string;
  content: string;
  color: string;
  fontSize: number;
  position: TextPosition;
  alignment: 'left' | 'center' | 'right';
}

export interface PublishedStory {
  id: string;
  userId?: string;
  imageData: string; // base64
  textLayers: TextLayer[]; // Multiple text layers
  canvasDimensions: CanvasDimensions; // Store original canvas size
  duration: number;
  createdAt: Date;
  viewCount?: number;
  // Legacy single-text fields for backward compatibility
  textContent?: string;
  textColor?: string;
  textFontSize?: number;
  textAlignment?: 'left' | 'center' | 'right';
  textPosition?: TextPosition;
}

@Injectable({
  providedIn: 'root',
})
export class StoryService {
  private stories$ = new BehaviorSubject<PublishedStory[]>([]);
  private storiesDB: PublishedStory[] = [];
  private dbFileName = 'stories.json';
  private dbFolderPath = 'tempDB';

  constructor() {
    this.loadStoriesFromFile();
  }

  /**
   * Save story to tempDB/stories.json file
   */
  publishStory(storyData: Omit<PublishedStory, 'id' | 'createdAt'>): Observable<PublishedStory> {
    const newStory: PublishedStory = {
      id: this.generateId(),
      createdAt: new Date(),
      viewCount: 0,
      ...storyData,
    };

    this.storiesDB.push(newStory);
    this.saveStoriesToFile();
    this.stories$.next([...this.storiesDB]);

    console.log('Story published and saved:', newStory);
    return of(newStory);
  }

  /**
   * Get all stories from memory
   */
  getAllStories(): Observable<PublishedStory[]> {
    return of([...this.storiesDB]);
  }

  /**
   * Get story by ID
   */
  getStoryById(id: string): Observable<PublishedStory | undefined> {
    return of(this.storiesDB.find((story) => story.id === id));
  }

  /**
   * Delete story by ID
   */
  deleteStory(id: string): Observable<boolean> {
    const index = this.storiesDB.findIndex((story) => story.id === id);
    if (index > -1) {
      this.storiesDB.splice(index, 1);
      this.saveStoriesToFile();
      this.stories$.next([...this.storiesDB]);
      console.log('Story deleted:', id);
      return of(true);
    }
    return of(false);
  }

  /**
   * Update story
   */
  updateStory(id: string, updates: Partial<PublishedStory>): Observable<PublishedStory | undefined> {
    const story = this.storiesDB.find((s) => s.id === id);
    if (story) {
      const updated = { ...story, ...updates };
      const index = this.storiesDB.findIndex((s) => s.id === id);
      this.storiesDB[index] = updated;
      this.saveStoriesToFile();
      this.stories$.next([...this.storiesDB]);
      console.log('Story updated:', updated);
      return of(updated);
    }
    return of(undefined);
  }

  /**
   * Get stories as observable stream
   */
  getStoriesStream(): Observable<PublishedStory[]> {
    return this.stories$.asObservable();
  }

  /**
   * Save stories to JSON file in localStorage/sessionStorage
   * (Since we can't access server file system from browser, we use localStorage as tempDB substitute)
   */
  private saveStoriesToFile(): void {
    try {
      const jsonData = JSON.stringify(this.storiesDB, null, 2);
      console.log('Saving stories to localStorage:', jsonData);
      localStorage.setItem(`${this.dbFolderPath}/${this.dbFileName}`, jsonData);
      // console.log(`Stories saved to localStorage: ${this.dbFolderPath}/${this.dbFileName}`);
    } catch (error) {
      console.error('Error saving stories to file:', error);
    }
  }

  /**
   * Load stories from JSON file in localStorage
   */
  private loadStoriesFromFile(): void {
    try {
      const jsonData = localStorage.getItem(`${this.dbFolderPath}/${this.dbFileName}`);
      if (jsonData) {
        this.storiesDB = JSON.parse(jsonData);
        this.stories$.next([...this.storiesDB]);
        console.log(`Stories loaded from localStorage: ${this.storiesDB.length} story(ies) found`);
      }
    } catch (error) {
      console.error('Error loading stories from file:', error);
      this.storiesDB = [];
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `story_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Clear all stories (for testing)
   */
  clearAllStories(): void {
    this.storiesDB = [];
    this.saveStoriesToFile();
    this.stories$.next([...this.storiesDB]);
    console.log('All stories cleared');
  }

  /**
   * Export stories as JSON file for download
   */
  exportStoriesAsFile(): void {
    const jsonData = JSON.stringify(this.storiesDB, null, 2);
    const blob = new Blob([jsonData], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${this.dbFileName}`;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  /**
   * Import stories from JSON file
   */
  importStoriesFromFile(file: File): Observable<boolean> {
    return new Observable((observer) => {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        try {
          const data = JSON.parse(e.target.result);
          if (Array.isArray(data)) {
            this.storiesDB = data;
            this.saveStoriesToFile();
            this.stories$.next([...this.storiesDB]);
            console.log(`Stories imported: ${data.length} story(ies)`);
            observer.next(true);
          } else {
            observer.error('Invalid file format');
          }
        } catch (error) {
          observer.error('Error parsing file');
        }
        observer.complete();
      };
      reader.readAsText(file);
    });
  }
}
