'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Trash2, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import { MediaUpload } from "@/components/ui/media-upload";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";

interface GalleryImage {
  id: string;
  imageUrl: string;
  description: string | null;
  createdAt: string;
}

export function AdminGalleryContent() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [newImage, setNewImage] = useState<string>("");
  const [description, setDescription] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const router = useRouter();
  const { language } = useLanguageStore();
  const t = translations[language].admin.gallery;

  const fetchImages = async () => {
    try {
      const res = await fetch('/api/gallery?limit=100'); // Fetch mostly all for admin
      const data = await res.json();
      setImages(data.data);
    } catch (error) {
      console.error('Failed to fetch images:', error);
      toast.error("Failed to load images");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImages();
  }, []);

  const handleUpload = async () => {
    if (!newImage) return;

    setIsUploading(true);
    try {
      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: newImage, description }),
      });

      if (!res.ok) throw new Error('Failed to upload');

      toast.success(t.uploadSuccess);
      setNewImage("");
      setDescription("");
      setDialogOpen(false);
      fetchImages();
      router.refresh();
    } catch (error) {
      toast.error(t.uploadError);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t.deleteConfirm)) return;

    try {
      const res = await fetch(`/api/gallery/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to delete');

      toast.success(t.deleteSuccess);
      setImages(images.filter(img => img.id !== id));
      router.refresh();
    } catch (error) {
      toast.error(t.deleteError);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.title}</h1>
          <p className="text-muted-foreground">{t.subtitle}</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gold hover:bg-gold/90 text-white">
              <Plus className="w-4 h-4 mr-2" /> {t.addImage}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t.addNew}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t.imageLabel}</label>
                <MediaUpload
                  images={newImage ? [newImage] : []}
                  onImagesChange={(urls) => setNewImage(urls[0] || "")}
                  maxImages={1}
                  aspectRatio="auto"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t.descLabel}</label>
                <Input 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.descPlaceholder}
                />
              </div>
              <Button 
                onClick={handleUpload} 
                className="w-full bg-gold hover:bg-gold/90 text-white"
                disabled={!newImage || isUploading}
              >
                {isUploading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t.uploadButton}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-gold" />
        </div>
      ) : images.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {images.map((image) => (
            <div key={image.id} className="group relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm">
              <div className="relative aspect-square">
                <Image
                  src={image.imageUrl}
                  alt={image.description || "Gallery Image"}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="p-4 flex items-center justify-between">
                <p className="text-sm font-medium truncate flex-1 pr-2">
                  {image.description || <span className="text-muted-foreground italic">{t.noDesc}</span>}
                </p>
                <Button 
                  variant="destructive" 
                  size="icon" 
                  className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleDelete(image.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
          <ImageIcon className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">{t.noImages}</h3>
          <p className="text-muted-foreground">{t.noImagesDesc}</p>
        </div>
      )}
    </div>
  );
}
