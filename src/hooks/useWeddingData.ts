import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { WeddingSettings, WeddingEvent } from "@/lib/wedding-types";

import couplePlaceholder from "@/assets/couple-placeholder.jpg";
import floral1 from "@/assets/floral-1.jpg";
import floral2 from "@/assets/floral-2.jpg";

export function useWeddingData() {
  const [settings, setSettings] = useState<WeddingSettings | null>(null);
  const [events, setEvents] = useState<WeddingEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: s }, { data: e }] = await Promise.all([
        supabase.from("wedding_settings").select("*").limit(1).maybeSingle(),
        supabase.from("events").select("*").order("display_order"),
      ]);
      if (s) {
        setSettings({
          ...s,
          gallery_images: Array.isArray(s.gallery_images) ? (s.gallery_images as string[]) : [],
          cover_image_url: s.cover_image_url || couplePlaceholder,
          couple_photo_url: s.couple_photo_url || couplePlaceholder,
          invitation_image_1: s.invitation_image_1 || floral1,
          invitation_image_2: s.invitation_image_2 || floral2,
        } as WeddingSettings);
      }
      if (e) setEvents(e as WeddingEvent[]);
      setLoading(false);
    })();
  }, []);

  return { settings, events, loading };
}

export const fallbackGallery = [couplePlaceholder, floral1, floral2, couplePlaceholder];
