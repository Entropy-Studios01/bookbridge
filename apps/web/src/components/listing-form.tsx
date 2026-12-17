'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImagePlus, Sparkles, Trash2 } from 'lucide-react';
import { ErrorBanner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi, resolveMediaUrl } from '@/lib/api-client';
import type {
  BookCondition,
  Listing,
  ListingImage,
  ListingStatus,
  ListingType,
  MetadataSuggestionResult,
} from '@/lib/types';

export function ListingForm({
  initialListing,
  defaultType = 'SALE',
}: {
  initialListing?: Listing;
  defaultType?: ListingType;
}) {
  const router = useRouter();
  const isEdit = Boolean(initialListing);

  const [listingType, setListingType] = useState<ListingType>(
    initialListing?.listingType ?? defaultType,
  );
  const [title, setTitle] = useState(initialListing?.title ?? '');
  const [author, setAuthor] = useState(initialListing?.author ?? '');
  const [publisher, setPublisher] = useState(initialListing?.publisher ?? '');
  const [isbn, setIsbn] = useState(initialListing?.isbn ?? '');
  const [edition, setEdition] = useState(initialListing?.edition ?? '');
  const [language, setLanguage] = useState(initialListing?.language ?? 'English');
  const [subject, setSubject] = useState(initialListing?.subject ?? '');
  const [courseOrExam, setCourseOrExam] = useState(initialListing?.courseOrExam ?? '');
  const [description, setDescription] = useState(initialListing?.description ?? '');
  const [condition, setCondition] = useState<BookCondition>(
    initialListing?.condition ?? 'VERY_GOOD',
  );
  const [priceInr, setPriceInr] = useState(
    initialListing?.priceInr !== null && initialListing?.priceInr !== undefined
      ? String(initialListing.priceInr)
      : '',
  );
  const [negotiable, setNegotiable] = useState(initialListing?.negotiable ?? false);
  const [quantity, setQuantity] = useState(String(initialListing?.quantity ?? 1));
  const [city, setCity] = useState(initialListing?.city ?? '');
  const [stateName, setStateName] = useState(initialListing?.state ?? '');
  const [pickupAvailable, setPickupAvailable] = useState(initialListing?.pickupAvailable ?? true);
  const [shippingAvailable, setShippingAvailable] = useState(
    initialListing?.shippingAvailable ?? false,
  );
  const [wantedExchangeNotes, setWantedExchangeNotes] = useState(
    initialListing?.wantedExchangeNotes ?? '',
  );
  const [status, setStatus] = useState<ListingStatus>(initialListing?.status ?? 'AVAILABLE');

  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<ListingImage[]>(
    initialListing?.images ?? [],
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [lookingUpIsbn, setLookingUpIsbn] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestion, setSuggestion] = useState<MetadataSuggestionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleIsbnLookup = async () => {
    if (!isbn.trim()) return;
    setLookingUpIsbn(true);
    setError(null);
    setSuccess(null);
    try {
      const result = await bookbridgeApi.lookupBookByIsbn(isbn.trim());
      if (result.source === 'NOT_FOUND') {
        setSuccess(
          'ISBN checksum is valid, but no public metadata match was found. Enter details manually.',
        );
        return;
      }
      if (result.title && !title.trim()) setTitle(result.title);
      if (result.author && !author.trim()) setAuthor(result.author);
      if (result.publisher && !publisher.trim()) setPublisher(result.publisher);
      if (result.edition && !edition.trim()) setEdition(result.edition);
      if (result.subject && !subject.trim()) setSubject(result.subject);
      if (result.language && language === 'English') setLanguage(result.language);
      setSuccess(
        `Metadata pre-filled from ${result.source === 'LOCAL_CATALOG' ? 'BookBridge Catalog' : 'Open Library'}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ISBN lookup failed');
    } finally {
      setLookingUpIsbn(false);
    }
  };

  const handleSuggestMetadata = async () => {
    if (title.trim().length < 2) {
      setError('Enter at least 2 characters in Book Title to generate suggestions.');
      return;
    }
    setSuggesting(true);
    setError(null);
    try {
      const res = await bookbridgeApi.suggestListingMetadata({
        title: title.trim(),
        author: author.trim() || undefined,
        condition,
        isbn: isbn.trim() || undefined,
      });
      setSuggestion(res);
      if (res.suggestedSubject && !subject.trim()) setSubject(res.suggestedSubject);
      if (res.suggestedCourseOrExam && !courseOrExam.trim()) {
        setCourseOrExam(res.suggestedCourseOrExam);
      }
      if (
        listingType === 'SALE' &&
        !priceInr.trim() &&
        res.suggestedPriceRangeInr?.median
      ) {
        setPriceInr(String(res.suggestedPriceRangeInr.median));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch smart suggestions');
    } finally {
      setSuggesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload: Record<string, unknown> = {
        title,
        author,
        publisher: publisher.trim() || undefined,
        edition: edition.trim() || undefined,
        language: language.trim() || 'English',
        subject,
        courseOrExam: courseOrExam.trim() || undefined,
        description,
        condition,
        quantity: Number(quantity) || 1,
        city,
        state: stateName,
        pickupAvailable,
        shippingAvailable,
      };

      if (listingType === 'SALE') {
        payload.priceInr = Number(priceInr);
        payload.negotiable = negotiable;
      } else {
        payload.priceInr = null;
        payload.negotiable = false;
      }

      if (listingType === 'EXCHANGE') {
        payload.wantedExchangeNotes = wantedExchangeNotes.trim() || undefined;
      }

      if (isEdit && initialListing) {
        payload.status = status;
        const updated = await bookbridgeApi.updateListing(initialListing.id, payload);
        setSuccess('Listing updated successfully.');
        setExistingImages(updated.images);
      } else {
        payload.listingType = listingType;
        if (isbn.trim()) payload.isbn = isbn.trim();
        const created = await bookbridgeApi.createListing(payload);

        for (const file of pendingFiles) {
          await bookbridgeApi.uploadListingImage(created.id, file);
        }

        router.push(`/books/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save listing');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadNewImage = async (file: File) => {
    if (!initialListing) return;
    setUploading(true);
    setError(null);
    try {
      const img = await bookbridgeApi.uploadListingImage(initialListing.id, file);
      setExistingImages((prev) => [...prev, img]);
      setSuccess('Image uploaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async (imageId: string) => {
    if (!initialListing) return;
    setError(null);
    try {
      await bookbridgeApi.removeListingImage(initialListing.id, imageId);
      setExistingImages((prev) => prev.filter((img) => img.id !== imageId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove image');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bookbridge-card space-y-6 p-6 sm:p-8">
      {error ? <ErrorBanner message={error} /> : null}
      {success ? <SuccessBanner message={success} /> : null}

      {!isEdit ? (
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-ink-500">
            Listing Mode
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                { value: 'SALE', label: 'Sell Book', hint: 'Set a price in ₹' },
                { value: 'DONATION', label: 'Donate Free', hint: 'Give to learners' },
                { value: 'EXCHANGE', label: 'Exchange', hint: 'Swap with readers' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setListingType(opt.value)}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  listingType === opt.value
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-paper-300 bg-white text-ink-700 hover:bg-paper-50'
                }`}
              >
                <div className="text-sm font-semibold">{opt.label}</div>
                <div className="text-xs text-ink-500">{opt.hint}</div>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className="block text-xs font-medium text-ink-700">Book Title *</label>
            <button
              type="button"
              onClick={() => void handleSuggestMetadata()}
              disabled={suggesting}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {suggesting ? 'Analyzing...' : 'Smart Fill Subject & Price'}
            </button>
          </div>
          <input
            type="text"
            required
            minLength={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Concepts of Physics Vol 1 & 2"
            className="bookbridge-input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">Author *</label>
          <input
            type="text"
            required
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="e.g. H.C. Verma"
            className="bookbridge-input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">Subject / Category *</label>
          <input
            type="text"
            required
            minLength={2}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Physics, Computer Science"
            className="bookbridge-input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">Publisher</label>
          <input
            type="text"
            value={publisher}
            onChange={(e) => setPublisher(e.target.value)}
            className="bookbridge-input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">Edition</label>
          <input
            type="text"
            value={edition}
            onChange={(e) => setEdition(e.target.value)}
            placeholder="e.g. 4th Edition / 2023"
            className="bookbridge-input"
          />
        </div>

        {!isEdit ? (
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">
              ISBN-10 or ISBN-13 (optional)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="e.g. 9788177091878"
                className="bookbridge-input"
              />
              <button
                type="button"
                onClick={() => void handleIsbnLookup()}
                disabled={lookingUpIsbn || !isbn.trim()}
                className="bookbridge-btn-secondary shrink-0 px-3 py-2 text-xs"
              >
                {lookingUpIsbn ? 'Lookup...' : 'Lookup'}
              </button>
            </div>
          </div>
        ) : null}

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">Course / Exam</label>
          <input
            type="text"
            value={courseOrExam}
            onChange={(e) => setCourseOrExam(e.target.value)}
            placeholder="e.g. JEE, UPSC, B.Tech"
            className="bookbridge-input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">Language</label>
          <input
            type="text"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bookbridge-input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">Condition *</label>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as BookCondition)}
            className="bookbridge-input"
          >
            <option value="LIKE_NEW">Like New</option>
            <option value="VERY_GOOD">Very Good</option>
            <option value="GOOD">Good</option>
            <option value="ACCEPTABLE">Acceptable</option>
          </select>
        </div>

        {listingType === 'SALE' ? (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">Price (₹ INR) *</label>
              <input
                type="number"
                required
                min={0}
                value={priceInr}
                onChange={(e) => setPriceInr(e.target.value)}
                placeholder="e.g. 350"
                className="bookbridge-input"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-ink-700">
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={(e) => setNegotiable(e.target.checked)}
                  className="h-4 w-4 rounded border-paper-300 text-brand-600"
                />
                Price is negotiable
              </label>
            </div>
          </>
        ) : null}

        {listingType === 'EXCHANGE' ? (
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-ink-700">
              Books / Subjects Wanted in Return
            </label>
            <textarea
              rows={2}
              value={wantedExchangeNotes}
              onChange={(e) => setWantedExchangeNotes(e.target.value)}
              placeholder="e.g. Looking for Organic Chemistry by Morrison & Boyd or GATE CS books"
              className="bookbridge-input"
            />
          </div>
        ) : null}

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-ink-700">
            Description &amp; Condition Notes *
          </label>
          <textarea
            rows={4}
            required
            minLength={10}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe cover wear, page highlights, missing supplements, etc."
            className="bookbridge-input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">City *</label>
          <input
            type="text"
            required
            minLength={2}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Pune"
            className="bookbridge-input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">State *</label>
          <input
            type="text"
            required
            minLength={2}
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            placeholder="e.g. Maharashtra"
            className="bookbridge-input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">Quantity</label>
          <input
            type="number"
            min={1}
            max={500}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="bookbridge-input"
          />
        </div>

        {isEdit ? (
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">Listing Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ListingStatus)}
              className="bookbridge-input"
            >
              <option value="AVAILABLE">Available</option>
              <option value="RESERVED">Reserved</option>
              <option value="COMPLETED">Completed / Sold</option>
            </select>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-6 sm:col-span-2">
          <label className="inline-flex items-center gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={pickupAvailable}
              onChange={(e) => setPickupAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-paper-300 text-brand-600"
            />
            Local pickup available
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={shippingAvailable}
              onChange={(e) => setShippingAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-paper-300 text-brand-600"
            />
            Shipping available
          </label>
        </div>
      </div>

      {/* Photos section */}
      <div className="border-t border-paper-200 pt-6">
        <h3 className="text-sm font-semibold text-ink-900">Book Photos (JPEG, PNG, WebP · max 5MB)</h3>
        {isEdit ? (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {existingImages.map((img) => {
                const url = resolveMediaUrl(img.imageUrl);
                return (
                  <div key={img.id} className="relative overflow-hidden rounded-lg border border-paper-200">
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={url} alt="" className="h-28 w-full object-cover" />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void handleRemoveImage(img.id)}
                      className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-red-700 shadow hover:bg-white"
                      aria-label="Remove image"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
            <label className="bookbridge-btn-secondary inline-flex cursor-pointer">
              <ImagePlus className="h-4 w-4 text-brand-600" />
              <span>{uploading ? 'Uploading...' : 'Add Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadNewImage(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        ) : (
          <div className="mt-3">
            <label className="bookbridge-btn-secondary inline-flex cursor-pointer">
              <ImagePlus className="h-4 w-4 text-brand-600" />
              <span>Select up to 6 photos ({pendingFiles.length} selected)</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, 6);
                  setPendingFiles(files);
                }}
              />
            </label>
          </div>
        )}
      </div>

      {suggestion ? (
        <div className="rounded-xl border border-brand-600/20 bg-brand-50/70 p-4 text-xs text-ink-800">
          <div className="font-semibold text-brand-700">Listing Assistant &amp; Condition Checklist</div>
          {suggestion.suggestedPriceRangeInr ? (
            <p className="mt-1">
              Comparable live listings ({suggestion.suggestedPriceRangeInr.sampleSize} found):{' '}
              <strong>
                ₹{suggestion.suggestedPriceRangeInr.min} – ₹{suggestion.suggestedPriceRangeInr.max}
              </strong>{' '}
              (median ₹{suggestion.suggestedPriceRangeInr.median})
            </p>
          ) : (
            <p className="mt-1 text-ink-600">
              No comparable priced listings found yet — enter a fair price based on condition.
            </p>
          )}
          <ul className="mt-2 list-disc space-y-1 pl-4 text-ink-700">
            {suggestion.conditionChecklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex justify-end gap-3 border-t border-paper-200 pt-5">
        <button type="submit" disabled={saving} className="bookbridge-btn-primary px-6">
          {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Listing'}
        </button>
      </div>
    </form>
  );
}
