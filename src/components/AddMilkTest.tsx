import React, { useState } from "react";
import { StoryButton, ArrowRight } from "@/components/story/primitives";
import { ShopSelect } from "./milk-test/ShopSelect";
import { CountrySelect } from "./milk-test/CountrySelect";
import { RatingSelect } from "./milk-test/RatingSelect";
import { ProductInformation } from "./milk-test/ProductInformation";
import { DrinkPreference } from "./milk-test/DrinkPreference";
import { PriceInput } from "./milk-test/PriceInput";
import { ResponsiveNotesArea } from "./milk-test/ResponsiveNotesArea";
import { useMilkTestForm } from "@/hooks/useMilkTestForm";
import { useLocation } from "react-router-dom";
import { ChevronDown, Trash2 } from "lucide-react";
import { useUserProfile } from "@/hooks/useUserProfile";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const AddMilkTest = () => {
  const location = useLocation();
  const editTest = location.state?.editTest;
  const isEditMode = !!editTest;
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  const {
    formState,
    formSetters,
    handleSubmit,
    handleDelete
  } = useMilkTestForm(editTest);
  const isFormValid = formState.productId && formState.rating > 0 && formState.country && formState.country.trim() !== '';

  // Three critics in a row read the greyed-out submit button as broken rather
  // than as "not filled in yet". It is behaving correctly; what was missing is
  // any statement of what it is still waiting for.
  const missing = [
    !formState.productId && "pick a product",
    !(formState.rating > 0) && "give it a score",
    !(formState.country && formState.country.trim() !== "") && "say where you bought it",
  ].filter(Boolean) as string[];

  // On a phone, everything after the score is folded behind one line, so a
  // returning member — whose country is filled in from their profile — sees
  // product, score and the button on one screen. Left to itself the fold is
  // open only when it has to be: when editing, or when the profile has arrived
  // and brought no country, since country is required and lives inside it.
  // `null` means the reader has not touched it yet. From `md` up there is no
  // fold at all.
  const { profile } = useUserProfile();
  const hasCountry = !!(formState.country && formState.country.trim() !== "");
  const [detailChoice, setDetailChoice] = useState<boolean | null>(null);
  const detailOpen = detailChoice ?? (isEditMode || (profile !== undefined && !hasCountry));

  return (
    // No outer container. The page background is the ground, exactly as it is
    // on every other screen — this form used to sit in a white card whose
    // sections were themselves cream panels, a card inside a card inside the
    // page, which appears nowhere else in the product.
    <>
      <form onSubmit={e => {
          e.preventDefault();
          if (isFormValid) {
            handleSubmit(e);
          }
        }} className="space-y-4 md:space-y-8">
          {/* Phone spacing is deliberately tight: the form is filled in standing
              in a shop, and every pixel of air between sections is scrolling
              between the carton and the button. Desktop keeps the roomy rhythm. */}
          {/* Product Section */}
          <div className="space-y-2 md:space-y-4">
            {/* On a phone the first two sections carry no visible heading and no
                card: a search box that says "Search for product..." and a score
                control do not need a title and a frame each. The owner's word
                for the framed version was "bulky". Headings stay for screen
                readers, and from `md` up nothing changes. */}
            <div className="relative flex items-center gap-3 max-md:sr-only">
              <h2 className="story-serif whitespace-nowrap text-[1.15rem] font-bold text-story-ink">Product</h2>
              <div className="h-px flex-1 bg-story-ink/9"></div>
            </div>
            <div className="story-hairline rounded-2xl bg-white p-0 max-md:bg-transparent max-md:shadow-none md:p-5">
              <ProductInformation 
                brandId={formState.brandId} 
                setBrandId={formSetters.setBrandId} 
                productId={formState.productId} 
                setProductId={formSetters.setProductId} 
              />
            </div>
          </div>

          {/* Rating Section */}
          <div className="space-y-2 md:space-y-4">
            <div className="relative flex items-center gap-3 max-md:sr-only">
              <h2 className="story-serif whitespace-nowrap text-[1.15rem] font-bold text-story-ink">Rating</h2>
              <div className="h-px flex-1 bg-story-ink/9"></div>
            </div>
            <div className="story-hairline rounded-2xl bg-white p-0 max-md:bg-transparent max-md:shadow-none md:p-5">
              <RatingSelect rating={formState.rating} setRating={formSetters.setRating} />
              <div className="mt-3 sm:mt-4">
                <ResponsiveNotesArea 
                  notes={formState.notes} 
                  setNotes={formSetters.setNotes} 
                  picture={formState.picture} 
                  picturePreview={formState.picturePreview} 
                  setPicture={formSetters.setPicture} 
                  setPicturePreview={formSetters.setPicturePreview} 
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDetailChoice(!detailOpen)}
            aria-expanded={detailOpen}
            aria-controls="rate-more-detail"
            className="flex min-h-11 w-full items-center gap-2 border-t border-story-ink/9 pt-1 text-left md:hidden"
          >
            <span className="min-w-0 flex-1 truncate text-[0.8125rem]">
              <span className="font-bold text-story-ink">More detail</span>
              <span className={hasCountry ? "text-story-muted" : "font-bold text-story-amber-dark"}>
                {hasCountry ? " · price, shop, how you drank it" : " · still needs your country"}
              </span>
            </span>
            <ChevronDown className={cn("h-5 w-5 shrink-0 text-story-muted transition-transform", detailOpen && "rotate-180")} aria-hidden />
          </button>

          {/* Kept mounted while closed, so a shop typed before folding it away
              is still there. Any touch inside pins it open: without that, the
              fold that opened because the country was missing would snap shut
              the moment the reader supplied one. */}
          <div
            id="rate-more-detail"
            onClickCapture={() => { if (detailChoice === null) setDetailChoice(true); }}
            className={cn("space-y-4 md:block md:space-y-8", !detailOpen && "hidden")}
          >
          {/* Price Section */}
          <div className="space-y-2 md:space-y-4">
            <div className="relative flex items-center gap-3">
              <h2 className="story-serif whitespace-nowrap text-[1.15rem] font-bold text-story-ink">Price-to-Quality Ratio</h2>
              <div className="h-px flex-1 bg-story-ink/9"></div>
            </div>
            <div className="story-hairline rounded-2xl bg-white p-0 max-md:bg-transparent max-md:shadow-none md:p-5">
              <PriceInput 
                price={formState.price} 
                setPrice={formSetters.setPrice} 
                hasChanged={formState.priceHasChanged} 
                setHasChanged={formSetters.setPriceHasChanged} 
              />
            </div>
          </div>

          {/* Location Section */}
          <div className="space-y-2 md:space-y-4">
            <div className="relative flex items-center gap-3">
              <h2 className="story-serif whitespace-nowrap text-[1.15rem] font-bold text-story-ink">Buying Location</h2>
              <div className="h-px flex-1 bg-story-ink/9"></div>
            </div>
            <div className="story-hairline space-y-3 rounded-2xl bg-white p-0 max-md:bg-transparent max-md:shadow-none md:p-5">
              <div>
                <label className="mb-1.5 block text-[0.8125rem] font-bold text-story-ink-2">
                  Country <span className="text-story-amber-dark">*</span>
                </label>
                <CountrySelect 
                  country={formState.country} 
                  setCountry={formSetters.setCountry} 
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[0.8125rem] font-bold text-story-ink-2">
                  Shop (optional)
                </label>
                <ShopSelect 
                  shop={formState.shop} 
                  setShop={formSetters.setShop}
                  selectedCountry={formState.country}
                />
              </div>
            </div>
          </div>

          {/* Drinking Style Section */}
          <div className="space-y-2 md:space-y-4">
            <div className="relative flex items-center gap-3">
              <h2 className="story-serif whitespace-nowrap text-[1.15rem] font-bold text-story-ink">Drinking Style</h2>
              <div className="h-px flex-1 bg-story-ink/9"></div>
            </div>
            <div className="story-hairline rounded-2xl bg-white p-0 max-md:bg-transparent max-md:shadow-none md:p-5">
              <DrinkPreference 
                preference={formState.drinkPreference} 
                setPreference={formSetters.setDrinkPreference} 
              />
            </div>
          </div>
          </div>

          {/* Below `lg` the button is pinned just above the member bar, so with
              the fold open it is still one tap away rather than a scroll away.
              The offset is the bar's own height, safe area included. Pinned
              with `fixed`, not `sticky`: html and body both clip overflow-x,
              which makes body a scroll container that never scrolls, and a
              sticky child of it never sticks. */}
          <div className="max-lg:fixed max-lg:inset-x-0 max-lg:m-0 max-lg:bottom-[calc(3.6rem+max(0.4rem,env(safe-area-inset-bottom)))] max-lg:z-30 max-lg:border-t max-lg:border-story-ink/[0.07] max-lg:bg-story-cream/95 max-lg:px-5 max-lg:py-2 max-lg:backdrop-blur-xl sm:max-lg:px-8">
          <div className="mx-auto flex max-w-2xl gap-3">
            {isEditMode && (
              <StoryButton
                type="button"
                size="md"
                tone="outline"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={formState.isDeleting || formState.isSubmitting}
                className="flex-1"
              >
                {formState.isDeleting ? "Deleting..." : (
                  <>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </>
                )}
              </StoryButton>
            )}
            <StoryButton
              type="submit"
              size="md"
              disabled={formState.isSubmitting || formState.isDeleting || !isFormValid}
              className={isEditMode ? "flex-1" : "w-full"}
            >
              {formState.isSubmitting
                ? (isEditMode ? "Updating..." : "Adding...")
                : (isEditMode ? "Save your rating" : "Post my rating")}
              {!formState.isSubmitting && <ArrowRight />}
            </StoryButton>
          </div>
          </div>

          {missing.length > 0 && (
            <p className="text-center text-[0.8125rem] text-story-muted lg:-mt-5">
              Still need to {missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}`}.
            </p>
          )}
          {/* Room for the pinned button, so the last field can scroll clear of it. */}
          <div className="h-16 lg:hidden" aria-hidden />
        </form>

        <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Test Record</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this test? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-error text-white hover:bg-error/90">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
    </>
  );
};
