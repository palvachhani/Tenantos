import { supabase } from "@/lib/supabase";

export async function findEmployeeAccount(userId: string, email?: string | null) {
  const { data: linkedEmployee, error: linkedError } = await supabase
    .from("employees")
    .select("*")
    .eq("auth_user_id", userId)
    .limit(1)
    .maybeSingle();

  if (linkedError) throw linkedError;
  if (linkedEmployee || !email) return linkedEmployee;

  const { data: emailEmployee, error: emailError } = await supabase
    .from("employees")
    .select("*")
    .ilike("email", email)
    .limit(1)
    .maybeSingle();

  if (emailError) throw emailError;
  return emailEmployee;
}
