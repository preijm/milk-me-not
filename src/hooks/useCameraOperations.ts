
import { useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { validateFile } from "@/lib/fileValidation";
import { toFullSizeJpeg } from "@/lib/imageCompression";

interface UseCameraOperationsProps {
  setPicture: (file: File | null) => void;
  setPicturePreview: (url: string | null) => void;
  isSamsungBrowser: boolean;
  isMobile: boolean;
}

export const useCameraOperations = ({
  setPicture,
  setPicturePreview,
  isSamsungBrowser,
  isMobile
}: UseCameraOperationsProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [showDesktopCamera, setShowDesktopCamera] = useState(false);
  const { toast } = useToast();

  /**
   * Shrink the photo before it goes anywhere else.
   *
   * Every path into the form funnels through here — the camera and file
   * pickers and the desktop webcam — so this is the one place
   * that can guarantee storage never sees a 3000x4000 original.
   *
   * It used to compress only above 5MB, which no phone photo reaches, so the
   * branch was dead and the feed paid for it: see `imageCompression.ts`.
   *
   * A failure here keeps the original rather than blocking the post. That is
   * the same fallback as before and it is the right one — a slow photo is
   * better than a lost review — but it is now loud, because a silent version
   * of exactly this is what hid the problem for a year.
   */
  const processAndSetFile = async (file: File, previewUrl: string) => {
    try {
      const resized = await toFullSizeJpeg(file, file.name.replace(/\.[^/.]+$/, "") + ".jpg");
      setPicture(resized);
      setPicturePreview(URL.createObjectURL(resized));
      // The caller's preview is a blob URL for the original.
      URL.revokeObjectURL(previewUrl);
    } catch (error) {
      console.error("Could not resize the photo; uploading it at full size:", error);
      toast({
        title: "Photo not resized",
        description: "It will still upload, just more slowly.",
      });
      setPicture(file);
      setPicturePreview(previewUrl);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const validationResult = await validateFile(file);
      
      if (!validationResult.isValid) {
        toast({
          title: "Invalid File",
          description: validationResult.error,
          variant: "destructive",
        });
        e.target.value = '';
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      await processAndSetFile(file, previewUrl);
      e.target.value = '';
    } catch (err) {
      console.error("Error handling selected picture:", err);
      toast({
        title: "File Error",
        description: "Failed to process the selected file",
        variant: "destructive",
      });
    }
  };

  const handleDesktopCameraCapture = async (file: File) => {
    try {
      const validationResult = await validateFile(file);
      
      if (!validationResult.isValid) {
        toast({
          title: "Invalid File",
          description: validationResult.error,
          variant: "destructive",
        });
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      await processAndSetFile(file, previewUrl);
    } catch (err) {
      console.error("Error handling camera capture:", err);
      toast({
        title: "Capture Error",
        description: "Failed to process the captured photo",
        variant: "destructive",
      });
    }
  };

  const handleTakePhoto = async () => {
    // On mobile, rely on file input capture directly from user gesture.
    if (isMobile || isSamsungBrowser) {
      cameraInputRef.current?.click();
      return;
    }

    // Desktop web fallback.
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      setShowDesktopCamera(true);
      return;
    }

    cameraInputRef.current?.click();
  };

  const handleChooseFromGallery = async () => {
    fileInputRef.current?.click();
  };

  return {
    fileInputRef,
    cameraInputRef,
    handleFileChange,
    handleTakePhoto,
    handleChooseFromGallery,
    showDesktopCamera,
    setShowDesktopCamera,
    handleDesktopCameraCapture
  };
};
