# Story Service & Temp DB

## Overview
Stories are now persisted using the `StoryService` which saves data to a JSON file in a virtual `tempDB` folder using browser's localStorage.

## How It Works

### 1. **Story Service** (`src/app/stories/services/story.service.ts`)
- Manages all story operations (create, read, update, delete)
- Uses localStorage as a temporary database (since browsers can't access server file system)
- Automatically loads/saves story data

### 2. **Data Storage**
- **Storage Location**: `localStorage` with key: `tempDB/stories.json`
- **Format**: JSON array of published stories
- **Data Structure**:
```typescript
{
  id: string;
  imageData: string;           // base64 image
  textContent: string;         // text overlay
  textColor: string;           // hex color
  textFontSize: number;        // font size in px
  textAlignment: string;       // left/center/right
  textPosition: {
    top: number;              // percentage 0-100
    left: number;             // percentage 0-100
  };
  duration: number;           // seconds
  createdAt: Date;            // timestamp
  viewCount: number;          // total views
}
```

## Available Methods

### `publishStory(storyData)`
Publishes a new story and saves it.
```typescript
this.storyService.publishStory({
  imageData: base64String,
  textContent: "Your text",
  textColor: "#000000",
  textFontSize: 24,
  textAlignment: "center",
  textPosition: { top: 50, left: 50 },
  duration: 5
}).subscribe(story => console.log('Published:', story));
```

### `getAllStories()`
Returns all published stories.
```typescript
this.storyService.getAllStories().subscribe(stories => {
  console.log('All stories:', stories);
});
```

### `getStoryById(id)`
Returns a specific story by ID.
```typescript
this.storyService.getStoryById('story_123').subscribe(story => {
  console.log('Story:', story);
});
```

### `deleteStory(id)`
Deletes a story by ID.
```typescript
this.storyService.deleteStory('story_123').subscribe(success => {
  console.log('Deleted:', success);
});
```

### `updateStory(id, updates)`
Updates story data.
```typescript
this.storyService.updateStory('story_123', {
  textContent: "Updated text",
  viewCount: 10
}).subscribe(story => console.log('Updated:', story));
```

### `exportStoriesAsFile()`
Downloads stories as a JSON file.
```typescript
this.storyService.exportStoriesAsFile();
```

### `importStoriesFromFile(file)`
Imports stories from a JSON file.
```typescript
this.storyService.importStoriesFromFile(selectedFile).subscribe(success => {
  console.log('Imported:', success);
});
```

### `getStoriesStream()`
Gets an observable stream of stories.
```typescript
this.storyService.getStoriesStream().subscribe(stories => {
  console.log('Stories updated:', stories);
});
```

## Viewing Saved Data

To view your saved stories in the browser:

1. Open DevTools (F12)
2. Go to **Application** → **Local Storage**
3. Find `tempDB/stories.json` key
4. View the JSON data

## Migration to Real DB

When you're ready to connect to a real database, just replace the storage logic in `StoryService`:

1. Replace `saveStoriesToFile()` with HTTP POST to backend
2. Replace `loadStoriesFromFile()` with HTTP GET from backend
3. Keep the same service interface for component compatibility

Example migration:
```typescript
// Before: localStorage
private saveStoriesToFile(): void {
  localStorage.setItem(`${this.dbFolderPath}/${this.dbFileName}`, jsonData);
}

// After: API call
private saveStoriesToFile(): void {
  this.http.post('/api/stories', this.storiesDB).subscribe(...);
}
```

## Current Features

✅ Create and publish stories with text, color, size, and position  
✅ View all published stories with proper text styling  
✅ Auto-progress through stories with progress bars  
✅ Persistent storage using localStorage  
✅ Export/Import stories as JSON files  
✅ Full CRUD operations  
✅ Observable streams for reactive updates  

## Notes

- Stories are stored in browser's localStorage (5-10MB limit)
- Base64 images can be large - consider image compression before publishing
- When switching to real DB, use actual image URLs instead of base64
- LocalStorage persists until browser cache is cleared
