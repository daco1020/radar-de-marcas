import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** True when the signed-in user is listed in public.admins (checked by the es_admin RPC). */
export function useEsAdmin() {
  return useQuery({
    queryKey: ["es-admin"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("es_admin" as never);
      if (error) return false;
      return data === true;
    },
  });
}
