
import { useState, useEffect } from "react";
import { useIsMobile } from "@/hooks/use-mobile";

export const useCameraCapabilities = () => {
  const [hasCameraSupport, setHasCameraSupport] = useState(false);
  const [isSamsungBrowser, setIsSamsungBrowser] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    const checkCapabilities = async () => {
      // Check for Samsung browser
      const userAgent = navigator.userAgent.toLowerCase();
      const isSamsung = userAgent.includes('samsung') || userAgent.includes('samsungbrowser');
      setIsSamsungBrowser(isSamsung);

      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          // Check camera permissions and availability on all devices
          const devices = await navigator.mediaDevices.enumerateDevices();
          const hasCamera = devices.some(device => device.kind === 'videoinput');
          setHasCameraSupport(hasCamera);
        } catch (error) {
          console.log('Camera support check failed:', error);
          setHasCameraSupport(false);
        }
      } else {
        setHasCameraSupport(false);
      }
    };

    checkCapabilities();
  }, [isMobile]);

  return {
    hasCameraSupport,
    isSamsungBrowser,
    isMobile
  };
};
