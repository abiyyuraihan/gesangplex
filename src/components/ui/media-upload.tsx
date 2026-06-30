'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Upload, X, Image as ImageIcon, Video, Play } from "lucide-react";
import Image from 'next/image';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface MediaUploadProps {
  images: string[];
  video?: string | null;
  onImagesChange: (urls: string[]) => void;
  onVideoChange?: (url: string | null) => void;
  maxImages?: number;
  disabled?: boolean;
  aspectRatio?: "square" | "video" | "auto"; 
}

export function MediaUpload({ 
  images = [], 
  video, 
  onImagesChange, 
  onVideoChange, 
  maxImages = 4,
  disabled,
  aspectRatio = "auto"
}: MediaUploadProps) {
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

  const handleUpload = async (file: File, type: 'image' | 'video') => {
    try {
      if (type === 'image') setIsUploadingImage(true);
      else setIsUploadingVideo(true);

      const formData = new FormData();
      formData.append('file', file);

      // Proxy Upload (Client -> Server -> R2) to avoid CORS
      const res = await fetch('/api/upload', {
        method: 'PUT',
        body: formData,
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Upload API Error:", res.status, errorText);
        throw new Error(`Failed to upload: ${res.statusText}`);
      }
      
      const { publicUrl } = await res.json();

      // Update state
      if (type === 'image') {
        onImagesChange([...images, publicUrl]);
        toast.success("Image uploaded");
      } else {
        if (onVideoChange) {
          onVideoChange(publicUrl);
          toast.success("Video uploaded");
        }
      }
    } catch (error) {
      console.error("Upload error details:", error);
      if (error instanceof Error) {
        toast.error(`Upload failed: ${error.message}`);
      } else {
        toast.error("Upload failed: Unknown error");
      }
    } finally {
      if (type === 'image') setIsUploadingImage(false);
      else setIsUploadingVideo(false);
    }
  };

  const handleImageInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (images.length >= maxImages) {
      toast.error(`Maximum ${maxImages} images allowed`);
      return;
    }
    handleUpload(file, 'image');
  };

  const handleVideoInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleUpload(file, 'video');
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    onImagesChange(newImages);
  };

  return (
    <div className="space-y-6">
      {/* Images Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-muted-foreground">
            Product Images ({images.length}/{maxImages})
          </label>
          <span className="text-xs text-muted-foreground">
            {aspectRatio === 'square' ? '1:1 Square Required' : 'Auto Aspect Ratio'}
          </span>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {images.map((url, index) => (
            <div 
              key={index} 
              className={cn(
                "relative rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 group",
                aspectRatio === 'square' ? "aspect-square" : "aspect-[4/5]"
              )}
            >
              <Image 
                src={url} 
                alt={`Image ${index + 1}`} 
                fill 
                className="object-cover" 
                unoptimized
              />
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button 
                  type="button" 
                  variant="destructive" 
                  size="icon" 
                  className="h-6 w-6"
                  onClick={() => removeImage(index)}
                  disabled={disabled}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}

          {images.length < maxImages && (
            <div className={cn(
              "relative rounded-lg border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex flex-col items-center justify-center cursor-pointer",
              aspectRatio === 'square' ? "aspect-square" : "aspect-[4/5]"
            )}>
              <Input 
                type="file" 
                accept="image/*" 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                onChange={handleImageInput}
                disabled={disabled || isUploadingImage}
              />
              {isUploadingImage ? (
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              ) : (
                <>
                  <ImageIcon className="w-6 h-6 text-muted-foreground mb-2" />
                  <span className="text-xs text-muted-foreground font-medium">Add Image</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Video Section - Only show if onVideoChange is provided */}
      {onVideoChange && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-muted-foreground">Product Video</label>
            <span className="text-xs text-muted-foreground">Max 1 Video</span>
          </div>

          {video ? (
            <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-black group">
              <video 
                src={video} 
                controls 
                className="w-full h-full object-contain"
              />
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button 
                  type="button" 
                  variant="destructive" 
                  size="icon" 
                  onClick={() => onVideoChange?.(null)}
                  disabled={disabled}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="relative w-full h-32 rounded-lg border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex flex-col items-center justify-center cursor-pointer">
              <Input 
                type="file" 
                accept="video/*" 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                onChange={handleVideoInput}
                disabled={disabled || isUploadingVideo}
              />
              {isUploadingVideo ? (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-sm">Uploading video...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1 text-muted-foreground">
                  <Video className="w-6 h-6" />
                  <span className="text-sm font-medium">Upload Video</span>
                  <span className="text-xs text-muted-foreground/70">MP4, WebM up to 50MB</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
