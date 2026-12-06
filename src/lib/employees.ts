import { supabase } from "@/integrations/supabase/client";
import { employeeSchema } from "@/lib/employee-schema";

export async function fetchEmployeeProfile(id: string) {
  const { data, error } = await supabase.from("profiles")
    .select("id,first_name,last_name,job_title").eq("id", id).single();
  if (error) throw error;
  return data;
}

export async function saveEmployeeProfile(input: { first_name: string; last_name: string; job_title: string }) {
  const profile = employeeSchema.parse(input);
  const { error } = await supabase.rpc("save_employee_profile", {
    p_first_name: profile.first_name, p_last_name: profile.last_name, p_job_title: profile.job_title,
  });
  if (error) throw error;
}

export async function setEmployeeJobTitle(id: string, title: string) {
  const { error } = await supabase.rpc("set_employee_job_title", { p_user_id: id, p_job_title: title });
  if (error) throw error;
}