'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, X, Image as ImageIcon } from "lucide-react";
import { toast } from 'sonner';
import { MediaUpload } from '@/components/ui/media-upload';
import { cn } from '@/lib/utils';

// Default variant options for interior products
const DEFAULT_SIZE_OPTIONS = ['120 x 60 cm', '120 x 120 cm', '240 x 120 cm'];
const DEFAULT_MODEL_OPTIONS = ['Matte', 'Glossy', 'Textured'];

interface VariantOption {
  name: string;
  priceAdjustment: string;
  poDays?: string;
  image?: string;
}

export default function AddProductPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'plywood',
    basePrice: '',
    thickness: '',
    images: [] as string[],
    video: null as string | null,
  });

  // Variant state for interior products
  const [sizeVariants, setSizeVariants] = useState<VariantOption[]>([
    { name: '120 x 60 cm', priceAdjustment: '0', poDays: '2' },
    { name: '120 x 120 cm', priceAdjustment: '150000', poDays: '3' },
    { name: '240 x 120 cm', priceAdjustment: '350000', poDays: '5' },
  ]);

  const [modelVariants, setModelVariants] = useState<VariantOption[]>([
    { name: 'Matte', priceAdjustment: '0', image: '' },
    { name: 'Glossy', priceAdjustment: '50000', image: '' },
    { name: 'Textured', priceAdjustment: '75000', image: '' },
  ]);

  const addSizeVariant = () => {
    setSizeVariants([...sizeVariants, { name: '', priceAdjustment: '0', poDays: '3' }]);
  };

  const removeSizeVariant = (index: number) => {
    setSizeVariants(sizeVariants.filter((_, i) => i !== index));
  };

  const updateSizeVariant = (index: number, field: keyof VariantOption, value: string) => {
    const updated = [...sizeVariants];
    updated[index] = { ...updated[index], [field]: value };
    setSizeVariants(updated);
  };

  const addModelVariant = () => {
    setModelVariants([...modelVariants, { name: '', priceAdjustment: '0', image: '' }]);
  };

  const removeModelVariant = (index: number) => {
    setModelVariants(modelVariants.filter((_, i) => i !== index));
  };

  const updateModelVariant = (index: number, field: keyof VariantOption, value: string) => {
    const updated = [...modelVariants];
    updated[index] = { ...updated[index], [field]: value };
    setModelVariants(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!formData.name || !formData.basePrice || formData.images.length === 0) {
        toast.error("Please fill in required fields and at least one image");
        setLoading(false);
        return;
      }

      // Convert to API format
      const payload = {
        name: formData.name,
        category: formData.category,
        description: formData.description,
        basePrice: parseFloat(formData.basePrice),
        thickness: formData.thickness,
        images: formData.images,
        video: formData.video,
        // Include variants for interior products
        ...(formData.category === 'interior' && {
          sizeVariants: sizeVariants.filter(v => v.name).map(v => ({
            name: v.name,
            priceAdjustment: parseFloat(v.priceAdjustment) || 0,
            poDays: parseInt(v.poDays || '3') || 3,
          })),
          modelVariants: modelVariants.filter(v => v.name).map(v => ({
            name: v.name,
            priceAdjustment: parseFloat(v.priceAdjustment) || 0,
            image: v.image || null,
          })),
        }),
      };

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Failed to create product');

      toast.success('Product created successfully');
      router.push('/admin/products');
      router.refresh();
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-heading">Add New Product</h1>
        <p className="text-muted-foreground">Create a new item in your inventory.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800">
        
        <div className="space-y-2">
          <Label>Product Name</Label>
          <Input 
            placeholder="e.g. Marine Grade Plywood" 
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select 
              value={formData.category} 
              onValueChange={(val) => setFormData({...formData, category: val})}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="plywood">Plywood</SelectItem>
                <SelectItem value="interior">Interior / HPL</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label>Base Price (IDR)</Label>
            <Input 
              type="number" 
              placeholder="0"
              value={formData.basePrice}
              onChange={(e) => setFormData({...formData, basePrice: e.target.value})}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
             <Label>Thickness / Spec</Label>
             <Input 
               placeholder="e.g. 18mm" 
               value={formData.thickness}
               onChange={(e) => setFormData({...formData, thickness: e.target.value})}
             />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea 
            placeholder="Product details..." 
            className="min-h-[100px]"
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
          />
        </div>

        <div className="space-y-4">
          <Label>Media</Label>
          <MediaUpload 
            images={formData.images}
            video={formData.video}
            onImagesChange={(urls) => setFormData({...formData, images: urls})}
            onVideoChange={(url) => setFormData({...formData, video: url})}
            maxImages={4}
            aspectRatio={formData.category === 'plywood' ? 'square' : 'auto'}
          />
        </div>

        {/* Interior-specific variant options */}
        {formData.category === 'interior' && (
          <div className="space-y-6 pt-4 border-t border-zinc-200 dark:border-zinc-700">
            <h3 className="text-lg font-bold">Variant Options</h3>
            
            {/* Size Variants */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base">Size Variants</Label>
                <Button type="button" variant="outline" size="sm" onClick={addSizeVariant}>
                  <Plus className="w-4 h-4 mr-1" /> Add Size
                </Button>
              </div>
              
              <div className="space-y-2">
                {sizeVariants.map((variant, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input 
                      placeholder="Size name (e.g. 120 x 60 cm)"
                      value={variant.name}
                      onChange={(e) => updateSizeVariant(index, 'name', e.target.value)}
                      className="flex-1"
                    />
                    <Input 
                      type="number"
                      placeholder="Price +/-"
                      value={variant.priceAdjustment}
                      onChange={(e) => updateSizeVariant(index, 'priceAdjustment', e.target.value)}
                      className="w-28"
                    />
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground">PO</span>
                      <Input 
                        type="number"
                        placeholder="Days"
                        value={variant.poDays || ''}
                        onChange={(e) => updateSizeVariant(index, 'poDays', e.target.value)}
                        className="w-16"
                        min="1"
                      />
                      <span className="text-xs text-muted-foreground">days</span>
                    </div>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon"
                      onClick={() => removeSizeVariant(index)}
                      className="text-red-500 hover:text-red-600"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Model Variants with Image */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base">Model Variants (with Image)</Label>
                <Button type="button" variant="outline" size="sm" onClick={addModelVariant}>
                  <Plus className="w-4 h-4 mr-1" /> Add Model
                </Button>
              </div>
              
              <div className="space-y-3">
                {modelVariants.map((variant, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800/50">
                    {/* Image placeholder/upload */}
                    <div className="w-16 h-16 rounded-lg bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center shrink-0 overflow-hidden">
                      {variant.image ? (
                        <img src={variant.image} alt={variant.name} className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-zinc-400" />
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <Input 
                        placeholder="Model name (e.g. Matte, Glossy)"
                        value={variant.name}
                        onChange={(e) => updateModelVariant(index, 'name', e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Input 
                          type="number"
                          placeholder="Price adjustment"
                          value={variant.priceAdjustment}
                          onChange={(e) => updateModelVariant(index, 'priceAdjustment', e.target.value)}
                          className="w-40"
                        />
                        <Input 
                          placeholder="Image URL (optional)"
                          value={variant.image || ''}
                          onChange={(e) => updateModelVariant(index, 'image', e.target.value)}
                          className="flex-1"
                        />
                      </div>
                    </div>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon"
                      onClick={() => removeModelVariant(index)}
                      className="text-red-500 hover:text-red-600"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-4 pt-4">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" className="bg-gold hover:bg-gold/90 text-white" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Create Product
          </Button>
        </div>

      </form>
    </div>
  );
}
