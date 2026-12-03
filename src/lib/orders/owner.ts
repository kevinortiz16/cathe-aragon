import type { User } from "@supabase/supabase-js";

// Filtro de PostgREST para las órdenes de un usuario: las de su cuenta o las
// que se pagaron sin cuenta con su mismo correo. Usar con .or(...).
export function ownerFilter(user: Pick<User, "id" | "email">): string {
  const email = user.email?.trim().toLowerCase();
  // Comillas dobles: el correo puede traer caracteres reservados de PostgREST (",", "." o ")").
  return email ? `user_id.eq.${user.id},email.eq."${email.replace(/"/g, "")}"` : `user_id.eq.${user.id}`;
}
