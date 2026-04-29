import { supabase } from "@/integrations/supabase/client";
import type { WeddingSettings, WeddingEvent, Rsvp } from "./wedding-types";

function unwrap<T>({ data, error }: { data: T | null; error: any }): T {
  if (error) throw new Error(error.message);
  return data as T;
}

const normalizeSettings = (s: any): WeddingSettings => ({
  ...s,
  gallery_images: Array.isArray(s.gallery_images) ? s.gallery_images : [],
});

export const api = {
  getSettings: async (): Promise<WeddingSettings> => {
    const res = await supabase.from("wedding_settings").select("*").limit(1).maybeSingle();
    const row = unwrap(res);
    if (!row) throw new Error("Settings not found");
    return normalizeSettings(row);
  },

  listEvents: async (): Promise<WeddingEvent[]> => {
    const res = await supabase.from("events").select("*").order("display_order", { ascending: true });
    return (unwrap(res) as any[]) as WeddingEvent[];
  },

  submitRsvp: async (data: Omit<Rsvp, "id" | "created_at">): Promise<Rsvp> => {
    const res = await supabase.from("rsvps").insert({
      guest_name: data.guest_name,
      side: data.side,
      attending: data.attending,
      guest_count: data.guest_count,
      event_ids: data.event_ids,
    }).select().single();
    return unwrap(res) as Rsvp;
  },

  // admin
  updateSettings: async (id: string, patch: Partial<WeddingSettings>): Promise<WeddingSettings> => {
    const res = await supabase.from("wedding_settings").update(patch as any).eq("id", id).select().single();
    return normalizeSettings(unwrap(res));
  },
  createEvent: async (data: Omit<WeddingEvent, "id">): Promise<WeddingEvent> => {
    const res = await supabase.from("events").insert(data as any).select().single();
    return unwrap(res) as WeddingEvent;
  },
  updateEvent: async (id: string, data: Partial<WeddingEvent>): Promise<WeddingEvent> => {
    const res = await supabase.from("events").update(data as any).eq("id", id).select().single();
    return unwrap(res) as WeddingEvent;
  },
  deleteEvent: async (id: string): Promise<{ ok: true }> => {
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  },
  listRsvps: async (): Promise<Rsvp[]> => {
    const res = await supabase.from("rsvps").select("*").order("created_at", { ascending: false });
    return (unwrap(res) as any[]) as Rsvp[];
  },
};
