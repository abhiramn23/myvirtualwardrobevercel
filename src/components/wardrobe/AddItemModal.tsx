'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Link as LinkIcon, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { CATEGORIES, ItemCategory, ItemStatus, Item } from '@/lib/types';
import { calculateSimilarity, cn } from '@/lib/utils';

interface AddItemModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (item: Omit<Item, 'id' | 'user_id' | 'created_at' | 'wear_count'>) => Promise<unknown>;
    onUploadImage: (file: File) => Promise<string | null>;
    existingItems: Item[];
}

export function AddItemModal({ isOpen, onClose, onAdd, onUploadImage, existingItems }: AddItemModalProps) {
    const [title, setTitle] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [price, setPrice] = useState('');
    const [brand, setBrand] = useState('');
    const [category, setCategory] = useState<ItemCategory>('shirts');
    const [status, setStatus] = useState<ItemStatus>('wishlist');
    const [productLink, setProductLink] = useState('');
    const [purchaseDate, setPurchaseDate] = useState('');
    const [loading, setLoading] = useState(false);
    const [imageMode, setImageMode] = useState<'url' | 'upload'>('url');
    const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const resetForm = () => {
        setTitle('');
        setImageUrl('');
        setImageFile(null);
        setImagePreview(null);
        setPrice('');
        setBrand('');
        setCategory('shirts');
        setStatus('wishlist');
        setProductLink('');
        setPurchaseDate('');
        setImageMode('url');
        setDuplicateWarning(null);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => setImagePreview(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const checkDuplicates = (val: string, b: string, c: ItemCategory) => {
        if (val.length < 3) return;

        const similar = existingItems.find(item => {
            const score = calculateSimilarity(
                { title: val, brand: b, category: c },
                { title: item.title, brand: item.brand, category: item.category }
            );
            return score > 0.6;
        });

        if (similar) {
            setDuplicateWarning(`You might already have a similar item: "${similar.title}"`);
        } else {
            setDuplicateWarning(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        let finalImageUrl: string | null = null;

        if (imageMode === 'upload' && imageFile) {
            finalImageUrl = await onUploadImage(imageFile);
        } else if (imageMode === 'url' && imageUrl) {
            finalImageUrl = imageUrl;
        }

        await onAdd({
            title,
            image_url: finalImageUrl,
            price: parseFloat(price) || 0,
            brand: brand || null,
            category,
            status,
            product_link: productLink || null,
            purchase_date: purchaseDate || null,
            rating: null,
            regret: false,
            review_text: null,
            target_cp_wear: null,
        });

        resetForm();
        setLoading(false);
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                    />

                    {/* Modal */}
                    <motion.div
                        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-card rounded-2xl border border-border shadow-xl"
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ duration: 0.2 }}
                    >
                        {/* Header */}
                        <div className="sticky top-0 flex items-center justify-between p-5 border-b border-border bg-card rounded-t-2xl z-10">
                            <h2 className="text-lg font-semibold">Add New Item</h2>
                            <button
                                onClick={onClose}
                                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="p-5 space-y-5">
                            {/* Title */}
                            <div>
                                <label className="block text-sm font-medium mb-2">Title *</label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => {
                                        setTitle(e.target.value);
                                        checkDuplicates(e.target.value, brand, category);
                                    }}
                                    placeholder="e.g., Classic White Oxford Shirt"
                                    required
                                    className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                                />
                                {duplicateWarning && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="mt-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2"
                                    >
                                        <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                                        <p className="text-[11px] text-amber-600 font-medium">
                                            {duplicateWarning}
                                        </p>
                                    </motion.div>
                                )}
                            </div>

                            {/* Image */}
                            <div>
                                <label className="block text-sm font-medium mb-2">Image</label>
                                <div className="flex items-center gap-2 mb-3">
                                    <button
                                        type="button"
                                        onClick={() => setImageMode('url')}
                                        className={cn(
                                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                                            imageMode === 'url' ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                                        )}
                                    >
                                        <LinkIcon className="w-3 h-3" /> URL
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setImageMode('upload')}
                                        className={cn(
                                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                                            imageMode === 'upload' ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                                        )}
                                    >
                                        <Upload className="w-3 h-3" /> Upload
                                    </button>
                                </div>

                                {imageMode === 'url' ? (
                                    <input
                                        type="url"
                                        value={imageUrl}
                                        onChange={(e) => setImageUrl(e.target.value)}
                                        placeholder="https://example.com/image.jpg"
                                        className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                                    />
                                ) : (
                                    <div>
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleFileChange}
                                            accept="image/*"
                                            className="hidden"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="w-full flex items-center justify-center gap-2 py-8 rounded-xl border-2 border-dashed border-border bg-background hover:bg-secondary text-sm text-muted-foreground transition-colors"
                                        >
                                            {imagePreview ? (
                                                <img src={imagePreview} alt="Preview" className="h-20 w-20 object-cover rounded-lg" />
                                            ) : (
                                                <>
                                                    <ImageIcon className="w-5 h-5" />
                                                    Click to upload image
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Price + Brand row */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-2">Price *</label>
                                    <input
                                        type="number"
                                        value={price}
                                        onChange={(e) => setPrice(e.target.value)}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2">Brand</label>
                                    <input
                                        type="text"
                                        value={brand}
                                        onChange={(e) => {
                                            setBrand(e.target.value);
                                            checkDuplicates(title, e.target.value, category);
                                        }}
                                        placeholder="e.g., Zara"
                                        className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                                    />
                                </div>
                            </div>

                            {/* Category + Status row */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium mb-2">Category *</label>
                                    <select
                                        value={category}
                                        onChange={(e) => {
                                            setCategory(e.target.value as ItemCategory);
                                            checkDuplicates(title, brand, e.target.value as ItemCategory);
                                        }}
                                        className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                                    >
                                        {CATEGORIES.map((cat) => (
                                            <option key={cat.value} value={cat.value}>
                                                {cat.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-2">Status *</label>
                                    <select
                                        value={status}
                                        onChange={(e) => setStatus(e.target.value as ItemStatus)}
                                        className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                                    >
                                        <option value="wishlist">Wishlist</option>
                                        <option value="owned">Owned</option>
                                    </select>
                                </div>
                            </div>

                            {/* Product Link */}
                            <div>
                                <label className="block text-sm font-medium mb-2">Product Link</label>
                                <input
                                    type="url"
                                    value={productLink}
                                    onChange={(e) => setProductLink(e.target.value)}
                                    placeholder="https://store.com/product"
                                    className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                                />
                            </div>

                            {/* Purchase Date (only for owned) */}
                            {status === 'owned' && (
                                <div>
                                    <label className="block text-sm font-medium mb-2">Purchase Date</label>
                                    <input
                                        type="date"
                                        value={purchaseDate}
                                        onChange={(e) => setPurchaseDate(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                                    />
                                </div>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 px-4 bg-primary text-primary-foreground text-sm font-medium rounded-xl hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? (
                                    <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mx-auto" />
                                ) : (
                                    'Add Item'
                                )}
                            </button>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
