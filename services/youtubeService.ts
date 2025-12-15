import { YouTubeVideo } from '../types';

const API_KEY = 'AIzaSyDGajgPyhQEI9Mk-vVt5tuZAK8iiinY0RY';

export const searchYouTubeVideos = async (query: string): Promise<YouTubeVideo[]> => {
  try {
    // Appending "math education" to ensure educational content
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=2&q=${encodeURIComponent(query + " math tutorial")}&type=video&videoEmbeddable=true&key=${API_KEY}`;
    
    const response = await fetch(searchUrl);
    
    if (!response.ok) {
        // If quota exceeded or other error, fail gracefully
        console.warn("YouTube API Error:", response.statusText);
        return [];
    }

    const data = await response.json();
    if (!data.items) return [];

    return data.items.map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      thumbnail: item.snippet.thumbnails.medium.url,
      channelTitle: item.snippet.channelTitle
    }));
  } catch (error) {
    console.error("YouTube search error", error);
    return [];
  }
};